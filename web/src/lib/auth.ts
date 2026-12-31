import {
  CognitoIdentityProviderClient,
  InitiateAuthCommand,
  RespondToAuthChallengeCommand,
  SignUpCommand,
  ConfirmSignUpCommand,
  ResendConfirmationCodeCommand,
  GlobalSignOutCommand,
  type AuthenticationResultType,
} from "@aws-sdk/client-cognito-identity-provider"

const REGION = import.meta.env.VITE_AWS_REGION || "eu-north-1"
const CLIENT_ID = import.meta.env.VITE_COGNITO_CLIENT_ID || ""

const client = new CognitoIdentityProviderClient({ region: REGION })

export interface AuthTokens {
  idToken: string
  accessToken: string
  refreshToken: string
  expiresAt: number
}

export interface AuthSession {
  session: string
  email: string
  type: "otp" | "confirm_signup"
  /** This sign-in created the account. */
  newAccount?: boolean
}

const TOKEN_KEY = "auth_tokens"

function saveTokens(tokens: AuthTokens): void {
  localStorage.setItem(TOKEN_KEY, JSON.stringify(tokens))
}

function loadTokens(): AuthTokens | null {
  const stored = localStorage.getItem(TOKEN_KEY)
  if (!stored) return null
  try {
    return JSON.parse(stored) as AuthTokens
  } catch {
    return null
  }
}

function clearTokens(): void {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem("id_token")
}

function authResultToTokens(result: AuthenticationResultType): AuthTokens {
  const tokens: AuthTokens = {
    idToken: result.IdToken!,
    accessToken: result.AccessToken!,
    refreshToken: result.RefreshToken!,
    expiresAt: Date.now() + (result.ExpiresIn ?? 3600) * 1000,
  }
  saveTokens(tokens)
  localStorage.setItem("id_token", tokens.idToken)
  return tokens
}

export async function signIn(email: string): Promise<AuthSession> {
  const command = new InitiateAuthCommand({
    AuthFlow: "USER_AUTH",
    ClientId: CLIENT_ID,
    AuthParameters: {
      USERNAME: email,
      PREFERRED_CHALLENGE: "EMAIL_OTP",
    },
  })

  try {
    const response = await client.send(command)

    if (response.ChallengeName === "EMAIL_OTP") {
      return {
        session: response.Session!,
        email,
        type: "otp",
      }
    }

    throw new Error(`Unexpected challenge: ${response.ChallengeName}`)
  } catch (error: unknown) {
    if (error && typeof error === "object" && "name" in error) {
      if (error.name === "UserNotFoundException") {
        await signUp(email)
        // With auto-confirm Lambda, user is now confirmed - retry sign in
        return { ...(await signIn(email)), newAccount: true }
      }
      if (error.name === "UserNotConfirmedException") {
        // Legacy: user signed up before auto-confirm was enabled. The code from
        // the original sign-up has long expired, so send a fresh one.
        await client.send(
          new ResendConfirmationCodeCommand({
            ClientId: CLIENT_ID,
            Username: email,
          }),
        )
        return {
          session: "",
          email,
          type: "confirm_signup",
        }
      }
    }
    throw error
  }
}

async function signUp(email: string): Promise<void> {
  const command = new SignUpCommand({
    ClientId: CLIENT_ID,
    Username: email,
    Password: generateTempPassword(),
    UserAttributes: [{ Name: "email", Value: email }],
  })

  await client.send(command)
}

function generateTempPassword(): string {
  const chars =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%"
  let password = ""
  for (let i = 0; i < 16; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return password
}

/**
 * Confirms a legacy unconfirmed account with the 6-digit code from
 * ResendConfirmationCode, then starts sign-in so Cognito emails the 8-digit
 * login code. Returns the new OTP session.
 */
export async function confirmAccount(
  session: AuthSession,
  code: string,
): Promise<AuthSession> {
  await client.send(
    new ConfirmSignUpCommand({
      ClientId: CLIENT_ID,
      Username: session.email,
      ConfirmationCode: code,
    }),
  )

  const newSession = await signIn(session.email)
  if (newSession.type !== "otp") {
    throw new Error("Unexpected state after confirmation")
  }
  return newSession
}

export async function verifyOtp(
  session: AuthSession,
  otp: string,
): Promise<AuthTokens> {
  if (session.type !== "otp") {
    throw new Error("Account must be confirmed before verifying a login code")
  }

  const command = new RespondToAuthChallengeCommand({
    ClientId: CLIENT_ID,
    ChallengeName: "EMAIL_OTP",
    Session: session.session,
    ChallengeResponses: {
      USERNAME: session.email,
      EMAIL_OTP_CODE: otp,
    },
  })

  const response = await client.send(command)

  if (response.AuthenticationResult) {
    return authResultToTokens(response.AuthenticationResult)
  }

  throw new Error("Authentication failed")
}

/** Cognito's answers that mean this sign-in is over. Anything else, like no signal, can pass. */
const SIGN_IN_OVER = ["NotAuthorizedException", "UserNotFoundException", "ResourceNotFoundException"]

let refreshing: Promise<AuthTokens | null> | null = null

/**
 * Renews the hour-long tokens. Null means signing in again is needed; it throws when Cognito
 * can't be reached, and the sign-in is kept for the next try.
 */
export function refreshSession(): Promise<AuthTokens | null> {
  refreshing ??= renew().finally(() => {
    refreshing = null
  })
  return refreshing
}

async function renew(): Promise<AuthTokens | null> {
  const tokens = loadTokens()
  if (!tokens?.refreshToken) return null

  try {
    const { AuthenticationResult: result } = await client.send(
      new InitiateAuthCommand({
        AuthFlow: "REFRESH_TOKEN_AUTH",
        ClientId: CLIENT_ID,
        AuthParameters: { REFRESH_TOKEN: tokens.refreshToken },
      }),
    )
    if (!result) return null
    // Cognito sends no new refresh token here: the one from signing in stays in use.
    return authResultToTokens({ ...result, RefreshToken: result.RefreshToken ?? tokens.refreshToken })
  } catch (error) {
    if (!(error instanceof Error) || !SIGN_IN_OVER.includes(error.name)) throw error
    clearTokens()
    return null
  }
}

export async function signOut(): Promise<void> {
  try {
    // Cognito only ends the sign-in for an access token that is still valid.
    const tokens = await freshTokens()
    if (tokens) {
      await client.send(
        new GlobalSignOutCommand({ AccessToken: tokens.accessToken }),
      )
    }
  } catch {
    // Ignore errors during sign out
  }

  clearTokens()
}

export function getStoredTokens(): AuthTokens | null {
  const tokens = loadTokens()
  if (!tokens) return null

  if (tokens.expiresAt < Date.now() + 60000) {
    return null
  }

  return tokens
}

export function isAuthenticated(): boolean {
  return getStoredTokens() !== null
}

async function freshTokens(): Promise<AuthTokens | null> {
  return getStoredTokens() ?? (await refreshSession())
}

/** The token for an API call, renewed first if the app has been open or asleep past its hour. */
export async function getIdToken(): Promise<string | null> {
  return (await freshTokens())?.idToken ?? null
}

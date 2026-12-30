/**
 * Stand-in for src/lib/auth.ts in Storybook (swapped in by .storybook/main.ts), so the real
 * login screen works without Cognito: any e-mail gets a "code", any code signs you in.
 * Nothing leaves the browser.
 */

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
  newAccount?: boolean
}

import { db } from "./db"

let tokens: AuthTokens | null = null

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

function issue(): AuthTokens {
  tokens = {
    idToken: "storybook",
    accessToken: "storybook",
    refreshToken: "storybook",
    expiresAt: Date.now() + 1000 * 60 * 60 * 24,
  }
  return tokens
}

/** Signs out, so a story can start as someone who has never logged in. */
export function resetFakeAuth() {
  tokens = null
}

export async function signIn(email: string): Promise<AuthSession> {
  await wait(500)
  // The account's e-mail, as the backend would know it from Cognito.
  if (!db().profile.email) db().profile.email = email
  return { session: "storybook", email, type: "otp" }
}

export async function confirmAccount(session: AuthSession): Promise<AuthSession> {
  await wait(400)
  return { ...session, type: "otp" }
}

export async function verifyOtp(): Promise<AuthTokens> {
  await wait(500)
  return issue()
}

export async function refreshSession(): Promise<AuthTokens | null> {
  return tokens
}

export async function signOut(): Promise<void> {
  tokens = null
}

export function getStoredTokens(): AuthTokens | null {
  return tokens
}

export function isAuthenticated(): boolean {
  return tokens !== null
}

export function getIdToken(): string | null {
  return tokens?.idToken ?? "storybook"
}

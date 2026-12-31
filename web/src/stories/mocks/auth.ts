/**
 * Stand-in for src/lib/auth.ts in Storybook (swapped in by .storybook/main.ts), so nothing
 * reaches Cognito: any code signs you in, and nothing leaves the browser.
 */
import type { AuthSession, AuthTokens } from "../../lib/auth"

let tokens: AuthTokens | null = null

export const signIn = async (email: string): Promise<AuthSession> => ({ session: "storybook", email, type: "otp" })
export const confirmAccount = async (session: AuthSession): Promise<AuthSession> => ({ ...session, type: "otp" })
export const verifyOtp = async () => (tokens = { idToken: "storybook", accessToken: "storybook", refreshToken: "storybook", expiresAt: Date.now() + 86_400_000 })
export const refreshSession = async () => tokens
export const signOut = async () => void (tokens = null)
export const getStoredTokens = () => tokens
export const isAuthenticated = () => tokens !== null
export const getIdToken = async () => tokens?.idToken ?? "storybook"

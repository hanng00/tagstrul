import { afterEach, beforeEach, expect, test } from "bun:test"
import { CognitoIdentityProviderClient, NotAuthorizedException } from "@aws-sdk/client-cognito-identity-provider"
import { request } from "./api-client"
import { refreshSession, signOut } from "./auth"

const HOUR = 3_600_000
const realFetch = globalThis.fetch
const realStorage = globalThis.localStorage
const realSend = CognitoIdentityProviderClient.prototype.send

let store: Map<string, string>
/** What was asked of Cognito, and the token each API call carried. */
let asked: { name: string; input: Record<string, unknown> }[]
let sent: (string | null)[]
let cognito: () => Promise<unknown>

const keep = (expiresAt: number) =>
  store.set("auth_tokens", JSON.stringify({ idToken: "old", accessToken: "old-access", refreshToken: "refresh", expiresAt }))
const renewed = async () => ({ AuthenticationResult: { IdToken: "new", AccessToken: "new-access", ExpiresIn: 3600 } })

beforeEach(() => {
  store = new Map()
  asked = []
  sent = []
  cognito = renewed
  globalThis.localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  } as Storage
  CognitoIdentityProviderClient.prototype.send = (async (c: { constructor: { name: string }; input: Record<string, unknown> }) => {
    asked.push({ name: c.constructor.name, input: c.input })
    return cognito()
  }) as never
  globalThis.fetch = (async (_: string, init: RequestInit = {}) => {
    sent.push(new Headers(init.headers).get("Authorization"))
    return Response.json({})
  }) as typeof fetch
})
afterEach(() => {
  globalThis.fetch = realFetch
  globalThis.localStorage = realStorage
  CognitoIdentityProviderClient.prototype.send = realSend
})

test("losing the connection while renewing keeps you signed in", async () => {
  keep(Date.now() - HOUR)
  cognito = () => Promise.reject(new TypeError("Failed to fetch"))
  await expect(refreshSession()).rejects.toThrow("Failed to fetch")
  expect(store.has("auth_tokens")).toBe(true)
})

test("a sign-in that Cognito no longer accepts is forgotten", async () => {
  keep(Date.now() - HOUR)
  cognito = () => Promise.reject(new NotAuthorizedException({ message: "Refresh Token has expired", $metadata: {} }))
  expect(await refreshSession()).toBeNull()
  expect(store.has("auth_tokens")).toBe(false)
})

test("an app left open past the hour renews once, before its next calls", async () => {
  keep(Date.now() - HOUR)
  await Promise.all([request("/profile"), request("/routes")])
  expect(sent).toEqual(["new", "new"])
  expect(asked).toHaveLength(1)
})

test("a fresh token is used as it is", async () => {
  keep(Date.now() + HOUR)
  await request("/profile")
  expect(sent).toEqual(["old"])
  expect(asked).toEqual([])
})

test("signing out after the hour still ends the sign-in at Cognito", async () => {
  keep(Date.now() - HOUR)
  await signOut()
  expect(asked.at(-1)).toEqual({ name: "GlobalSignOutCommand", input: { AccessToken: "new-access" } })
  expect(store.has("auth_tokens")).toBe(false)
})

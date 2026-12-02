import { getResponse } from "msw"
import { handlers } from "./handlers"
import { notifyDbChange } from "./db"

/**
 * Answers the app's API calls from the fake backend, in the page itself. No service worker,
 * so it works in any browser and in an embedded preview. Storybook points the app at a
 * made-up API host (see .storybook/main.ts); calls there never leave the page.
 */
export function installFakeApi() {
  const w = window as Window & { __fakeApi?: boolean }
  if (w.__fakeApi) return
  w.__fakeApi = true
  const api = import.meta.env.VITE_API_URL as string
  const realFetch = window.fetch.bind(window)
  window.fetch = async (input, init) => {
    const request = new Request(input, init)
    if (!api || !request.url.startsWith(api)) return realFetch(input, init)
    const response = await getResponse(handlers, request)
    if (response && request.method !== "GET") notifyDbChange()
    return (
      response ??
      Response.json(
        { error: { code: "NOT_MOCKED", message: `Storybook har inget svar för ${request.method} ${request.url.slice(api.length)}`, retryable: false } },
        { status: 501 }
      )
    )
  }
}

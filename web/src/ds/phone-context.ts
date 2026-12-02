import { createContext, useContext } from "react"

/**
 * The element inside the current phone frame that drawers and sheets portal into, so they
 * open inside the phone instead of over the whole Storybook canvas.
 */
export const PhoneContainerCtx = createContext<HTMLElement | null>(null)
export const usePhoneContainer = () => useContext(PhoneContainerCtx)

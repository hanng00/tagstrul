import type { ReactNode } from "react"
import type { StoryContext } from "@storybook/react-vite"
import { AppStory, Phone, type AppStoryProps } from "../harness"

/**
 * Renders a Flöden story: the app in a phone, with the story's path through the app
 * (`parameters.navPath`) above it. `outside` adds pages outside the app, like the lock screen.
 */
export function flowRender(outside: Record<string, ReactNode> = {}) {
  return function FlowStory(args: AppStoryProps, ctx: Pick<StoryContext, "parameters">) {
    return (
      <Phone label={ctx.parameters.navPath as string | undefined}>
        <AppStory {...args} outside={outside} />
      </Phone>
    )
  }
}

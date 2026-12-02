import type { ReactNode } from "react"
import type { StoryContext } from "@storybook/react-vite"
import { AppStory, Phone, type AppStoryProps } from "../harness"
import { prototypeScreens } from "./prototypes"

/**
 * Renders a Flöden story: the app with every prototype screen and the prototype navigation,
 * in a phone, with the story's path through the app (`parameters.navPath`) above it.
 */
export function flowRender(extra: Record<string, ReactNode> = {}) {
  return function FlowStory(args: AppStoryProps, ctx: Pick<StoryContext, "parameters">) {
    return (
      <Phone label={ctx.parameters.navPath as string | undefined}>
        <AppStory {...args} protoNav screens={prototypeScreens(extra)} />
      </Phone>
    )
  }
}

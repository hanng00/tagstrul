import { Component, type ErrorInfo, type ReactNode } from "react"
import { Message } from "@/components/Message"
import { Btn } from "@/ds/day"

/** Shown instead of a blank page when something breaks. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error, info)
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    return (
      <Message title="Något gick fel hos oss" lead="Inget du har sparat är borta. Försök igen, eller börja om från startsidan.">
        <Btn onClick={() => this.setState({ error: null })}>Försök igen</Btn>
        <Btn tone="quiet" onClick={() => window.location.assign("/")}>
          Till startsidan
        </Btn>
        {import.meta.env.DEV && <pre className="mt-6 overflow-auto text-xs">{error.stack}</pre>}
      </Message>
    )
  }
}

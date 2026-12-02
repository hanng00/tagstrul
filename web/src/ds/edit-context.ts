import { createContext, useContext } from "react"

/** Which InlineEditRow in a ListCard is being edited, so only one is open at a time. */
export const EditingCtx = createContext<{ editing: string | null; setEditing: (id: string | null) => void } | null>(null)
export const useEditing = () => useContext(EditingCtx)

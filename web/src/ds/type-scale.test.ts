import { expect, test } from "bun:test"
import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"

/** The phone around the app and the map draw their own text; everything else uses the four sizes. */
const OWN_TEXT = ["system.tsx", "LineMap.tsx"]
const OTHER_SIZE = /(?<![\w-])text-(\[\d[^\]]*\]|xs|sm|base|lg|[2-9]?xl)(?![\w-])/g

for (const dir of ["ds", "screens"]) {
  const root = path.join(import.meta.dir, "..", dir)
  for (const file of readdirSync(root).filter((f) => f.endsWith(".tsx") && !OWN_TEXT.includes(f))) {
    test(`${dir}/${file} only uses display, title, lead and body`, () => {
      expect(readFileSync(path.join(root, file), "utf8").match(OTHER_SIZE) ?? []).toEqual([])
    })
  }
}

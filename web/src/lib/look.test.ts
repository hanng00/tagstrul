import { expect, test } from "bun:test"
import { readFileSync } from "node:fs"

const css = readFileSync(new URL("../ds/day/day.css", import.meta.url), "utf8")
const colours = (selector: string) => css.split(`${selector} {`)[1].split("}")[0].split(";").map((l) => l.trim()).filter(Boolean)

test("dark is the same whether the phone or the person chose it", () => {
  const phone = colours(':root:not([data-theme="light"])')
  expect(phone.length).toBeGreaterThan(10)
  expect(colours(':root[data-theme="dark"]')).toEqual(phone)
})

test("the browser's bar and the splash screen have the page's own colour", () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8")
  const light = colours(':root, [data-theme="light"]').find((l) => l.startsWith("--background:"))!.split(" ")[1]
  expect(read("./look.ts")).toContain(`light: "${light}"`)
  expect(read("../../index.html")).toContain(`media="(prefers-color-scheme: light)" content="${light}"`)
  const manifest = JSON.parse(read("../../public/manifest.json"))
  expect([manifest.background_color, manifest.theme_color]).toEqual([light, light])
})

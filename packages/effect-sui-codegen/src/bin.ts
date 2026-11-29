#!/usr/bin/env node
/**
 * sui-codegen generate [--config sui-codegen.config.ts]
 */
import * as Effect from "effect/Effect"
import * as FetchHttpClient from "effect/http/FetchHttpClient"
import { relative } from "node:path"
import * as Config from "./Config.ts"
import * as Generate from "./Generate.ts"

const usage = "usage: sui-codegen generate [--config <file>]"

const parseArgs = (argv: ReadonlyArray<string>): { readonly ok: true; readonly config: string | undefined } | { readonly ok: false; readonly message: string } => {
  const [command, ...rest] = argv
  if (command !== "generate") return { ok: false, message: usage }
  let config: string | undefined
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i]!
    if (arg === "--config") {
      const next = rest[++i]
      if (next === undefined || next.startsWith("-")) return { ok: false, message: `--config requires a file path\n${usage}` }
      config = next
    } else if (arg.startsWith("--config=")) {
      const value = arg.slice("--config=".length)
      if (value === "") return { ok: false, message: `--config requires a file path\n${usage}` }
      config = value
    } else {
      return { ok: false, message: `unknown argument: ${arg}\n${usage}` }
    }
  }
  return { ok: true, config }
}

const main = Effect.fnUntraced(function*(argv: ReadonlyArray<string>) {
  const parsed = parseArgs(argv)
  if (!parsed.ok) {
    console.error(parsed.message)
    return 1
  }
  const { config, dir } = yield* Config.load(parsed.config)
  const written = yield* Generate.run(config, dir)
  for (const file of written) console.log(relative(process.cwd(), file))
  return 0
}, Effect.catch((e) => Effect.sync(() => {
  console.error(`${e._tag}: ${e.message}`)
  return 1
})), Effect.provide(FetchHttpClient.layer))

process.exitCode = await Effect.runPromise(main(process.argv.slice(2)))

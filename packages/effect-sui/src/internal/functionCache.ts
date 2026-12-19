import * as Cache from "effect/Cache"
import * as Duration from "effect/Duration"
import * as Effect from "effect/Effect"
import * as Exit from "effect/Exit"
import type { FunctionTarget, MoveFunction } from "../Packages.ts"
import type { RpcError } from "../RpcError.ts"
import { local } from "./requestScope.ts"

// Function signatures are immutable. The cache also contains pending reads,
// so it must not be shared between independent Worker invocations.
export const functionCache = (lookup: (key: string) => Effect.Effect<MoveFunction, RpcError>) => {
  const make = Cache.makeWith(lookup, {
    capacity: 4096,
    timeToLive: (exit) => Exit.isSuccess(exit) ? Duration.infinity : Duration.zero
  })
  return Effect.map(make, (shared) => {
    const cache = local(make, shared)
    return (target: FunctionTarget) =>
      Effect.flatMap(cache, (instance) => Cache.get(instance, `${target.package}::${target.module}::${target.function}`))
  })
}

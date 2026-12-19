import type * as Duration from "effect/Duration"
import * as Effect from "effect/Effect"
import * as Exit from "effect/Exit"
import { local } from "./requestScope.ts"

// Long-lived clients keep their existing TTL. Request handlers only join
// overlapping reads and leave freshness to the RPC endpoint.
export const chainRead = (ttl: Duration.Input) => <A, E>(read: Effect.Effect<A, E>) =>
  Effect.map(
    Effect.cachedWithTTL(read, (exit) => Exit.isSuccess(exit) ? ttl : 0),
    (shared) => Effect.flatten(local(Effect.cachedWithTTL(read, 0), shared))
  )

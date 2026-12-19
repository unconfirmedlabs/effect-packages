import * as Effect from "effect/Effect"
import { current } from "./internal/requestScope.ts"

/**
 * Give one incoming request its own Sui RPC batches and in-flight reads.
 * Wrap the whole handler once. Child fibers can still batch together.
 * Re-running the same effect or nesting this combinator starts a fresh group.
 * The gRPC and GraphQL transports and SDK layers can stay shared.
 */
export const withRequestScope = <A, E, R>(self: Effect.Effect<A, E, R>): Effect.Effect<A, E, R> =>
  Effect.suspend(() => Effect.provideService(self, current, { key: Symbol() }))

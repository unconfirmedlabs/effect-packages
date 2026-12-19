import * as Context from "effect/Context"
import * as Effect from "effect/Effect"
import type * as Request from "effect/Request"
import * as RequestResolver from "effect/RequestResolver"

// An identity belongs to one execution, including its child fibers. No server
// runtime, client-provided identifier or per-fiber key participates in grouping.
export const current = /* @__PURE__ */ Context.Reference<{ readonly key: symbol } | undefined>(
  "@unconfirmed/effect-sui/RequestScope",
  { defaultValue: () => undefined }
)

export const groupByRequest = <A extends Request.Any>(resolver: RequestResolver.RequestResolver<A>) =>
  RequestResolver.grouped(resolver, (entry) => Context.get(entry.context, current)?.key)

// These factories allocate local state only. Do not put an RPC in a factory.
// Weak keys let completed invocations release their state even in a warm layer.
export const local = <A extends object>(make: Effect.Effect<A>, fallback: A): Effect.Effect<A> => {
  const instances = new WeakMap<object, A>()
  return Effect.flatMap(current, (scope) => {
    if (scope === undefined) return Effect.succeed(fallback)
    const found = instances.get(scope)
    if (found !== undefined) return Effect.succeed(found)
    return Effect.map(make, (instance) => {
      // Two fibers may both have started the factory before either completed.
      const existing = instances.get(scope)
      if (existing !== undefined) return existing
      instances.set(scope, instance)
      return instance
    })
  })
}

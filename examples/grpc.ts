import { GrpcWeb, Rpc } from "@unconfirmed/effect-sui/grpc"
import * as Effect from "effect/Effect"

// #region readme
export const readObjects = (ids: string[]) => Effect.gen(function*() {
  const grpc = yield* GrpcWeb
  return yield* grpc.unary(Rpc.LedgerService_BatchGetObjects, {
    requests: ids.map((object_id) => ({ object_id })),
    read_mask: { paths: ["object_id", "version", "owner"] }
  })
})

export const readBalances = (owners: string[]) => Effect.gen(function*() {
  const grpc = yield* GrpcWeb
  return yield* grpc.unary(Rpc.StateService_BatchGetBalances, {
    requests: owners.map((owner) => ({ owner, coin_type: "0x2::sui::SUI" }))
  })
})

export const listObjects = (owner: string) => Effect.gen(function*() {
  const grpc = yield* GrpcWeb
  return grpc.serverStream(Rpc.StateService_ListObjects, {
    owner, options: { limit: 50 }, read_mask: { paths: ["object_id", "version"] }
  })
})
// #endregion

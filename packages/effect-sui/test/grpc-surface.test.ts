import { expect, test } from "bun:test"
import * as Result from "effect/Result"
import { ProtobufDescriptor, ProtobufMessage } from "effect/protobuf"
import { readFileSync } from "node:fs"
import { Rpc, type Proto } from "../src/grpc/index.ts"

const registry = Result.getOrThrow(ProtobufDescriptor.fromFileDescriptorSet(
  readFileSync(new URL("../proto/sui-rpc.binpb", import.meta.url))
))
const methods = registry.files.flatMap((file) => file.services.flatMap((service) => service.methods))

test("the public gRPC entry point covers every full-node method with its declared streaming mode", () => {
  const handles = Object.values(Rpc)
  expect(handles).toHaveLength(methods.length)
  for (const method of methods) {
    const path = `${method.parent.typeName}/${method.name}`
    const handle = handles.find((h) => h.path === path)
    if (!handle) throw new Error(`Missing gRPC handle for ${path}`)
    expect(method.clientStreaming).toBe(false)
    expect(handle.streaming).toBe(method.serverStreaming)
    const codec = handle.codec()
    expect(codec.encode({})).toEqual(new Uint8Array())
    expect(codec.decode(new Uint8Array())._tag).toBe("Success")
  }
})

// Compare the SDK's tree-shaken codecs with the complete upstream descriptors.
const request = (name: string, data: Uint8Array) =>
  Result.getOrThrow(ProtobufMessage.decode(registry.getMessage(`sui.rpc.v2.${name}Request`)!)(data))
const response = (name: string, data: ProtobufMessage.Message) =>
  Result.getOrThrow(ProtobufMessage.encode(registry.getMessage(`sui.rpc.v2.${name}Response`)!)(data))

test("BatchGetBalances preserves per-owner checkpoints, ordering and zero balances", () => {
  const codec = Rpc.StateService_BatchGetBalances.codec()
  const coin_type = "0x2::sui::SUI"
  const input = {
    requests: [{ owner: "0x1", coin_type, at_checkpoint: 42n }, { owner: "0x2", coin_type }]
  } satisfies Proto.BatchGetBalancesRequest
  expect(request("BatchGetBalances", codec.encode(input))).toEqual(input)
  const balances = [{ coin_type, balance: 1n << 54n }, { coin_type, balance: 0n }]
  expect(Result.getOrThrow(codec.decode(response("BatchGetBalances", { balances })))).toEqual({ balances })
})

test("ListObjects carries the cursor, object read mask and stream end", () => {
  const codec = Rpc.StateService_ListObjects.codec()
  const cursor = new Uint8Array([2, 5])
  const input = {
    owner: "0x1", at_checkpoint: 42n, options: { limit: 2, after: cursor }, read_mask: { paths: ["object_id"] }
  } satisfies Proto.ListObjectsRequest
  expect(request("ListObjects", codec.encode(input))).toEqual(input)
  for (const frame of [{ object: { object_id: "0x2" }, cursor }, { end: { reason: 3 as const } }]) {
    expect(Result.getOrThrow(codec.decode(response("ListObjects", frame)))).toEqual(frame)
  }
})

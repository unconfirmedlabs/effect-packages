# Sui gRPC source

The files under `src/sui/rpc/v2` come from
[MystenLabs/sui-apis at 85791b9](https://github.com/MystenLabs/sui-apis/tree/85791b92ea08c2cda1c67fb699acc5875291b3bd/proto/sui/rpc/v2).
The full-node [method reference](https://docs.sui.io/references/fullnode-protocol) lists the public services.

When updating the schema, sync the directory from a pinned revision and update the link above.
Run `bun run codegen` from the workspace root and commit the descriptor set and generated TypeScript together.
Run `bun test packages/effect-sui/test/grpc-surface.test.ts` to check the public handles and streaming modes against the descriptor set.

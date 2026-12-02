# ADR-023: EAS on Plasma and Stable testnets

- Status: **Proposed**
- Date: 2026-12-01
- Decision authority requested: operator under ADR-001
- Operator instruction of 2026-12-01: prepare deploying EAS on Tether's chains, testnets first
- Answers: ADR-022 part C, choosing option 2 (deploy EAS there) for testnets only
- Measured inputs: report of 2026-12-01 (no official EAS on Plasma or Stable; all four public
  RPCs answer with the documented chain ids)
- Implementation: **candidate present** in `adapters/eas-deploy/`. It does not ratify itself.
- **Executed on Plasma testnet, 2026-12-02,** by the operator with a throwaway account funded
  from OpenFaucet (0.05 XPL): EAS `0x85dc409a008955853942205e1ae44cdb42738d36`, SchemaRegistry
  `0xd54d55fdce947a6c5aef27e2831041cb9397312a`, schema UID `0x1fbe…5f71`, S11 root anchored in
  attestation `0x1cb903db…4da3` (tx `0x2964f056…2c1a`, block 40408561). `verify`: confirmed,
  12/12. Independently re-read through the chain's public RPC: code present at both addresses,
  EAS points at that registry, attestation carries the root, the schema and the attester.
- **Not executed on Stable testnet:** its faucet requires 1 USDT0 on Stable mainnet; its
  documented alternative (bridging from Sepolia) needs Sepolia funds with similar gates.

## Context

ACTA anchors epoch roots as EAS attestations. E-10 points ACTA at Tether's stack, and ADR-022
part A can already check x402 payments on Plasma and Stable. Anchoring there is not possible:
EAS has no official deployment on either chain.

EAS is open source (MIT) and permissionless. Its two contracts have no owner, no upgrade path
and no pause. Deploying them is a one-time act that leaves nothing to operate, which makes
ADR-022's option 2 much cheaper than that ADR estimated.

## Proposed decision

1. **Deploy the official EAS 1.9.0 bytecode, unmodified,** on Plasma testnet (`eip155:9746`)
   and Stable testnet (`eip155:2201`), from an operator-held throwaway account.
2. **Register the same ACTA schema** (`bytes32 epochRoot`, no resolver, not revocable), giving
   the same schema UID as on Base Sepolia.
3. **Anchor one real epoch root** on each (the S11 demonstrator's) and check it with the kit's
   `verify`.
4. **Add the two testnets to the anchor catalogue as experimental profiles,** with this
   operator decision as the required amendment. No mainnet.
5. **Offer both deployments to the EAS repository** as new networks, with the deployment
   records, once they exist.

## What this does not change

- The ratified publisher and Rust verifier remain Base Sepolia only. A bundle anchored on these
  testnets is checked by the kit, not by `acta-verifier`, until ADR-022 part B is implemented.
- `MachineAnchorV1` is unchanged: the evidence has the same fields.
- No claim that these are the first or only EAS deployments on these chains: a private
  deployment may exist that is not listed.

## Consequences

- ACTA becomes, on two testnets, the deployer of record of a public good other projects can
  use. Nothing to maintain, but the deployment records must be kept.
- Until part B lands, two verification paths exist for anchors (Rust for Base, the kit for the
  rest). Part B should collapse them.

## Fixed submission

Left for the ratification pass.

- `adapters/eas-deploy/README.md`
- `adapters/eas-deploy/package.json`
- `adapters/eas-deploy/package-lock.json`
- `adapters/eas-deploy/src/eas-deploy.cjs`
- `adapters/eas-deploy/test/eas-deploy.test.cjs`
- `adapters/eas-deploy/profiles/plasma-testnet.json`
- `adapters/eas-deploy/profiles/stable-testnet.json`
- `adapters/eas-deploy/deployments/plasma-testnet.json`
- `adapters/eas-deploy/evidence/plasma-testnet.s11-root.json`

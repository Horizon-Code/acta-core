# ADR-023: EAS on Plasma and Stable testnets

- Status: **Accepted — Plasma testnet only**
- Date: 2026-12-01
- Accepted: 2026-12-02 by the operator under ADR-001
- Ratified submission commit: `18d1c1a9be1dd2cdc03ed8f60f7550e9238e363c`
- Lifecycle status: `experimental`
- Operator instruction of 2026-12-01: prepare deploying EAS on Tether's chains, testnets first
- Answers: ADR-022 part C, choosing option 2 (deploy EAS there) for testnets only
- Measured inputs: report of 2026-12-01 (no official EAS on Plasma or Stable; all four public
  RPCs answer with the documented chain ids)
- Implementation: `adapters/eas-deploy/`, ratified with this ADR.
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

## Decision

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

## Submission fixed for review

Fixed at commit `18d1c1a9be1dd2cdc03ed8f60f7550e9238e363c`.

| File | SHA-256 |
|---|---|
| `adapters/eas-deploy/README.md` | `8bd892df06f1f78b0a068ef52cccc95343fdb5df019244ad9c08a5dcc21a906d` |
| `adapters/eas-deploy/package.json` | `7e1d13dbe3174e14aa26681c7dc2909f89ffca2417f14565c113ed49e4c92a39` |
| `adapters/eas-deploy/package-lock.json` | `7a26221e42b51918f07c7cf052dad6462a7a41a60fa2ee57e355c07f2b6984be` |
| `adapters/eas-deploy/src/eas-deploy.cjs` | `8d3679322235a2c617cdf2e1b471db27849721c56711e44ca6c8f3ea559b3394` |
| `adapters/eas-deploy/test/eas-deploy.test.cjs` | `bc5bdfbbcbd4f2b13ba3a98d2520bc701d868581e747d788c8c0697119575e29` |
| `adapters/eas-deploy/profiles/plasma-testnet.json` | `e1464ec637aae9468820bf59fc138a269dc34f5067a5ac4b74300033e3b20db2` |
| `adapters/eas-deploy/profiles/stable-testnet.json` | `be9e44419eaa2eaba99c9ce07aa6b32aaa3260f23aa841cdd52625fc47912b0d` |
| `adapters/eas-deploy/deployments/plasma-testnet.json` | `eba741e32c45c4d75bbf5326d9d5e672c90626d99e546b01b15fad794855c96c` |
| `adapters/eas-deploy/evidence/plasma-testnet.s11-root.json` | `ac6bd08fd1b49e4c2bc8b3d1663a8ca3c95a790ea69683c9b06e709dc6366ccc` |

## Ratification

Ratified explicitly by the operator on 2026-12-02 under ADR-001 against commit
`18d1c1a9be1dd2cdc03ed8f60f7550e9238e363c` and the 9 SHA-256 values above, with `experimental` lifecycle status.

**Scope: Plasma testnet only.** This ratification is the operator amendment that adds
`eip155:9746` (Plasma testnet), with EAS at `0x85dc409a008955853942205e1ae44cdb42738d36` and
SchemaRegistry at `0xd54d55fdce947a6c5aef27e2831041cb9397312a`, to the anchor catalogue as an
experimental profile. Stable testnet is **not** added: nothing was deployed there, and the
`stable-testnet` profile file stays in the kit unused until a later ADR records a deployment.
No mainnet is added.

Anchors on Plasma testnet are checked by the kit's `verify`. The ratified Rust verifier remains
Base Sepolia only until ADR-022 part B is implemented.

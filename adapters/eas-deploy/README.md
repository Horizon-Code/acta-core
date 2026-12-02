# EAS on Tether's chains (testnets)

Status: **implementation candidate** under Proposed ADR-023.

**Deployed on Plasma testnet on 2026-12-02** by the operator: EAS
`0x85dc409a008955853942205e1ae44cdb42738d36`, SchemaRegistry
`0xd54d55fdce947a6c5aef27e2831041cb9397312a`, ACTA schema registered, and the S11 epoch root
anchored in attestation `0x1cb903db99d22f6b99ed415a506f280ffd08b80f8fbdfaf91c2be5cc924a4da3`;
`verify` returned `confirmed` on all twelve checks. Records: `deployments/plasma-testnet.json`
and `evidence/plasma-testnet.s11-root.json`. **Stable testnet: not deployed** — its faucet
requires 1 USDT0 on Stable mainnet, and no free route was found.

There is no official deployment of the Ethereum Attestation Service on Plasma or Stable (checked
on 2026-12-01 against the EAS repository's `deployments/`, docs.attest.org, and both chains'
documentation; see the 2026-12-01 test report in the ACTA project). This kit deploys the official EAS
contracts there, registers ACTA's schema, anchors an epoch root, and checks the anchor against
the chain.

- **Contracts:** the bytecode shipped in `@ethereum-attestation-service/eas-contracts` 1.9.0,
  unmodified. EAS and SchemaRegistry have no owner, no upgrade and no pause: once deployed,
  nobody can change them, including whoever deployed them.
- **Schema:** `bytes32 epochRoot`, no resolver, not revocable — the same as on Base Sepolia, so
  the schema UID is identical (`0x1fbe…5f71`).
- **Evidence:** the same `acta.eas-anchor-evidence.v1` shape as the ratified publisher, with
  this chain's network, chain id and addresses.
- **Verification:** `verify` runs twelve named checks against the chain, including that the
  code at both addresses is the official bytecode (only immutable slots may differ). The
  ratified Rust verifier still accepts Base Sepolia only; extending it is ADR-022 part B.

## Profiles

| Profile | Network | RPC | Gas token | Faucet (from the chain's docs) |
|---|---|---|---|---|
| `plasma-testnet` | `eip155:9746` | `https://testnet-rpc.plasma.to` | XPL | openfaucet.org |
| `stable-testnet` | `eip155:2201` | `https://rpc.testnet.stable.xyz` | USDT0 | docs.stable.xyz → Use Faucet |

Both answered with the expected chain id on 2026-12-01. Their public RPCs are rate-limited.

## Running it (operator)

Needs a **new, throwaway account holding only testnet funds**. Never a key that holds anything
real. The key is read from the environment and never printed or written.

```bash
git clone https://github.com/Horizon-Code/acta-core && cd acta-core/adapters/eas-deploy
npm ci

read -rs ACTA_EAS_DEPLOYER_KEY && export ACTA_EAS_DEPLOYER_KEY   # paste the key; nothing is echoed

node src/eas-deploy.cjs deploy plasma-testnet
node src/eas-deploy.cjs register-schema deployments/plasma-testnet.json
node src/eas-deploy.cjs publish deployments/plasma-testnet.json \
  9cfe115d882492e1fde900f9c20f41f0b05b6ff09e75412766354cc283f286f0 > evidence-plasma-testnet.json
node src/eas-deploy.cjs verify deployments/plasma-testnet.json evidence-plasma-testnet.json

unset ACTA_EAS_DEPLOYER_KEY
```

Repeat with `stable-testnet`. The root above is the S11 demonstrator's epoch root
(`cd demos/s11-wdk-mcp && cargo run`). `deploy` refuses to run twice for the same profile.

Keep `deployments/*.json` and the evidence files: they are the record of what was deployed and
anchored, and they go into the repository in the ratification pass.

## What it does not do

- It does not touch the ratified EAS publisher (`adapters/evm-eas-anchor/`) or the verifier.
- It does not add Plasma or Stable to the anchor catalogue. That is the operator decision in
  ADR-023.
- It does not deploy on any mainnet.
- It does not run an EAS explorer or indexer. Attestations are read from the contracts.

## Tests

```bash
npm ci && npm test    # full flow on a local chain with chain id 9746
```

Two defects were found and fixed while testing locally, both of which would also have hit a
real chain: the contract address is now taken from the mined receipt instead of a nonce guessed
before sending, and the confirmation count is read at call time.

`package-lock.json` marks ganache's bundled `fsevents` as optional, so `npm ci` works on Linux
and Windows. The lockfiles of `adapters/wdk-mcp/js` and `adapters/evm-settlement-check/js` have
the same defect and need the same one-line fix in their next hash-table refresh.

# Current State

- Authority-based repository structure is in place.
- Core Rust crate is located at `core/rust/acta-core`.
- AML profile helpers are separated under `profiles/aml/rust`.
- Architecture/profile/research/roadmap artifacts have been relocated by authority.
- E0 gate is **open, 4/4 complete**: all captures have measured data and a written decision.
  Capture 3 measured a 5/5 ceiling in isomorphic tasks under explicit byte-copy instructions;
  it is not a general mediator rate. Auxiliary attempts recorded omission and recomputation.
  C2 is unblocked by E0 and the ratified E-1/E-2/E-6 package. S6 is closed in executable work
  as of 2026-09-01. ADR-009 was Accepted on 2026-09-02 with `provisional` lifecycle status;
  Artefact 1 custody/anchoring remains the sole S6 deployment gate and is deferred to S8.
- ADR-003, ADR-004 and ADR-005 were ratified by the operator on 2026-08-31. Their equality,
  lockfile-shape and raw-commitment-point decisions are binding.
- ADR-007 and ADR-008 materialize ratified E-1 and E-2: the four report codes use mechanically
  evaluable conditions, and mediated-link fidelity is byte equality against declared `T(C)`
  with same `process_ref`, Chronos precedence and an inseparable selection disclaimer.
- ADR-006 was ratified on 2026-08-31: Chronos continuity does not reset at epoch boundaries.
  Its implementation and future `TR-CHRONOS-BOUNDARY-UNVERIFIED` report line remain
  unstarted pending an explicit execution order.
- ADR-009 was ratified by the operator on 2026-09-02 against commit
  `19dde9f4143e4ea61102db5647cc8d2698c266c6` and its exact eight-file hash set. The
  Cognitive Forensics Profile is Accepted with `provisional` lifecycle status; the eight
  submitted files remain byte-identical to the ratified set.
- E-9, “Reposicionamiento: ACTA como capa de confianza de la economía entre agentes”, is
  **Accepted** as part of the E-9 + E-1 + E-2 + E-6 package ratified by the operator on
  2026-08-31 against commit `503aefbd0636ba3ef52b782c675b1a901e27466a`. The
  Cardano/agents/EVM freeze is lifted. The active
  direction is EVM/Base-first with multi-anchor neutrality, Cardano in the catalog,
  `agent_commerce` as the next commercial Profile, OpenWorker as the public level-1 target,
  OmegaClaw as the level-2 ceiling, and AML retained only as an internal reference.
- ADR-010 and ADR-011 were ratified by the operator on 2026-09-02 against commit
  `ed5cd658d80c55a4780dbe41985010874ae76378` and their fixed hash tables. Agent Commerce
  Profile v1.0 is Accepted with `experimental` lifecycle. Cross-attestation semantics and the
  independent-signer predicate are binding, but the current verifier still emits
  `TR-SIGNER-SELF` until report integration plus external identity resolution can prove every
  ADR-011 condition.
- S8 was explicitly authorized on 2026-09-02. The implementation candidate now provides an
  EAS/Base Sepolia `AnchorBackend` mock, thin publisher, direct JSON-RPC verification and a
  separate machine-consumer report/requirements envelope. ADR-012 and ADR-013 are Proposed;
  neither self-ratifies.
- ADR-012 and ADR-013 were ratified on 2026-09-02 against their complete fixed hash sets, with
  `experimental` lifecycle. On 2026-09-03 the ACTA schema was registered on Base Sepolia
  (UID `0x1fbe4ca6…325f71`) and the S6 Artefact 1 epoch root was published as an irrevocable EAS
  attestation. All seven ADR-012 §4 checks pass over the third-party path: Rust verifier against
  raw Ethereum JSON-RPC, no publisher, no indexer, no ACTA endpoint. Measured cost was 0.0073 USD
  for both transactions, correcting the 0.002 USD estimate in ADR-012 by a factor of 3.67.
  Deployment record in `research/s8-eas-base-deployment-2026-09-03.md`.
- C2 Artefact 1 seals exact OmegaClaw history records into signed Chronos/Merkle bundles and
  detects a silent deletion against a witness placed in a separate local domain. It passed on
  its fixture and on a read-only copy of the real 100-record E0 history; the original volume
  was untouched. The source history is now retained in `fixtures/e0-real-history.metta`, so the
  run is deterministically reproducible from the repository and no longer depends on the Docker
  volume.
- El Artefacto 1 es **demostrable ante un tercero, con alcance declarado**. Su raíz de época
  está anclada en Base Sepolia y verificada de forma independiente. Cuatro precisiones
  acompañan siempre a esa afirmación; presentar la demo omitiendo cualquiera de ellas la
  convierte en una afirmación falsa:
  - **Alcance.** Lo cerrado es la **custodia de demostración**, y el mecanismo de anclaje está
    verificado de punta a punta.
  - **Testnet.** Base Sepolia demuestra el mecanismo ante un tercero; **no es custodia de
    producción**. Un anclaje en red de pruebas no equivale a un anclaje en mainnet.
  - **Attester.** La clave firmante circuló fuera del canal previsto, así que la atestación
    acredita que **el camino funciona, no quién firmó**. `TR-SIGNER-SELF` y
    `TR-KEY-SELF-ASSERTED` siguen puestos.
  - **Procedencia.** Los bundles que reproducen la raíz anclada se regeneran de forma
    determinista desde la historia fuente retenida. **No se afirma que sean los bundles
    originales del 1-sept.** La raíz se computa sobre los eventos, no sobre los receipts: la
    coincidencia del witness prueba identidad de eventos y de orden, no de firmas.
- C2 Artefact 2 applies ADR-008 to the real E0 strings, emits
  `TR-CHAIN-MEDIATED`/`TR-NONDET-INPUT`, preserves the selection disclaimer and provides the
  pinned source patch at the raw `(eval $s)` boundary. The historical E0 process/Chronos fields
  are explicitly test envelopes, not retroactive ACTA receipts.
- A1 and A3 are implemented outside Core in `adapters/attestation-single-signer/rust`:
  Ed25519 signatures verify offline against public keys carried inline at the bundle JSON root.
  A manipulated signature is rejected, and the external report emits `TR-KEY-SELF-ASSERTED`
  structurally plus `TR-SIGNER-SELF` when detected. The portable reference vector is
  `protocol/test-vectors/verifiable-bundle-v0.json`.
- B1 is implemented at `tools/acta-verifier/rust`: the standalone binary accepts the portable
  bundle without network access and produces the same deterministic report as the library.
  Its JSON/text report already carries `TR-NO-ANCHOR`, `TR-ANCHOR-UNVERIFIED`, and
  `TR-TIME-DECLARED`; B2 remains incremental. Under E-9.3 its primary consumer and closure
  priority are machine-first JSON, while human-readable text remains the second
  representation.
- The 31-Aug market-research report cited by E-9 was incorporated literally at
  `research/investigacion-validacion-mercado-2026-08-31.md` on 2026-09-02. E-9 §0 now maps
  every motivating claim to dated report findings and labels the strategic inference
  separately.
- The full documentary triad is in the repo: `acta-estado-consolidado.md`,
  `directiva-construccion-2026-08-31.md`, and `E0-protocolo-y-enmiendas.md`. The §1.2
  vocabulary-scale and §3.1 canonicalization references now resolve.
- S10 is closed in executable work as of 2026-11-27. `adapters/x402-wdk/` turns an x402 v2
  payment signed with a Tether WDK wallet into `agent_commerce` events: a recorder that keeps
  the exchange as transmitted and a mapper that commits to those bytes, each party asserting
  only what it saw. ADR-019 was ratified by the operator on 2026-11-27 against commit
  `fad13ef0ee6788e0d429a9bee9fc5fd53203233d` and its eighteen-file hash set, lifecycle
  `experimental`. **No payment was settled**: the retained fixtures come from a stand-in
  facilitator. The connector's v1.1 refusal path depends on the implementation submitted under
  ADR-017, ratified on 2026-11-28.
- The seller's bundles reach the buyer over a Hypercore under ADR-020, ratified the same day on
  its six-file hash set. Hypercore was measured before use
  (`research/hypercore-mini-e0-2026-11-27.md`): its writer can rewrite history and a reader
  adopts it silently, so it is a channel and never custody. Peer discovery over a network has
  not been exercised.
- S11 is closed in executable work as of 2026-11-27. `adapters/wdk-mcp/` records what an AI
  agent does with a WDK wallet over MCP — a transparent stdio proxy plus a mapper to `ai_agent`
  v1.1 events. It never approves or blocks. ADR-021 was ratified by the operator on 2026-11-27
  against commit `4c6cd51ae99847cd305a2aa9c18abfa4fc01996c` and its nineteen-file hash set,
  lifecycle `experimental`. The mapping rests on the ADR-017 implementation, ratified on 2026-11-28.
- Nothing produced by S10 or S11 is anchored. Both run on Node.js and on Bare.
- E-10, "El stack de Tether como destino de integración", was ratified by the operator on
  2026-11-28 under ADR-001. It fixes build order only; S12 (ADR-022) remains Proposed.
- S12 part A is closed in executable work as of 2026-11-28. `adapters/evm-settlement-check/`
  checks the receipt of an x402 payment against the chain the payment names. ADR-022 part A was
  ratified by the operator on 2026-11-28, lifecycle `experimental`. It was exercised on a local
  chain only, with a payment that really settled there. Anchor modularity (part B) and anchoring
  on the USD₮0 chains (part C) are not done.
- ADR-017, the implementation of both v1.1 profiles submitted on 2026-09-03, was ratified by
  the operator on 2026-11-28 on its seventeen-file hash set, unchanged since submission,
  lifecycle `experimental`. ADR-014 and ADR-018 remain Proposed.
- On 2026-12-02 the operator deployed the official EAS contracts on Plasma testnet
  (`eip155:9746`), registered ACTA's schema and anchored the S11 epoch root; the kit's
  verification confirmed it on all twelve checks. ADR-023 adds Plasma testnet to the anchor
  catalogue as experimental. It is the first anchor of an S10/S11 root; Base Sepolia's second
  pass with a clean account is still pending, and Stable testnet is not deployed.

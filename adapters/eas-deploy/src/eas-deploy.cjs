#!/usr/bin/env node
// Deploy the official EAS contracts on an EVM chain that has none, register ACTA's schema
// there, anchor an epoch root, and verify the anchor against the chain
// (implementation candidate, Proposed ADR-023).
//
// It deploys the bytecode shipped in @ethereum-attestation-service/eas-contracts 1.9.0,
// unmodified. EAS and SchemaRegistry have no owner, no upgrade path and no pause: once
// deployed, nobody — including whoever deployed them — can change them.
//
// The evidence it produces has the same shape as the ratified Base Sepolia publisher
// (`acta.eas-anchor-evidence.v1`), with the network, chain id and addresses of the chain it
// ran on. The ratified Rust verifier still accepts Base Sepolia only; `verify` here is the
// chain-configurable check, and making the Rust verifier accept other profiles is the
// separate implementation ADR announced in ADR-022 part B.
//
// The private key comes only from ACTA_EAS_DEPLOYER_KEY and is never printed or written.

const {
  AbiCoder,
  Contract,
  ContractFactory,
  JsonRpcProvider,
  Wallet,
  ZeroAddress: ZERO_ADDRESS,
  ZeroHash: ZERO_BYTES32,
  keccak256,
  solidityPackedKeccak256
} = require('ethers');
const fs = require('node:fs');
const path = require('node:path');

const EAS_PACKAGE = '@ethereum-attestation-service/eas-contracts';
const EAS_PACKAGE_VERSION = '1.9.0';
const EAS_ARTIFACT = require(`${EAS_PACKAGE}/artifacts/contracts/EAS.sol/EAS.json`);
const REGISTRY_ARTIFACT = require(`${EAS_PACKAGE}/artifacts/contracts/SchemaRegistry.sol/SchemaRegistry.json`);
const SCHEMA = 'bytes32 epochRoot';
const EVIDENCE_VERSION = 'acta.eas-anchor-evidence.v1';
const DEPLOYMENT_VERSION = 'acta.eas-deployment.v1';
// Read at call time: blocks to wait for after each transaction.
const confirmations = () => Number(process.env.ACTA_EAS_CONFIRMATIONS ?? 2);

const codeHash = (hex) => keccak256(hex).toLowerCase();
const ARTIFACT_CODE = { eas: EAS_ARTIFACT.deployedBytecode, schema_registry: REGISTRY_ARTIFACT.deployedBytecode };
/** keccak256 of the runtime bytecode as published in the package, before immutables are filled. */
const EXPECTED_CODE = {
  eas: codeHash(ARTIFACT_CODE.eas),
  schema_registry: codeHash(ARTIFACT_CODE.schema_registry)
};

/**
 * Deployed code differs from the package's runtime bytecode only where the compiler leaves
 * zero placeholders for immutables (the registry address, the EIP-712 domain, the version).
 * Same length, and every differing byte must sit on a zero byte of the package bytecode.
 */
function isOfficialCode (name, deployedHex) {
  const expected = Buffer.from(ARTIFACT_CODE[name].slice(2), 'hex');
  const actual = Buffer.from(deployedHex.slice(2), 'hex');
  if (actual.length === 0 || actual.length !== expected.length) return false;
  let differing = 0;
  for (let i = 0; i < actual.length; i++) {
    if (actual[i] !== expected[i]) {
      if (expected[i] !== 0) return false;
      differing++;
    }
  }
  return differing <= 32 * 16; // at most sixteen immutable words
}

function schemaUID () {
  return solidityPackedKeccak256(['string', 'address', 'bool'], [SCHEMA, ZERO_ADDRESS, false]).toLowerCase();
}

function normalizeEpochRoot (value) {
  if (!/^[0-9a-f]{64}$/.test(value)) throw new Error('epoch root must be 64 lowercase hex characters');
  return value;
}

function readJson (file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function writeNew (file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
}

function loadProfile (nameOrPath) {
  const dir = process.env.ACTA_EAS_PROFILE_DIR ?? path.join(__dirname, '..', 'profiles');
  const file = fs.existsSync(nameOrPath) ? nameOrPath : path.join(dir, `${nameOrPath}.json`);
  const profile = readJson(file);
  for (const key of ['profile', 'network', 'chain_id', 'rpc_url']) {
    if (profile[key] === undefined) throw new Error(`profile ${file} lacks ${key}`);
  }
  if (profile.network !== `eip155:${profile.chain_id}`) throw new Error('profile network and chain_id disagree');
  return profile;
}

function providerFor (profile) {
  return new JsonRpcProvider(process.env.ACTA_EAS_RPC_URL ?? profile.rpc_url, undefined, { staticNetwork: true });
}

function signerFor (provider) {
  const key = process.env.ACTA_EAS_DEPLOYER_KEY;
  if (!key) throw new Error('ACTA_EAS_DEPLOYER_KEY is not set; provide it out of band through the environment');
  return new Wallet(key, provider);
}

async function requireChain (provider, profile) {
  const { chainId } = await provider.getNetwork();
  if (chainId !== BigInt(profile.chain_id)) {
    throw new Error(`wrong chain: profile ${profile.profile} expects ${profile.chain_id}, node answered ${chainId}`);
  }
}

async function requireOfficialCode (provider, deployment) {
  for (const [name, address] of [['eas', deployment.eas], ['schema_registry', deployment.schema_registry]]) {
    const code = await provider.getCode(address);
    if (code === '0x') throw new Error(`no contract at ${name} ${address}`);
    if (!isOfficialCode(name, code)) throw new Error(`${name} at ${address} is not the EAS ${EAS_PACKAGE_VERSION} bytecode`);
  }
  const eas = new Contract(deployment.eas, EAS_ARTIFACT.abi, provider);
  if ((await eas.getSchemaRegistry()).toLowerCase() !== deployment.schema_registry) {
    throw new Error('this EAS points at a different SchemaRegistry');
  }
}

/** Deploy SchemaRegistry, then EAS pointing at it. Writes deployments/<profile>.json. */
async function deploy (profileName, { outDir = path.join(__dirname, '..', 'deployments') } = {}) {
  const profile = loadProfile(profileName);
  const out = path.join(outDir, `${profile.profile}.json`);
  if (fs.existsSync(out)) throw new Error(`${out} exists: EAS is already deployed for this profile`);
  const provider = providerFor(profile);
  await requireChain(provider, profile);
  const signer = signerFor(provider);

  // Addresses come from the mined receipts, never from a nonce guessed before sending.
  const deployOne = async (artifact, args) => {
    const sent = await new ContractFactory(artifact.abi, artifact.bytecode, signer).deploy(...args);
    const receipt = await sent.deploymentTransaction().wait(confirmations());
    if (receipt.status !== 1 || !receipt.contractAddress) throw new Error('deployment transaction failed');
    return { receipt, address: receipt.contractAddress.toLowerCase() };
  };
  const registry = await deployOne(REGISTRY_ARTIFACT, []);
  const easDeployed = await deployOne(EAS_ARTIFACT, [registry.address]);
  const registryReceipt = registry.receipt;
  const easReceipt = easDeployed.receipt;
  const eas = new Contract(easDeployed.address, EAS_ARTIFACT.abi, provider);

  const deployment = {
    deployment_version: DEPLOYMENT_VERSION,
    profile: profile.profile,
    network: profile.network,
    chain_id: profile.chain_id,
    eas_package: `${EAS_PACKAGE}@${EAS_PACKAGE_VERSION}`,
    eas_version: await eas.version(),
    schema_registry: registry.address,
    schema_registry_tx: registryReceipt.hash,
    schema_registry_block: registryReceipt.blockNumber,
    eas: easDeployed.address,
    eas_tx: easReceipt.hash,
    eas_block: easReceipt.blockNumber,
    deployer: signer.address.toLowerCase(),
    package_runtime_keccak256: EXPECTED_CODE,
    deployed_runtime_keccak256: {
      eas: codeHash(await provider.getCode(easDeployed.address)),
      schema_registry: codeHash(await provider.getCode(registry.address))
    }
  };
  await requireOfficialCode(provider, deployment);
  writeNew(out, deployment);
  return deployment;
}

async function connect (deploymentFile, withSigner) {
  const deployment = readJson(deploymentFile);
  if (deployment.deployment_version !== DEPLOYMENT_VERSION) throw new Error('unknown deployment record');
  const profile = loadProfile(deployment.profile);
  if (profile.network !== deployment.network) throw new Error('deployment and profile disagree on the network');
  const provider = providerFor(profile);
  await requireChain(provider, profile);
  await requireOfficialCode(provider, deployment);
  return { deployment, provider, signer: withSigner ? signerFor(provider) : null };
}

async function registerSchema (deploymentFile) {
  const { deployment, signer } = await connect(deploymentFile, true);
  const registry = new Contract(deployment.schema_registry, REGISTRY_ARTIFACT.abi, signer);
  const uid = schemaUID();
  const existing = await registry.getSchema(uid);
  if (existing.uid !== ZERO_BYTES32) return { schema_uid: uid, already_registered: true };
  const receipt = await (await registry.register(SCHEMA, ZERO_ADDRESS, false)).wait(confirmations());
  return { schema_uid: uid, already_registered: false, transaction_hash: receipt.hash };
}

async function publish (deploymentFile, epochRoot) {
  normalizeEpochRoot(epochRoot);
  const { deployment, provider, signer } = await connect(deploymentFile, true);
  const registry = new Contract(deployment.schema_registry, REGISTRY_ARTIFACT.abi, provider);
  const uid = schemaUID();
  const record = await registry.getSchema(uid);
  if (record.uid === ZERO_BYTES32) throw new Error('ACTA schema is not registered here; run register-schema');
  const eas = new Contract(deployment.eas, EAS_ARTIFACT.abi, signer);
  const data = AbiCoder.defaultAbiCoder().encode(['bytes32'], [`0x${epochRoot}`]);
  const receipt = await (await eas.attest({
    schema: uid,
    data: { recipient: ZERO_ADDRESS, expirationTime: 0n, revocable: false, refUID: ZERO_BYTES32, data, value: 0n }
  })).wait(confirmations());
  const attested = receipt.logs
    .filter((log) => log.address.toLowerCase() === deployment.eas)
    .map((log) => { try { return eas.interface.parseLog(log) } catch { return null } })
    .find((event) => event?.name === 'Attested');
  if (!attested) throw new Error('the confirmed transaction holds no Attested event from this EAS');
  return {
    evidence_version: EVIDENCE_VERSION,
    anchor_ref: { substrate: 'eas', network: deployment.network, tx_id: receipt.hash, slot: receipt.blockNumber, epoch_root: epochRoot },
    eas: {
      chain_id: deployment.chain_id,
      contract_address: deployment.eas,
      schema_registry_address: deployment.schema_registry,
      schema_uid: uid,
      attestation_uid: attested.args.uid.toLowerCase(),
      attester: signer.address.toLowerCase(),
      schema: SCHEMA,
      resolver: ZERO_ADDRESS,
      revocable: false
    }
  };
}

/** Check an evidence file against the chain it names. Returns named checks; never throws on a failed check. */
async function verify (deploymentFile, evidenceFile) {
  const deployment = readJson(deploymentFile);
  const evidence = readJson(evidenceFile);
  const profile = loadProfile(deployment.profile);
  const provider = providerFor(profile);
  const checks = [];
  const check = (name, passed, detail) => checks.push({ name, passed: Boolean(passed), detail });
  const e = evidence.eas ?? {};
  const ref = evidence.anchor_ref ?? {};

  check('evidence_version', evidence.evidence_version === EVIDENCE_VERSION, evidence.evidence_version);
  check('evidence_names_this_deployment',
    ref.network === deployment.network && e.chain_id === deployment.chain_id &&
    e.contract_address === deployment.eas && e.schema_registry_address === deployment.schema_registry,
    `${ref.network} ${e.contract_address}`);
  const { chainId } = await provider.getNetwork();
  check('node_is_on_the_named_chain', chainId === BigInt(deployment.chain_id), `node ${chainId}, evidence ${deployment.chain_id}`);
  for (const [name, address] of [['eas', deployment.eas], ['schema_registry', deployment.schema_registry]]) {
    const code = await provider.getCode(address);
    check(`${name}_is_official_bytecode`, code !== '0x' && isOfficialCode(name, code), `${address} keccak ${code === '0x' ? 'none' : codeHash(code)}`);
  }
  const registry = new Contract(deployment.schema_registry, REGISTRY_ARTIFACT.abi, provider);
  const schema = await registry.getSchema(schemaUID());
  check('acta_schema_registered', schema.uid.toLowerCase() === schemaUID() && schema.schema === SCHEMA &&
    schema.resolver === ZERO_ADDRESS && schema.revocable === false, schema.schema);
  const eas = new Contract(deployment.eas, EAS_ARTIFACT.abi, provider);
  const a = await eas.getAttestation(e.attestation_uid ?? ZERO_BYTES32);
  const expectedData = /^[0-9a-f]{64}$/.test(ref.epoch_root ?? '') ? AbiCoder.defaultAbiCoder().encode(['bytes32'], [`0x${ref.epoch_root}`]) : null;
  check('attestation_exists', a.uid !== ZERO_BYTES32 && a.uid.toLowerCase() === e.attestation_uid, a.uid);
  check('attestation_uses_acta_schema', a.schema.toLowerCase() === schemaUID(), a.schema);
  check('attestation_commits_the_epoch_root', expectedData !== null && a.data.toLowerCase() === expectedData, a.data);
  check('attester_matches_evidence', a.attester.toLowerCase() === e.attester, a.attester);
  check('attestation_not_revocable_and_not_revoked', a.revocable === false && a.revocationTime === 0n, `revocable=${a.revocable} revoked=${a.revocationTime}`);
  const receipt = await provider.getTransactionReceipt(ref.tx_id ?? ZERO_BYTES32);
  const logged = receipt?.logs.some((log) => {
    if (log.address.toLowerCase() !== deployment.eas) return false;
    try { const ev = eas.interface.parseLog(log); return ev?.name === 'Attested' && ev.args.uid.toLowerCase() === e.attestation_uid } catch { return false }
  });
  check('transaction_logged_this_attestation', receipt?.status === 1 && logged && receipt.blockNumber === ref.slot, ref.tx_id);

  return {
    verdict: checks.every((c) => c.passed) ? 'confirmed' : 'not_confirmed',
    checks,
    residual: [
      'SINGLE-NODE: one node was asked.',
      'FINALITY-NOT-CHECKED: block depth and finality were not examined.',
      'ATTESTER-SELF-DECLARED: the attester address is whoever held the key; TR-SIGNER-SELF applies.'
    ]
  };
}

async function main (argv) {
  const [command, ...args] = argv;
  let result;
  if (command === 'deploy' && args.length === 1) result = await deploy(args[0]);
  else if (command === 'register-schema' && args.length === 1) result = await registerSchema(args[0]);
  else if (command === 'publish' && args.length === 2) result = await publish(args[0], args[1]);
  else if (command === 'verify' && args.length === 2) result = await verify(args[0], args[1]);
  else {
    process.stderr.write('usage: eas-deploy.cjs deploy <profile> | register-schema <deployment.json> | publish <deployment.json> <epoch-root> | verify <deployment.json> <evidence.json>\n');
    process.exitCode = 2;
    return;
  }
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  if (command === 'verify' && result.verdict !== 'confirmed') process.exitCode = 1;
}

module.exports = { deploy, registerSchema, publish, verify, schemaUID, loadProfile, isOfficialCode, EXPECTED_CODE, SCHEMA };

if (require.main === module) {
  main(process.argv.slice(2)).catch((error) => {
    process.stderr.write(`eas-deploy: ${error.message}\n`);
    process.exitCode = 1;
  });
}

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ganache = require('ganache');
const { Wallet } = require('ethers');
const kit = require('../src/eas-deploy.cjs');

// The schema UID depends only on the schema string, resolver and revocability, so it is the
// same on every chain. It must equal the one ACTA registered on Base Sepolia (ADR-012).
const BASE_SEPOLIA_SCHEMA_UID = '0x1fbe4ca64e41bb8503eafb480385306db0f8d18aa67c152839e4b50cd4325f71';
const ROOT = 'bd60c5e6fbdd425047387e9d87f1a3e2b3307ed718d229b19141afd843238fba';

test('the ACTA schema UID is the same as on Base Sepolia', () => {
  assert.equal(kit.schemaUID(), BASE_SEPOLIA_SCHEMA_UID);
});

test('the shipped profiles name the chains the official docs give', () => {
  assert.deepEqual([kit.loadProfile('plasma-testnet').chain_id, kit.loadProfile('stable-testnet').chain_id], [9746, 2201]);
});

test('deploy, register, publish and verify on a local chain', async (t) => {
  const node = ganache.server({ chain: { chainId: 9746 }, logging: { quiet: true } });
  await node.listen(0, '127.0.0.1');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'acta-eas-'));
  const key = Wallet.createRandom().privateKey; // throwaway, local only
  const address = new Wallet(key).address;
  await node.provider.request({ method: 'evm_setAccountBalance', params: [address, '0x8AC7230489E80000'] });
  const profileFile = path.join(dir, 'local-test.json');
  fs.writeFileSync(profileFile, JSON.stringify({ profile: 'local-test', network: 'eip155:9746', chain_id: 9746, rpc_url: `http://127.0.0.1:${node.address().port}` }));
  process.env.ACTA_EAS_DEPLOYER_KEY = key;
  process.env.ACTA_EAS_CONFIRMATIONS = '1';
  process.env.ACTA_EAS_PROFILE_DIR = dir;
  t.after(async () => { for (const k of ['ACTA_EAS_DEPLOYER_KEY', 'ACTA_EAS_CONFIRMATIONS', 'ACTA_EAS_PROFILE_DIR']) delete process.env[k]; await node.close() });
  const outDir = path.join(dir, 'deployments');

  const deployment = await kit.deploy(profileFile, { outDir });
  const deploymentFile = path.join(outDir, 'local-test.json');
  assert.match(deployment.eas_version, /^\d+\.\d+\.\d+$/);
  assert.deepEqual(deployment.package_runtime_keccak256, kit.EXPECTED_CODE);
  assert.notEqual(deployment.deployed_runtime_keccak256.eas, kit.EXPECTED_CODE.eas, 'immutables are filled in at deployment');
  assert.equal(deployment.deployer, address.toLowerCase());
  assert.ok(!fs.readFileSync(deploymentFile, 'utf8').includes(key.slice(2)), 'the key is never written');
  await assert.rejects(kit.deploy(profileFile, { outDir }), /already deployed/);

  const registered = await kit.registerSchema(deploymentFile);
  assert.equal(registered.schema_uid, BASE_SEPOLIA_SCHEMA_UID);
  assert.equal((await kit.registerSchema(deploymentFile)).already_registered, true);

  const evidence = await kit.publish(deploymentFile, ROOT);
  assert.equal(evidence.evidence_version, 'acta.eas-anchor-evidence.v1');
  assert.equal(evidence.anchor_ref.network, 'eip155:9746');
  assert.equal(evidence.eas.contract_address, deployment.eas);
  const evidenceFile = path.join(dir, 'evidence.json');
  fs.writeFileSync(evidenceFile, JSON.stringify(evidence));

  const good = await kit.verify(deploymentFile, evidenceFile);
  assert.equal(good.verdict, 'confirmed', JSON.stringify(good.checks.filter((c) => !c.passed)));
  assert.equal(good.checks.length, 12);

  // Evidence claiming a different root is caught by the chain, not by the file.
  const forged = path.join(dir, 'forged.json');
  fs.writeFileSync(forged, JSON.stringify({ ...evidence, anchor_ref: { ...evidence.anchor_ref, epoch_root: 'aa'.repeat(32) } }));
  const bad = await kit.verify(deploymentFile, forged);
  assert.equal(bad.verdict, 'not_confirmed');
  assert.deepEqual(bad.checks.filter((c) => !c.passed).map((c) => c.name), ['attestation_commits_the_epoch_root']);

  // A deployment record pointing at a contract that is not EAS is refused before any write.
  const wrong = path.join(dir, 'wrong.json');
  fs.writeFileSync(wrong, JSON.stringify({ ...deployment, eas: deployment.schema_registry }));
  await assert.rejects(kit.publish(wrong, ROOT), /not the EAS/);
});

const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const vm = require('node:vm');
const {applyPatches, checksum} = require('./motion_auto_loader.cjs');
const profile = require('../resource-override/motion-patches.json');

const [input, sourceUrl, output] = process.argv.slice(2);
const source = fs.readFileSync(input, 'utf8');
const candidate = applyPatches(source, profile.patches);
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const sourceHash = sha(source);
const candidateHash = sha(candidate);
if (sourceHash === profile.reference_sha256) {
  assert.equal(candidateHash, profile.reference_output_sha256);
}
new vm.Script(candidate, {filename: sourceUrl});
const manifest = {
  schema: 1,
  source_url: sourceUrl,
  raw_sha256: sourceHash,
  source_length: source.length,
  source_checksum: checksum(source),
  output_sha256: candidateHash,
  output_checksum: checksum(candidate),
  patches: profile.patches
};
fs.writeFileSync(output, JSON.stringify(manifest, null, 2) + '\n');

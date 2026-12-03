const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const {applyPatches, checksum, configuration} = require('../tools/motion_auto_loader.cjs');

const officialUrl = 'https://devast.io/js/u86nYlvtmJS6lWntVKCCO.js';
const updateUrl = 'https://example.com/current.json';
const source = 'result.push("official");';
const patches = [{before: '"official"', after: '"motion"'}];
const manifest = {
  schema: 1, source_url: officialUrl, source_length: source.length,
  source_checksum: checksum(source), output_checksum: checksum(applyPatches(source, patches)), patches
};

function run(update, src = officialUrl) {
  const result = [], requests = [];
  class MockRequest {
    open(method, url, async) {
      assert.equal(method, 'GET');
      assert.equal(async, false);
      this.responseURL = url;
      requests.push(url);
    }
    send() {
      const url = new URL(this.responseURL);
      assert(url.searchParams.size);
      const native = url.origin === 'https://devast.io';
      this.status = native || update ? 200 : 404;
      this.responseText = native ? source : JSON.stringify(update);
    }
  }
  const loader = configuration(updateUrl).data[0].rules[0].file;
  vm.runInNewContext(loader, {document: {currentScript: {src}}, XMLHttpRequest: MockRequest,
    URL, result, console: {warn() {}, error() {}}});
  return {result, requests};
}

test('runs the matching animation update exactly once', () => {
  const {result, requests} = run(manifest);
  assert.deepEqual(result, ['motion']);
  assert.equal(requests.length, 2);
});

test('keeps the official script on missing, stale or corrupt updates', () => {
  for (const update of [null, {...manifest, source_url: officialUrl.replace('u86', 'u87')},
    {...manifest, source_checksum: 0}, {...manifest, output_checksum: 0},
    {...manifest, patches: [{before: '"unknown"', after: '"motion"'}]}]) {
    assert.deepEqual(run(update).result, ['official']);
  }
});

test('passes through auxiliary scripts without asking for a motion update', () => {
  const {result, requests} = run(manifest, 'https://devast.io/js/widget.min.js');
  assert.deepEqual(result, ['official']);
  assert.equal(requests.length, 1);
});

test('rebases unique anchors and rejects ambiguous or overlapping patches', () => {
  assert.equal(applyPatches('newBuild();\n' + source, patches), 'newBuild();\nresult.push("motion");');
  assert.throws(() => applyPatches(source + source, patches), /ambiguous/);
  assert.throws(() => applyPatches(source, [...patches, {before: 'push("official")', after: ''}]), /overlap/);
});

const fs = require('node:fs');
const path = require('node:path');

const manifestUrl = 'https://raw.githubusercontent.com/Abricos2050934/Devast-io/motion-updates/current.json';

function checksum(source) {
  let hash = 2166136261;
  for (let i = 0; i < source.length; i++) {
    hash = Math.imul(hash ^ source.charCodeAt(i), 16777619);
  }
  return hash >>> 0;
}

function applyPatches(source, patches) {
  const edits = patches.map(({ before, after }) => {
    const start = source.indexOf(before);
    if (!before || start < 0 || source.indexOf(before, start + 1) !== -1) {
      throw new Error('Motion patch anchor is missing or ambiguous');
    }
    return { start, end: start + before.length, after };
  }).sort((a, b) => a.start - b.start);
  const output = [];
  let cursor = 0;
  for (const edit of edits) {
    if (edit.start < cursor) throw new Error('Motion patch anchors overlap');
    output.push(source.slice(cursor, edit.start), edit.after);
    cursor = edit.end;
  }
  output.push(source.slice(cursor));
  return output.join('');
}

function configuration(url = manifestUrl) {
  const loader = `/* Devast Motion auto-update loader */
(function () {
  const originalUrl = document.currentScript?.src;
  if (!originalUrl) return;
  function get(url) {
    const request = new XMLHttpRequest();
    request.open("GET", url, false);
    request.send(null);
    if (request.status !== 200 || !request.responseText ||
        new URL(request.responseURL).origin !== new URL(url).origin) {
      throw new Error("HTTP " + request.status);
    }
    return request.responseText;
  }
  ${checksum.toString()}
  ${applyPatches.toString()}
  let source;
  try {
    const nativeUrl = new URL(originalUrl);
    nativeUrl.searchParams.set("devast-motion-source", "1");
    source = get(nativeUrl.href);
    if (/^\\s*(?:<|\\/\\* Devast Motion auto-update loader)/.test(source)) {
      throw new Error("The source request did not return the official script");
    }
  } catch (error) {
    console.error("[Devast Motion] Could not load the official script", error);
    return;
  }
  let code = source;
  if (/^\\/js\\/[A-Za-z0-9]{16,}\\.js$/.test(new URL(originalUrl).pathname)) {
    try {
      const updateUrl = new URL(${JSON.stringify(url)});
      updateUrl.searchParams.set("t", String(Date.now()));
      const update = JSON.parse(get(updateUrl.href));
      if (update.schema === 1 && update.source_url === originalUrl &&
          update.source_length === source.length && update.source_checksum === checksum(source)) {
        const candidate = applyPatches(source, update.patches);
        if (checksum(candidate) !== update.output_checksum) throw new Error("Invalid update checksum");
        code = candidate;
      }
    } catch (error) {
      console.warn("[Devast Motion] Using the official script", error);
    }
  }
  (0, eval)(code);
})();`;
  // Match the Rust loader's wildcard. The query on the source request gives it a distinct URL.
  return {v: 1, data: [{id: 'd1', matchUrl: 'https://devast.io/*', on: true,
    rules: [{type: 'fileOverride', match: '**://devast.io/js/*.js', on: true, fileId: 'f1', file: loader}]}]};
}

module.exports = {applyPatches, checksum, configuration};
if (require.main === module) {
  const out = path.resolve(process.argv[2] || 'resource-override/Devast-io-Motion-Auto-Update.json');
  fs.mkdirSync(path.dirname(out), {recursive: true});
  fs.writeFileSync(out, JSON.stringify(configuration(), null, 2) + '\n');
}

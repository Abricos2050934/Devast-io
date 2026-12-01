// Static correspondence analysis for the third uploaded client.
// The downloaded client is parsed only; none of its code is executed in Node.
const fs = require('node:fs');
const {analyze, obfuscated} = require('./updater/static.cjs');
const {readonlyConstants, semanticCanonical} = require('./updater/semantic.cjs');

function property(analysis, node) {
  if (node.type === 'MemberExpression') {
    return node.computed ? analysis.constant(node.property) : node.property.name;
  }
  if (node.type === 'Property') {
    return node.computed ? analysis.constant(node.key) : node.key.name ?? node.key.value;
  }
}

function index(source) {
  const analysis = readonlyConstants(analyze(source));
  const groups = new Map();
  const canonical = new Map();
  for (const fn of analysis.functions) {
    if (fn.end - fn.start > 80000) continue;
    const value = semanticCanonical(analysis, fn);
    canonical.set(fn, value);
    if (!groups.has(value.hash)) groups.set(value.hash, []);
    groups.get(value.hash).push(fn);
  }
  return {analysis, groups, canonical};
}

const [oldPath, currentPath, outputPath] = process.argv.slice(2);
if (!oldPath || !currentPath || !outputPath) {
  throw Error('Usage: node tools/analyze_uploaded_third_port.cjs old.js current.js report.json');
}

const old = index(fs.readFileSync(oldPath, 'utf8'));
const current = index(fs.readFileSync(currentPath, 'utf8'));
const pairs = [];
const identifierVotes = new Map();
const propertyVotes = new Map();
const vote = (map, before, after) => {
  if (!map.has(before)) map.set(before, new Map());
  const values = map.get(before);
  values.set(after, (values.get(after) || 0) + 1);
};

for (const [hash, previous] of old.groups) {
  const next = current.groups.get(hash);
  if (previous.length !== 1 || next?.length !== 1) continue;
  const left = previous[0];
  const right = next[0];
  const leftCanonical = old.canonical.get(left);
  const rightCanonical = current.canonical.get(right);
  pairs.push({
    old: {name: left.id?.name || null, start: left.start, end: left.end},
    current: {name: right.id?.name || null, start: right.start, end: right.end}
  });
  for (const [path, leftNode] of leftCanonical.entries) {
    const rightNode = rightCanonical.entries.get(path);
    if (!rightNode) continue;
    if (leftNode.type === 'Identifier' && rightNode.type === 'Identifier') {
      if (obfuscated(leftNode.name)) vote(identifierVotes, leftNode.name, rightNode.name);
    }
    if (leftNode.type === rightNode.type && ['MemberExpression', 'Property'].includes(leftNode.type)) {
      const before = property(old.analysis, leftNode);
      const after = property(current.analysis, rightNode);
      if (typeof before === 'string' && typeof after === 'string' && obfuscated(before)) {
        vote(propertyVotes, before, after);
      }
    }
  }
}

function summarize(votes) {
  return Object.fromEntries([...votes].map(([before, values]) => {
    const sorted = [...values].sort((a, b) => b[1] - a[1]);
    return [before, {
      selected: sorted.length === 1 || sorted[0][1] > sorted[1][1] ? sorted[0][0] : null,
      candidates: sorted.map(([name, count]) => ({name, count}))
    }];
  }));
}

function externalReferences() {
  const source = old.analysis.source;
  const ranges = [
    [source.indexOf('// ========== GROK MOD:'), source.indexOf('// ========== END GROK MOD ==========')],
    [source.indexOf('/* ===================== MOD BLOCK (ported) ===================== */'), source.indexOf('/* =================== MOD BLOCK end =================== */')]
  ];
  // Native-to-native mapping has no uploaded module markers; identifier and
  // property correspondence is still useful for adapting a later release.
  if (ranges.some(([start, end]) => start < 0 || end < start)) return [];
  const inside = position => ranges.some(([start, end]) => position >= start && position <= end);
  const refs = new Map();
  for (const node of old.analysis.nodes) {
    if (node.type !== 'Identifier' || !inside(node.start)) continue;
    const parent = old.analysis.parent.get(node);
    const property = parent?.type === 'MemberExpression' && !parent.computed && parent.property === node ||
      parent?.type === 'Property' && !parent.computed && parent.key === node;
    if (property) continue;
    const binding = old.analysis.binding(node);
    if (binding?.node && inside(binding.node.start)) continue;
    refs.set(node.name, (refs.get(node.name) || 0) + 1);
  }
  return [...refs].sort((a, b) => b[1] - a[1]).map(([name, count]) => {
    const reference = old.analysis.nodes.find(node => node.type === 'Identifier' && node.name === name && inside(node.start));
    const constant = old.analysis.constant(reference);
    return constant === undefined ? {name, count} : {name, count, constant};
  });
}

function modulePropertyReferences() {
  const source = old.analysis.source;
  const ranges = [
    [source.indexOf('// ========== GROK MOD:'), source.indexOf('// ========== END GROK MOD ==========')],
    [source.indexOf('/* ===================== MOD BLOCK (ported) ===================== */'), source.indexOf('/* =================== MOD BLOCK end =================== */')]
  ];
  if (ranges.some(([start, end]) => start < 0 || end < start)) return [];
  const inside = position => ranges.some(([start, end]) => position >= start && position <= end);
  const refs = new Map();
  for (const node of old.analysis.nodes) {
    if (node.type !== 'MemberExpression' || !inside(node.start)) continue;
    const name = property(old.analysis, node);
    if (typeof name === 'string') refs.set(name, (refs.get(name) || 0) + 1);
  }
  return [...refs].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({name, count}));
}

const report = {
  scope: 'Static candidate correspondences; mappings remain evidence for a reviewed port.',
  oldFunctions: old.analysis.functions.length,
  currentFunctions: current.analysis.functions.length,
  exactUniqueFunctionPairs: pairs.length,
  pairs,
  identifiers: summarize(identifierVotes),
  properties: summarize(propertyVotes),
  moduleExternalReferences: externalReferences(),
  modulePropertyReferences: modulePropertyReferences()
};
fs.writeFileSync(outputPath, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({
  oldFunctions: report.oldFunctions,
  currentFunctions: report.currentFunctions,
  exactUniqueFunctionPairs: report.exactUniqueFunctionPairs,
  identifierMappings: Object.keys(report.identifiers).length,
  propertyMappings: Object.keys(report.properties).length
}));

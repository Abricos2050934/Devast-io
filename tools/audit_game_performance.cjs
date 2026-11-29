// Read-only AST inventory. Never executes the downloaded game or sends requests.
const fs = require('node:fs');
const path = require('node:path');
const {analyze, children, isFunction, hash} = require('./updater/static.cjs');

function inventory(source) {
  const analysis = analyze(source);
  const rows = [], owner = new WeakMap(), byNode = new WeakMap();
  function property(node) {
    return node.computed ? analysis.constant(node.property) : node.property.name;
  }
  function visit(node, current, loopDepth = 0) {
    if (isFunction(node)) {
      let name = node.id?.name;
      const parent = analysis.parent.get(node);
      if (!name && parent?.type === 'VariableDeclarator') name = parent.id.name;
      if (!name && parent?.type === 'AssignmentExpression') name = source.slice(parent.left.start, parent.left.end);
      if (!name && parent?.type === 'Property') name = parent.key.name || parent.key.value;
      current = {id: 'f' + node.start, name: name || '(anonymous)', start: node.start, end: node.end,
        characters: node.end - node.start, nodes: 0, loops: 0, maxLoopDepth: 0,
        allocations: {array: 0, object: 0, constructor: 0, closure: 0}, calls: {}, directCallees: []};
      rows.push(current); byNode.set(node, current); loopDepth = 0;
    }
    if (current) {
      owner.set(node, current); current.nodes++;
      if (/^(ForStatement|ForInStatement|ForOfStatement|WhileStatement|DoWhileStatement)$/.test(node.type)) {
        current.loops++; loopDepth++; current.maxLoopDepth = Math.max(current.maxLoopDepth, loopDepth);
      }
      if (node.type === 'ArrayExpression') current.allocations.array++;
      if (node.type === 'ObjectExpression') current.allocations.object++;
      if (node.type === 'NewExpression') current.allocations.constructor++;
      if (node.type === 'CallExpression') {
        let key;
        if (node.callee.type === 'MemberExpression') {
          const p = property(node.callee);
          if (typeof p === 'string') key = (node.callee.object.name || 'member') + '.' + p;
        } else if (node.callee.type === 'Identifier') key = node.callee.name;
        if (key) current.calls[key] = (current.calls[key] || 0) + 1;
      }
    }
    for (const [,, child] of children(node)) {
      if (current && isFunction(child)) current.allocations.closure++;
      visit(child, current, loopDepth);
    }
  }
  visit(analysis.tree, null);
  for (const node of analysis.nodes) {
    if (node.type !== 'CallExpression' || node.callee.type !== 'Identifier') continue;
    const binding = analysis.binding(node.callee);
    const target = binding?.node?.type === 'FunctionDeclaration' ? binding.node : binding?.init;
    const row = owner.get(node), callee = byNode.get(target);
    if (row && callee && !row.directCallees.includes(callee.id)) row.directCallees.push(callee.id);
  }
  const counts = {};
  for (const node of analysis.nodes) counts[node.type] = (counts[node.type] || 0) + 1;
  return {analysis, rows, counts};
}

// A readable excerpt only: replace escaped string values and constant aliases.
// Do not evaluate these excerpts or use them to build a game client.
function excerpt(analysis, node) {
  const edits = [];
  function visit(n, parent) {
    if (n.type === 'Literal' && typeof n.value === 'string')
      edits.push({start:n.start,end:n.end,text:JSON.stringify(n.value)});
    if (n.type === 'MemberExpression' && n.computed) {
      const value = analysis.constant(n.property);
      if (typeof value === 'string' || typeof value === 'number' && Number.isFinite(value))
        edits.push({start:n.property.start,end:n.property.end,text:JSON.stringify(value)});
    }
    for (const [,, child] of children(n)) visit(child, n);
  }
  visit(node, null);
  let result = analysis.source.slice(node.start,node.end), previous = Infinity;
  for (const e of edits.sort((a,b) => b.start - a.start || b.end - a.end)) {
    if (e.end > previous) continue;
    result = result.slice(0,e.start-node.start) + e.text + result.slice(e.end-node.start);
    previous = e.start;
  }
  return require('js-beautify').js(result, {indent_size:2});
}

function main() {
  const [input, output] = process.argv.slice(2);
  if (!input || !output) throw Error('Usage: node tools/audit_game_performance.cjs decoded-game.js output-directory');
  const source = fs.readFileSync(input,'utf8');
  const {analysis,rows,counts} = inventory(source);
  fs.mkdirSync(output,{recursive:true});
  fs.writeFileSync(path.join(output,'function-inventory.json'),JSON.stringify({
    scope:'static inventory of all decoded functions; counts are not CPU time or proof of manual line-by-line review',
    input:path.resolve(input),sha256:hash(source),functions:rows.length,nodes:analysis.nodes.length,nodeTypes:counts,rows
  },null,2)+'\n');
  const names = ['ㅤ７̅','с٣ࡇ','ι๐ᚅ','εܙɑ','ϲ๘‍','ο̢๖','ⲟ︍ߌ','ⲥ̊ܛ','ᅟࡈᄇ'];
  let text = '# Native excerpts for inspection\n\n';
  for (const name of names) {
    const fn = analysis.functions.find(n=>n.id?.name===name);
    if (!fn) continue;
    const row = rows.find(r=>r.start===fn.start);
    text += `## ${name}\n\nDecoded UTF-16 range [${fn.start}, ${fn.end}), loops: ${row.loops}.\n\n\`\`\`js\n${excerpt(analysis,fn)}\n\`\`\`\n\n`;
  }
  fs.writeFileSync(path.join(output,'native-excerpts.md'),text);
  const top = rows.filter(r=>r.loops).sort((a,b)=>b.loops-a.loops).slice(0,24)
    .map(({id,name,loops,maxLoopDepth,nodes})=>({id,name,loops,maxLoopDepth,nodes}));
  console.log(JSON.stringify({functions:rows.length,nodes:analysis.nodes.length,topLoops:top},null,2));
}
if (require.main === module) main();
module.exports = {inventory,excerpt};

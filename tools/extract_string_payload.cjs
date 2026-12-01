const fs = require('node:fs');
const acorn = require('acorn');

const [inputPath, outputDirectory] = process.argv.slice(2);
if (!inputPath || !outputDirectory) {
  throw new Error('Usage: node tools/extract_string_payload.cjs input.js output-directory');
}

const source = fs.readFileSync(inputPath, 'utf8');
const tree = acorn.parse(source, {ecmaVersion: 'latest'});

function stringConstant(node) {
  if (node?.type === 'Literal' && typeof node.value === 'string') return node.value;
  if (node?.type === 'BinaryExpression' && node.operator === '+') {
    const left = stringConstant(node.left);
    const right = stringConstant(node.right);
    if (left !== undefined && right !== undefined) return left + right;
  }
}

const payloads = [];
for (const statement of tree.body) {
  const expression = statement.type === 'ExpressionStatement' && statement.expression;
  if (expression?.type !== 'CallExpression') continue;
  for (const argument of expression.arguments) {
    if (argument.type !== 'AssignmentExpression' || argument.left.type !== 'Identifier' || argument.left.name !== 'c') continue;
    if (argument.right.type !== 'ArrayExpression') continue;
    for (const element of argument.right.elements) {
      if (element?.type !== 'CallExpression' || element.callee.type !== 'Identifier' || element.callee.name !== 'l') continue;
      const value = stringConstant(element.arguments[0]);
      if (value === undefined) throw new Error('Payload contains a non-string expression');
      acorn.parse(value, {ecmaVersion: 'latest'});
      payloads.push(value);
    }
  }
}

if (!payloads.length) throw new Error('No static string payloads found');
fs.mkdirSync(outputDirectory, {recursive: true});
payloads.forEach((payload, index) => fs.writeFileSync(`${outputDirectory}/payload-${index + 1}.js`, payload));
console.log(JSON.stringify({payloads: payloads.map((payload, index) => ({file: `payload-${index + 1}.js`, bytes: Buffer.byteLength(payload)}))}));

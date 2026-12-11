const fs = require('node:fs'), path = require('node:path');
function install(client) {
  const menu = fs.readFileSync(path.join(__dirname, 'purple-reference-menu.js'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '../menu-designs/purple-reference.css'), 'utf8');
  return require('./fast-loot-sweep.cjs').install(client) + '\n' + menu.replace('__MENU_CSS__', () => JSON.stringify(css));
}
module.exports = {install};

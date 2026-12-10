import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));const site=process.argv[2];if(!site)throw Error('Usage: node build.mjs <site-directory>');
fs.mkdirSync(path.join(site,'dist/server'),{recursive:true});fs.mkdirSync(path.join(site,'dist/.openai'),{recursive:true});
const source=fs.readFileSync(path.join(root,'worker.mjs'),'utf8').replace("/*__ADMIN_HTML__*/''",()=>JSON.stringify(fs.readFileSync(path.join(root,'admin.html'),'utf8')));
fs.writeFileSync(path.join(site,'dist/server/index.js'),source);fs.copyFileSync(path.join(site,'.openai/hosting.json'),path.join(site,'dist/.openai/hosting.json'));fs.cpSync(path.join(root,'drizzle'),path.join(site,'dist/drizzle'),{recursive:true});
console.log('Worker built; game/mod payload is not included.');

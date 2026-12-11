import fs from 'node:fs';
fs.mkdirSync('dist/server',{recursive:true});fs.mkdirSync('dist/.openai',{recursive:true});fs.mkdirSync('dist/drizzle',{recursive:true});
const page=fs.readFileSync('admin.html','utf8'),code=fs.readFileSync('worker.mjs','utf8').replace("/*ADMIN_PAGE*/''",()=>JSON.stringify(page)).replace("/*BRIDGE_PAGE*/''",()=>JSON.stringify(fs.readFileSync('bridge.html','utf8')));
fs.writeFileSync('dist/server/index.js',code);fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');fs.cpSync('drizzle','dist/drizzle',{recursive:true});

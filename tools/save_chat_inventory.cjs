// Generate the detailed handoff's evidence index; never includes ignored caches.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..');
const git=args=>cp.execFileSync('git',args,{cwd:root,maxBuffer:64*1024*1024}).toString();
const inventory='handoff/FILE-INVENTORY-2026-12-02.json';
const history='handoff/GIT-HISTORY-2026-12-02.txt';
const log=git(['log','HEAD','--reverse','--date=iso-strict','--format=commit %H%nDate: %ad%nSubject: %s','--name-status']);
fs.writeFileSync(path.join(root,history),'Git history through '+git(['rev-parse','HEAD']).trim()+'\nGenerated 2026-12-02. Author identities omitted; commit objects remain in Git.\n\n'+log);
const paths=[...new Set(git(['ls-files','--cached','--others','--exclude-standard','-z']).split('\0').filter(p=>p&&p!==inventory))].sort();
const files=paths.filter(p=>fs.existsSync(path.join(root,p))).map(p=>{
  const buffer=fs.readFileSync(path.join(root,p));
  return {path:p,bytes:buffer.length,sha256:crypto.createHash('sha256').update(buffer).digest('hex')};
});
fs.writeFileSync(path.join(root,inventory),JSON.stringify({date:'2026-12-02',baseCommit:git(['rev-parse','HEAD']).trim(),scope:'Tracked and nonignored project files at save time; self omitted to avoid recursive checksum',totalFiles:files.length,totalBytes:files.reduce((sum,f)=>sum+f.bytes,0),files},null,2)+'\n');
console.log(JSON.stringify({history,inventory,files:files.length,bytes:files.reduce((sum,f)=>sum+f.bytes,0)}));

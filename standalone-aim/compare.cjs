const fs=require('node:fs'),path=require('node:path'),{sha}=require('./pack-override.cjs'),parser=require('./parser.cjs');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const jsFiles=['standalone-aim/controller.js','standalone-aim/native-read.js','standalone-aim/native-camera-hook.js','standalone-aim/native-input-hook.js','standalone-aim/session-signatures.cjs'];
const rsFiles=['standalone-aim/src/lib.rs','standalone-aim/src/ballistics.rs','standalone-aim/src/motion.rs'];
const oldJS=['rust-mod/bridge.js','mod/ilm-aim.js','mod/responsive.js'];
const oldRS=['rust-mod/src/lib.rs','rust-mod/src/generated.rs','rust-mod/src/targeting.rs','rust-mod/src/tracking.rs','rust-mod/src/motion.rs','rust-mod/src/frame.rs','rust-mod/src/latency.rs'];
const jsTokens=s=>[...parser.tokenizer(s,{ecmaVersion:'latest'})].map(t=>t.type.label+':'+String(t.value??''));
const rsTokens=s=>[...s.matchAll(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\])*"|[A-Za-z_][A-Za-z_0-9]*|\d+(?:\.\d+)?|[^\s]/g)].map(m=>m[0]).filter(t=>!t.startsWith('//')&&!t.startsWith('/*'));
function compare(tokens,files,tokenize){const windows=new Set();for(let i=0;i+40<=tokens.length;i++)windows.add(tokens.slice(i,i+40).join('\0'));return files.map(file=>{const source=read(file),ts=tokenize(source),matches=new Set();for(let i=0;i+40<=ts.length;i++){const w=ts.slice(i,i+40).join('\0');if(windows.has(w))matches.add(w)}return {file,sha256:sha(source),matched40TokenWindows:matches.size};});}
const source=jsFiles.map(read).join('\n'),tokens=jsTokens(source),identifiers=new Set(tokens.filter(t=>t.startsWith('name:')).map(t=>t.slice(5)));
const forbidden=['__devastRustOps','__responsiveMod','wasm_bindgen','dispatch','run_program','nativePacketAngle','controlsAimDirection','__autoPortAimbotPacketTransport','WebSocket','XMLHttpRequest','fetch'];
const wasm=fs.readFileSync(path.join(__dirname,'dist/standalone_visual_aim.wasm')),module_=new WebAssembly.Module(wasm);
const report={method:'Exact contiguous 40-token windows, ignoring whitespace/comments; direct identifiers and Wasm imports.',limits:'Shorter and semantic overlaps are not excluded. Native game and protocol are shared and are outside the independent aim comparison.',
 sourceHashes:[...jsFiles,...rsFiles].map(file=>({file,sha256:sha(read(file))})),wasmSha256:sha(wasm),wasmImports:WebAssembly.Module.imports(module_),
 forbiddenInterfaces:forbidden.filter(x=>identifiers.has(x)),js:compare(tokens,oldJS,jsTokens),rust:compare(rsTokens(rsFiles.map(read).join('\n')),oldRS,rsTokens)};
report.status=!report.forbiddenInterfaces.length&&!report.wasmImports.length&&![...report.js,...report.rust].some(x=>x.matched40TokenWindows)?'passed':'review_required';
fs.writeFileSync(path.join(__dirname,'dist/comparison.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));if(report.status!=='passed')process.exitCode=1;

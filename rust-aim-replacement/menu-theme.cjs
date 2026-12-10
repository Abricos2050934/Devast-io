const fs=require('node:fs'),path=require('node:path');
function payload(theme='galaxy'){
 if(!['mono','galaxy'].includes(theme))throw Error('Unknown menu theme');
 const css=['base.css','mono.css',...(theme==='galaxy'?['galaxy.css']:[])].map(file=>fs.readFileSync(path.join(__dirname,'../menu-designs',file),'utf8')).join('\n').replaceAll('.dg.main','.dg.main.dv-theme');
 return '\n;('+install.toString()+')('+JSON.stringify(css)+','+JSON.stringify(theme)+');\n';
}
function install(css,theme){
 function mount(){
  const host=globalThis.__devastMod,gui=host?.menu;
  if(!gui)return false;
  if(gui.domElement.classList.contains('dv-theme'))return true;
  const el=gui.domElement,oldWidth=el.style.width;
  const style=document.createElement('style');style.dataset.devastTheme=theme;style.textContent=css;document.head.appendChild(style);
  const header=document.createElement('div');header.className='dv-menu-header';
  header.innerHTML='<div class="dv-brand"><span class="dv-mark">D</span><div><strong>DEVAST</strong><small>CONTROL PANEL</small></div><span class="dv-version">0.9.8</span></div><div class="dv-caption">Настрой игру под себя <span>H · меню</span></div>';
  el.prepend(header);el.classList.add('dv-theme');el.style.width='380px';
  const dispose=host.dispose.bind(host);host.dispose=function(){style.remove();header.remove();el.classList.remove('dv-theme');el.style.width=oldWidth;dispose();};
  return true;
 }
 let attempts=0;
 function attempt(){if(mount()||++attempts>=180)return;requestAnimationFrame(attempt);}
 attempt();
}
module.exports={payload};

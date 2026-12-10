// Cache the coloured halo separately from the crisp, existing clan label.
(()=>{
 const cache=new WeakMap(),padding=12;
 globalThis.__devastDrawClanGlow=(ctx,image,color,x,y,width,height)=>{
  if(!image||!Number.isFinite(width)||!Number.isFinite(height)||!image.width||!image.height)return;
  let entry=cache.get(image);
  if(!entry||entry.color!==color||entry.width!==image.width||entry.height!==image.height){
   const canvas=document.createElement('canvas');canvas.width=image.width+padding*2;canvas.height=image.height+padding*2;
   const halo=canvas.getContext('2d');halo.shadowColor=color;halo.shadowBlur=8;halo.drawImage(image,padding,padding);
   entry={color,width:image.width,height:image.height,canvas};cache.set(image,entry);
  }
  const sx=width/image.width,sy=height/image.height;
  ctx.save();
  try{ctx.shadowBlur=0;ctx.shadowColor='transparent';ctx.globalAlpha*=.85;
   ctx.drawImage(entry.canvas,x-padding*sx,y-padding*sy,width+padding*2*sx,height+padding*2*sy);
  }finally{ctx.restore();}
  // Original glyphs and their outline stay sharp and keep their original colour.
  ctx.drawImage(image,x,y,width,height);
 };
})();

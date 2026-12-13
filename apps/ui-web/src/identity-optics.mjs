// Raster diagnostics, not a legibility score or accessibility certification.
const linear=n=>{const s=n/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;};
const luminance=(r,g,b)=>.2126*linear(r)+.7152*linear(g)+.0722*linear(b);
export const OPTIC_SIZES=Object.freeze([16,24,32,64]);
export function inspectRaster(rgba,size,background){
 if(!Number.isInteger(size)||size<1||size>1024||rgba.length!==size*size*4||!/^#[0-9a-f]{6}$/i.test(background))throw Error('Invalid raster or background');
 const bg=[1,3,5].map(i=>parseInt(background.slice(i,i+2),16)),base=luminance(...bg);
 let alpha=0,painted=0,low=0,border=0,minX=size,minY=size,maxX=-1,maxY=-1,weightX=0,weightY=0;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4,a=rgba[i+3]/255;
  alpha+=a;weightX+=(x+.5)*a;weightY+=(y+.5)*a;
  if(a<.5)continue;
  painted++;
  minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
  if(x===0||y===0||x===size-1||y===size-1)border++;
  const rgb=bg.map((v,j)=>rgba[i+j]*a+v*(1-a)),l=luminance(...rgb);
  if((Math.max(l,base)+.05)/(Math.min(l,base)+.05)<3)low++;
 }
 return {size,coverage:100*alpha/(size*size),painted,lowContrast:painted?100*low/painted:null,border,
  bounds:painted?{width:maxX-minX+1,height:maxY-minY+1}:null,
  center:alpha?{x:100*weightX/alpha/size,y:100*weightY/alpha/size}:null,
  centerOffset:alpha?100*Math.hypot(weightX/alpha-size/2,weightY/alpha-size/2)/size:null};
}
export async function inspectArtwork(svg,background){
 const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
 try{
  const im=new Image();im.src=url;await im.decode();
  return OPTIC_SIZES.map(size=>{
   const c=document.createElement('canvas');c.width=c.height=size;
   const ctx=c.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Canvas unavailable');
   ctx.drawImage(im,0,0,size,size);
   return inspectRaster(ctx.getImageData(0,0,size,size).data,size,background);
  });
 }finally{URL.revokeObjectURL(url);}
}

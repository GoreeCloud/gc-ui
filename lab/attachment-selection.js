/** Local-only attachment selection model. Never reads file contents or transmits files. */
export function createAttachmentSelection({maxFiles=5,maxBytes=10*1024*1024}={}){
 if(!Number.isSafeInteger(maxFiles)||maxFiles<1||maxFiles>100||!Number.isSafeInteger(maxBytes)||maxBytes<1)throw new RangeError("Invalid attachment limits");
 let next=0,entries=[];
 const snapshot=()=>Object.freeze(entries.map(({id,file})=>Object.freeze({id,name:file.name,size:file.size,type:file.type})));
 return Object.freeze({
  add(files){
   let rejected=0;
   for(const file of files){
    if(!file||typeof file.name!=="string"||!file.name||typeof file.type!=="string"||!Number.isSafeInteger(file.size)||file.size<0||entries.length>=maxFiles||entries.reduce((n,e)=>n+e.file.size,0)+file.size>maxBytes||
      entries.some(e=>e.file.name===file.name&&e.file.size===file.size&&e.file.lastModified===file.lastModified)){rejected++;continue}
    entries.push({id:++next,file});
   }
   return Object.freeze({items:snapshot(),rejected});
  },
  remove(id){const size=entries.length;entries=entries.filter(e=>e.id!==id);return size!==entries.length},
  clear(){entries=[]},
  snapshot,
  files(){return Object.freeze(entries.map(e=>e.file))}
 });
}

import { closeSync, constants, fstatSync, lstatSync, openSync, readSync } from "node:fs";

const usage="Use [--json] or [--json] --archive <tgz> --expect-version <version>";

export function parsePackageVerificationArgs(args) {
  const seen=new Map();
  for(let i=0;i<args.length;i++){
    const flag=args[i];
    if(seen.has(flag) || !["--json","--archive","--expect-version"].includes(flag))
      throw new Error(usage);
    if(flag==="--json"){
      seen.set(flag,true);
      continue;
    }
    const value=args[++i];
    if(!value || value.startsWith("-")) throw new Error(usage);
    seen.set(flag,value);
  }
  if(seen.has("--archive")!==seen.has("--expect-version")) throw new Error(usage);
  return {
    jsonMode:seen.has("--json"),
    archivePath:seen.get("--archive")??null,
    expectedVersion:seen.get("--expect-version")??null
  };
}

/** Treat supplied bytes as opaque; never extract or execute an unverified archive. */
export function assertIdenticalArchive(path, canonical) {
  const failure="Supplied archive must be a regular file identical to the offline source pack";
  let fd;
  try {
    const before=lstatSync(path,{bigint:true});
    if(!before.isFile() || before.size!==BigInt(canonical.length)) throw Error(failure);
    fd=openSync(path,constants.O_RDONLY|(constants.O_NOFOLLOW??0)|(constants.O_NONBLOCK??0));
    const same=(a,b)=>a.isFile()&&a.dev===b.dev&&a.ino===b.ino&&a.size===b.size&&
      a.mtimeNs===b.mtimeNs&&a.ctimeNs===b.ctimeNs;
    if(!same(fstatSync(fd,{bigint:true}),before)) throw Error(failure);
    const supplied=Buffer.alloc(canonical.length+1);
    let offset=0;
    while(offset<supplied.length){
      const count=readSync(fd,supplied,offset,supplied.length-offset,offset);
      if(count===0) break;
      offset+=count;
    }
    if(offset!==canonical.length || !supplied.subarray(0,offset).equals(canonical) ||
       !same(fstatSync(fd,{bigint:true}),before) || !same(lstatSync(path,{bigint:true}),before))
      throw Error(failure);
  }catch{
    throw new Error(failure);
  }finally{
    if(fd!==undefined) closeSync(fd);
  }
}

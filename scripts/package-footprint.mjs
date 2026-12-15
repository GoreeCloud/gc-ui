/** Development distribution budget. Changes require explicit package review. */
export const packageFootprintBudget=Object.freeze({
  archiveBytes:3_100_000,
  unpackedBytes:13_600_000,
  foundationBytes:320_000,
  keylineBytes:13_250_000
});

export function auditPackageFootprint(files,archiveBytes,budget=packageFootprintBudget){
  if(!Array.isArray(files)||!files.length||!Number.isSafeInteger(archiveBytes)||archiveBytes<=0)
    throw new Error("Invalid package footprint evidence");
  const seen=new Set();
  let foundationBytes=0,keylineBytes=0;
  for(const file of files){
    if(typeof file?.path!=="string"||!file.path||seen.has(file.path)||
      !Number.isSafeInteger(file.size)||file.size<=0)
      throw new Error("Invalid package footprint inventory");
    seen.add(file.path);
    if(/^assets\/keyline-/.test(file.path))keylineBytes+=file.size;
    else foundationBytes+=file.size;
  }
  const result={archiveBytes,unpackedBytes:foundationBytes+keylineBytes,foundationBytes,keylineBytes};
  for(const [key,value] of Object.entries(result)){
    if(!Number.isSafeInteger(value)||!Number.isSafeInteger(budget[key])||budget[key]<=0)
      throw new Error("Invalid package footprint budget: "+key);
    if(value>budget[key])throw new Error("Package footprint exceeds "+key+" budget: "+value+" > "+budget[key]);
  }
  return Object.freeze(result);
}

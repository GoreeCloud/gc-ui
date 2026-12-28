/** Size limits for each archive. Raising one needs a deliberate review.
 * December 27, 2026: unpackedBytes went from 340,000 to 360,000 for the second set of phone sidebars, which the founder approved.
 * It is 21 KB in sidebar.css and sidebar.js, and only an app that uses a sidebar loads them. The archive limit did not change. */
export const packageFootprintBudget=Object.freeze({archiveBytes:90_000,unpackedBytes:360_000});
export const keylineFootprintBudget=Object.freeze({archiveBytes:3_000_000,unpackedBytes:13_250_000});

export function auditPackageFootprint(files,archiveBytes,budget=packageFootprintBudget){
  if(!Array.isArray(files)||!files.length||!Number.isSafeInteger(archiveBytes)||archiveBytes<=0)
    throw new Error("Invalid package footprint evidence");
  const seen=new Set();
  let unpackedBytes=0;
  for(const file of files){
    if(typeof file?.path!=="string"||!file.path||seen.has(file.path)||
      !Number.isSafeInteger(file.size)||file.size<=0)
      throw new Error("Invalid package footprint inventory");
    seen.add(file.path);
    unpackedBytes+=file.size;
  }
  const result={archiveBytes,unpackedBytes};
  for(const [key,value] of Object.entries(result)){
    if(!Number.isSafeInteger(value)||!Number.isSafeInteger(budget[key])||budget[key]<=0)
      throw new Error("Invalid package footprint budget: "+key);
    if(value>budget[key])throw new Error("Package footprint exceeds "+key+" budget: "+value+" > "+budget[key]);
  }
  return Object.freeze(result);
}

// Deferred lab policy. No DOM, storage, network or package exports.
const integer=value=>Number.isSafeInteger(value)&&value>=0;
export const clampPane=(value,min,max)=>Math.max(min,Math.min(max,Math.round(value)));

/** Create a deterministic inline-size allocator for a three/two/one-pane shell. */
export function createWorkspaceLayoutPolicy({limits,readerMin,divider}){
  const validRange=range=>Array.isArray(range)&&range.length===3&&range.every(integer)&&range[0]>0&&range[0]<=range[1]&&range[1]<=range[2];
  if(!validRange(limits?.nav)||!validRange(limits?.list)||!integer(readerMin)||readerMin===0||!integer(divider)||divider===0)throw new TypeError("Invalid workspace geometry policy");
  const nav=Object.freeze([...limits.nav]),list=Object.freeze([...limits.list]);
  const minimum=Object.freeze({three:nav[0]+list[0]+readerMin+divider*2,split:list[0]+readerMin+divider});
  function resolve({inlineSize,requestedMode,preferred}){
    if(!Number.isFinite(inlineSize)||inlineSize<0||inlineSize>Number.MAX_SAFE_INTEGER||!["three","split","compact","reader"].includes(requestedMode)||!Number.isFinite(preferred?.nav)||!Number.isFinite(preferred?.list))throw new TypeError("Invalid workspace geometry input");
    const size=Math.floor(inlineSize);
    let mode=requestedMode;
    if(mode==="three"&&size<minimum.three)mode="split";
    if(mode==="split"&&size<minimum.split)mode="compact";
    const showNav=mode==="three",showSplit=showNav||mode==="split";
    const reserved=showNav?divider*2:showSplit?divider:0;
    const available=size-readerMin-reserved;
    const navMax=showNav?Math.min(nav[2],available-list[0]):nav[2];
    const navWidth=clampPane(preferred.nav,nav[0],navMax);
    const listMax=showSplit?Math.min(list[2],available-(showNav?navWidth:0)):list[2];
    const listWidth=clampPane(preferred.list,list[0],listMax);
    const reader=size-reserved-(showNav?navWidth:0)-(showSplit?listWidth:0);
    return {mode,showNav,showSplit,values:{nav:navWidth,list:listWidth},max:{nav:navMax,list:listMax},reader,reserved};
  }
  return Object.freeze({minimum,resolve});
}

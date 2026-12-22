// Advisory structural review only. No content, attributes containing user data,
// network, storage, mutation, or automatic VQ-11 approval.
export function inspectComposition(root, {maxElements=5000}={}) {
  if(!root || root.nodeType!==1 || !root.isConnected || !Number.isInteger(maxElements) || maxElements<1 || maxElements>20000) throw new TypeError("Provide an element root and bounded maxElements");
  const doc=root.ownerDocument, win=doc.defaultView;
  const walker=doc.createTreeWalker(root,1);
  const findings={explicitCards:0,nestedCards:0,repeatedBoundedGroups:0,boxedNavigation:0,declaredFunctionalSurfaces:0};
  const cardAncestors=new WeakSet(), transparent=new WeakSet(), surfaces=new Map();
  let inspected=0, truncated=false;
  const isCard=el=>el.classList.contains("gc-card") || el.classList.contains("card");
  for(let el=walker.currentNode;el;el=walker.nextNode()){
    if(inspected>=maxElements){truncated=true;break;}
    inspected++;
    const style=win.getComputedStyle(el);
    if(transparent.has(el.parentElement)||Number(style.opacity)===0){transparent.add(el);continue;}
    if(!el.getClientRects().length)continue;
    if(style.visibility==="hidden"||style.visibility==="collapse")continue;
    const explicit=isCard(el);
    const declared=el.hasAttribute("data-gc-functional-surface");
    if(declared)findings.declaredFunctionalSurfaces++;
    // Declaration is only a review hint; it never suppresses a finding.
    if(explicit){
      findings.explicitCards++;
      for(let p=el.parentElement;p&&root.contains(p);p=p.parentElement){
        if(cardAncestors.has(p)){findings.nestedCards++;break;}
      }
      cardAncestors.add(el);
    }
    const rounded=[style.borderTopLeftRadius,style.borderTopRightRadius,style.borderBottomLeftRadius,style.borderBottomRightRadius].some(radius=>parseFloat(radius)>=6);
    const bordered=["Top","Right","Bottom","Left"].some(side=>parseFloat(style["border"+side+"Width"])>0 && !["none","hidden"].includes(style["border"+side+"Style"]));
    const elevated=style.boxShadow!=="none";
    const groupLike=!el.matches("button,input,select,textarea,option,a,img,svg,video,canvas,dialog,[role=dialog],[role=button]") && el.children.length>0;
    if(groupLike && rounded && (bordered||elevated)){
      if(el.matches("nav,[role=navigation]"))findings.boxedNavigation++;
      const parent=el.parentElement;
      if(parent&&root.contains(parent))surfaces.set(parent,(surfaces.get(parent)||0)+1);
    }
  }
  for(const count of surfaces.values())if(count>=3)findings.repeatedBoundedGroups++;
  return {schemaVersion:1,criterion:"VQ-11",advisory:true,acceptance:"not-assessed",inspected,truncated,findings,
    reviewRequired:truncated||findings.explicitCards>0||findings.nestedCards>0||findings.repeatedBoundedGroups>0||findings.boxedNavigation>0||findings.declaredFunctionalSurfaces>0};
}

import assert from "node:assert/strict";

// Serializable browser-side probe: shared by CDP and Playwright engines.
export function opticalState() {
  const root=document.documentElement;
  return {theme:root.dataset.gcTheme, resource:root.dataset.gcResourceMode,
    transparency:root.dataset.gcTransparency,
    status:document.querySelector("#status").textContent,
    width:root.clientWidth,scroll:root.scrollWidth,
    supported:CSS.supports("backdrop-filter","blur(1px)")||CSS.supports("-webkit-backdrop-filter","blur(1px)"),
    enhancement:matchMedia("(prefers-contrast: no-preference) and (forced-colors: none)").matches,
    forced:matchMedia("(forced-colors: active)").matches,
    cards:[...document.querySelectorAll(".gc-glass-preview-grid > section")].map(el=>{
      const css=getComputedStyle(el),rect=el.getBoundingClientRect();
      return {background:css.backgroundColor,color:css.color,
        blur:css.backdropFilter||css.webkitBackdropFilter||"none",
        shadow:css.boxShadow,left:rect.left,right:rect.right,width:rect.width};
    })};
}
export function verifyOpticalState(s,{solid=false,theme="light"}={}) {
  assert.equal(s.theme,theme);
  assert.equal(s.cards.length,4);
  assert.ok(s.scroll<=s.width+1,"Optical preview overflow");
  const opaque=card=>assert.match(card.background,/^rgb\(/,"Expected opaque material");
  const noBlur=card=>assert.equal(card.blur,"none");
  for(const card of s.cards){
    assert.ok(card.width>0&&card.left>=-1&&card.right<=s.width+1,"Clipped material");
  }
  opaque(s.cards[3]); noBlur(s.cards[3]);
  if(solid||!s.supported||s.forced){
    for(const card of s.cards.slice(0,3)){opaque(card);noBlur(card);}
  }else{
    for(const card of s.cards.slice(0,3))assert.match(card.blur,/blur\([1-9]/);
    if(s.enhancement){
      const pixels=card=>Number(card.blur.match(/blur\(([\d.]+)px\)/)?.[1]);
      assert.ok(pixels(s.cards[0])<pixels(s.cards[1]),"Soft must diffuse less than frosted");
      assert.notEqual(s.cards[1].shadow,s.cards[2].shadow,"Luminous rim must differ");
    }
  }
}

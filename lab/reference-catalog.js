// Progressive enhancement: links remain available even without JavaScript.
const $=id=>document.getElementById(id),query=$("rc-query"),category=$("rc-category");
const groups=Array.from(document.querySelectorAll("[data-group]"));
function filter(){
 const tokens=query.value.trim().toLowerCase().split(/\s+/).filter(Boolean);let count=0;
 for(const group of groups){
  let visible=0;const match=category.value==="all"||category.value===group.dataset.group;
  for(const row of group.querySelectorAll("[data-reference]")){
   const text=row.textContent.toLowerCase();row.hidden=!match||!tokens.every(t=>text.includes(t));
   if(!row.hidden)visible++;
  }
  group.hidden=visible===0;count+=visible;
 }
 $("rc-count").textContent=count+" reference"+(count===1?"":"s");$("rc-empty").hidden=count!==0;
}
query.addEventListener("input",filter);category.addEventListener("change",filter);
$("rc-clear").addEventListener("click",()=>{query.value="";category.value="all";filter();query.focus();});
$("rc-theme").addEventListener("change",()=>{const value=$("rc-theme").value;if(["light","dark","auto"].includes(value))document.documentElement.dataset.gcTheme=value;});
$("rc-controls").hidden=false;$("rc-appearance").hidden=false;filter();

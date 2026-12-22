// Fictional articles; no browsing, scraping, persistence or network.
const $=id=>document.getElementById(id);
const stories=Object.freeze([
 {id:"garden",title:"A garden for slow mornings",topic:"Nature",minutes:3,mark:"G",summary:"A small ritual for observing the seasons.",body:["A garden does not need to be large to become a daily ritual. A single container near the door can reveal the changing light and the first new leaves.","Choose a moment each morning to observe rather than rearrange. Notice the soil, the shape of a leaf, and the weather. Write down one small detail.","Over time these quiet observations become a record of the seasons, made from ordinary moments."]},
 {id:"paper",title:"The art of a useful notebook",topic:"Making",minutes:4,mark:"N",summary:"Simple pages for everyday projects.",body:["Begin with the next useful action rather than a perfect system. A notebook can be a place for decisions, sketches and questions.","Leave room for revisions. A generous margin makes it easier to add an idea without rewriting the whole page.","Review the pages at the end of a project and keep the parts that helped."]},
 {id:"walk",title:"Looking closely on a familiar walk",topic:"Nature",minutes:2,mark:"W",summary:"Rediscover the route you already know.",body:["A familiar route becomes unfamiliar when you look at it slowly. Watch how shadows move and notice the plants growing between stones.","Choose one detail to remember, then tell someone about it later. The exercise is small, but it can change the way you see the route."]},
 {id:"study",title:"Make space for learning",topic:"Learning",minutes:5,mark:"L",summary:"A practical rhythm for curious minds.",body:["Start with a question you genuinely want to answer. Spend a short period reading, then explain the idea in your own words.","Leave time to test what you think you know. Return to the question tomorrow and see which details still make sense.","A sustainable learning routine is built around attention, not the number of pages completed."]}
]);
const saved=new Set(["paper"]);
const preferences={discover:{query:"",topic:"all"},saved:{query:"",topic:"all"}};
let mode="discover",active=null,returnId=null;
const visible=()=>stories.filter(s=>(mode==="discover"||saved.has(s.id))&&(preferences[mode].topic==="all"||s.topic===preferences[mode].topic)&&(s.title+" "+s.topic).toLowerCase().includes(preferences[mode].query.trim().toLowerCase()));
function render(){
 const list=visible(),feature=mode==="discover"&&!preferences[mode].query.trim()&&preferences[mode].topic==="all";
 $("el-feature").hidden=!feature;
 $("el-list-title").textContent=mode==="saved"?"Saved articles":feature?"More to explore":"Matching articles";
 $("el-count").textContent=list.length+" article"+(list.length===1?"":"s")+(mode==="saved"?" saved":" available")+(preferences[mode].topic!=="all"?" · "+preferences[mode].topic:"")+(preferences[mode].query.trim()?" · Search active":"");
 const rows=feature?list.filter(s=>s.id!=="garden"):list;
 $("el-empty").hidden=rows.length!==0||feature;
 $("el-items").replaceChildren(...rows.map(s=>{
  const li=document.createElement("li"),button=document.createElement("button"),art=document.createElement("span"),copy=document.createElement("span"),title=document.createElement("strong"),meta=document.createElement("span"),summary=document.createElement("span");
  button.type="button";button.className="gc-button gc-button--quiet gc-compose-row-action";button.dataset.article=s.id;
  art.className="el-thumb";art.dataset.topic=s.topic;art.setAttribute("aria-hidden","true");art.textContent=s.mark;
  copy.className="el-copy";title.textContent=s.title;summary.className="gc-support";summary.textContent=s.summary;meta.className="gc-support";meta.textContent=s.topic+" · "+s.minutes+" min"+(saved.has(s.id)?" · Saved":"");
  copy.append(title,summary,meta);button.append(art,copy);li.append(button);return li;
 }));
}
function chooseMode(next){mode=next;$("el-discover").setAttribute("aria-pressed",String(mode==="discover"));$("el-saved").setAttribute("aria-pressed",String(mode==="saved"));$("el-query").value=preferences[mode].query;$("el-topic").value=preferences[mode].topic;render();}
function update(){preferences[mode].query=$("el-query").value;preferences[mode].topic=$("el-topic").value;render();}
function renderSave(){const yes=saved.has(active.id);$("el-save").setAttribute("aria-pressed",String(yes));$("el-save").textContent=yes?"Remove from saved":"Save for later";}
function open(id){
 if(active||!visible().some(s=>s.id===id))return;
 active=stories.find(s=>s.id===id);returnId=id;
 $("el-reader-title").textContent=active.title;$("el-reader-meta").textContent=active.topic+" · "+active.minutes+" min read";
 $("el-body").replaceChildren(...active.body.map(text=>{const p=document.createElement("p");p.textContent=text;return p;}));
 renderSave();$("el-browse").hidden=true;$("el-reader").hidden=false;$("el-reader-title").focus();
}
function back(){if(!active)return;active=null;$("el-reader").hidden=true;$("el-browse").hidden=false;render();const target=Array.from($("el-browse").querySelectorAll("[data-article]")).find(b=>b.dataset.article===returnId&&!b.closest("[hidden]"));(target||$("el-title")).focus();returnId=null;}
$("el-discover").addEventListener("click",()=>chooseMode("discover"));
$("el-saved").addEventListener("click",()=>chooseMode("saved"));
$("el-query").addEventListener("input",update);$("el-topic").addEventListener("change",update);
$("el-browse").addEventListener("click",e=>{const b=e.target.closest("button[data-article]");if(b&&!b.closest("[hidden]"))open(b.dataset.article);});
$("el-back").addEventListener("click",back);
$("el-save").addEventListener("click",()=>{if(!active)return;if(saved.has(active.id))saved.delete(active.id);else saved.add(active.id);renderSave();$("el-status").textContent=saved.has(active.id)?"Article saved for this session.":"Article removed from saved.";});
$("el-size").addEventListener("change",()=>{$("el-body").dataset.size=$("el-size").value==="large"?"large":"standard";});
$("el-theme").addEventListener("change",()=>{const value=$("el-theme").value;if(["light","dark","auto"].includes(value))document.documentElement.dataset.gcTheme=value;});
chooseMode("discover");

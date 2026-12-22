import assert from "node:assert/strict";
export async function verifyIndependentServerLab({browser,base,directory,join}) {
  for(const c of [{width:1440,height:900,dark:false,forcedColors:false},{width:320,height:760,dark:true,forcedColors:true}]) {
    await browser.setViewport(c.width,c.height,{dark:c.dark,forcedColors:c.forcedColors,reducedMotion:true});
    await browser.navigate(base+"/lab/independent-server.html");
    assert.equal(await browser.evaluate(`(async()=>{for(let i=0;i<60;i++){if(!document.getElementById("server-setup").hidden)return true;await new Promise(r=>setTimeout(r,50));}return false;})()`),true);
    const result=JSON.parse(await browser.evaluate(`JSON.stringify((()=>{
      const $=id=>document.getElementById(id), input=$("server-origin"), consent=$("server-consent");
      const start=consent.disabled&&!consent.checked&&input.value==="";
      input.value="https://synthetic:synthetic@a.example";$("save-server").click();
      const invalid=input.getAttribute("aria-invalid")==="true"&&document.activeElement===input&&input.value===""&&consent.disabled;
      input.value="https://a.example";$("save-server").click();
      const saved=!consent.disabled&&!consent.checked&&$("saved-origin").textContent==="https://a.example";
      consent.click();const enabled=consent.checked;
      input.value="https://b.example:8443";$("save-server").click();
      const switched=!consent.checked&&$("saved-origin").textContent==="https://b.example:8443";
      consent.click();$("clear-server").click();
      const cleared=consent.disabled&&!consent.checked&&input.value===""&&document.activeElement===input;
      return {start,invalid,saved,enabled,switched,cleared,fit:document.documentElement.scrollWidth<=document.documentElement.clientWidth+1};
    })())`));
    assert.deepEqual(await browser.evaluate('[...document.querySelectorAll("h1,h2,h3")].map(h=>h.tagName)'),["H1","H2"]);
    await browser.screenshot(join(directory,"gc-ui-independent-server-"+c.width+".png"));
    assert.deepEqual(result,{start:true,invalid:true,saved:true,enabled:true,switched:true,cleared:true,fit:true});
  }
}

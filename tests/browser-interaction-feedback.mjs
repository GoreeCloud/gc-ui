// Optional local browser qualification; provide an installed Playwright module via GC_PLAYWRIGHT_MODULE.
const { chromium } = await import(process.env.GC_PLAYWRIGHT_MODULE || 'playwright');
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
const root=process.cwd();
const server=createServer(async(req,res)=>{try{const path=resolve(root,'.'+new URL(req.url,'http://localhost').pathname); if(!path.startsWith(root+'/')) {res.writeHead(403);res.end();return;} const data=await readFile(path);res.writeHead(200,{'Content-Type':{'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'}[extname(path)]||'application/octet-stream'});res.end(data);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try {
browser=await chromium.launch({headless:true});
for(const [name,width,height,colorScheme,forcedColors,reducedMotion] of [['desktop',1440,1000,'light','none','no-preference'],['phone',390,844,'dark','none','reduce'],['forced',320,800,'light','active','reduce']]){
 const page=await browser.newPage({viewport:{width,height},colorScheme,forcedColors,reducedMotion});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port+'/lab/interaction-feedback.html');
 await page.locator('#semantic-examples .gc-indicator').first().waitFor();
 assert.equal(await page.locator('.sample-scroll').count(),3);
 const sizes=await page.locator('.sample-scroll').evaluateAll(els=>els.map(el=>el.scrollHeight>el.clientHeight));
 assert.ok(sizes.every(Boolean));
 const first=page.locator('.sample-scroll').first();await first.focus();await page.keyboard.press('End');await page.waitForTimeout(250);assert.ok(await first.evaluate(el=>el.scrollTop>0));
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.locator('#reviews input').first().check();
 assert.equal(await page.locator('#compact-progress').evaluate(el=>el.value),1);
 await page.locator('#dialog-trigger').click();assert.ok(await page.locator('#confirm-dialog').evaluate(el=>el.open));
 await page.getByRole('button',{name:'Clear selections'}).click();
 await page.waitForFunction(()=>document.querySelector("#review-progress").value===0);
 assert.equal(await page.locator('#review-progress').evaluate(el=>el.value),0);
 assert.equal(await page.evaluate(()=>document.activeElement.id),'dialog-trigger');
 await page.getByRole('button',{name:'Show details'}).click();
 assert.ok(await page.locator('#details-popup').evaluate(el=>el.matches(':popover-open')));
 await page.keyboard.press('Escape');assert.ok(!(await page.locator('#details-popup').evaluate(el=>el.matches(':popover-open'))));
 await page.locator('#toast-trigger').click();assert.equal(await page.locator('.gc-toast').count(),1);
 await page.getByRole('button',{name:'Dismiss notification'}).click();assert.equal(await page.locator('.gc-toast').count(),0);
 if(reducedMotion==='reduce') assert.equal(await page.locator('.gc-feedback-busy__mark').evaluate(el=>getComputedStyle(el).animationName),'none');
 assert.deepEqual(errors,[]);
 await page.evaluate(()=>scrollTo(0,0));if(process.env.GC_FEEDBACK_SCREENSHOT_DIR) await page.screenshot({path:resolve(process.env.GC_FEEDBACK_SCREENSHOT_DIR,'interaction-feedback-'+name+'.png'),fullPage:true});
 console.log('PASS '+name);await page.close();
}
}finally{await browser?.close();await new Promise(r=>server.close(r));}

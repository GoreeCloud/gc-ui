import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("media reference uses existing local assets and native, named controls",()=>{
 const html=read("lab/media.html"), script=read("lab/media.js");
 const assets=[...html.matchAll(/<img src="(\.\.\/assets\/identity\/[^"]+)" alt=""/g)];
 assert.equal(assets.length,5);
 for(const [,asset] of assets)assert.ok(existsSync(new URL(asset,new URL("../lab/media.html",import.meta.url))));
 assert.doesNotMatch(html,/class="gc-card|https?:\/\//);
 assert.match(html,/<dialog [^>]*aria-labelledby="media-title"/);
 assert.match(html,/id="media-close" autofocus/);
 assert.match(script,/openDialog\(dialog,item\)/);
 assert.match(script,/closeDialog\(dialog\)/);
 assert.match(script,/value<0 \|\| value>=gallery.length/);
});
test("media uses contain fit and suppresses animation in preference modes",()=>{
 const css=read("src/components.css"),script=read("lab/media.js");
 assert.match(css,/\.gc-content-first \.gc-media-viewer__image \{[^}]*object-fit:contain/);
 assert.match(css,/\.gc-content-first :is\(\.gc-media-item img,\.gc-media-viewer__image,\.gc-media-viewer\) \{\s*animation:none!important; transition:none!important/);
 assert.match(script,/preferences.some\(p=>p.matches\)/);
 assert.match(script,/getComputedStyle\(dialog\).direction==="rtl"/);
 assert.match(script,/dialog.addEventListener\("close",cancelMotion\)/);
});

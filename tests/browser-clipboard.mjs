import assert from "node:assert/strict";

/** Real browser DOM and native popover; synthetic data, no system clipboard access. */
export async function verifyClipboardBrowser({browser,base}) {
  for (const scenario of [
    {width: 1440, dark: false, forcedColors: false},
    {width: 390, dark: true, forcedColors: false},
    {width: 320, dark: false, forcedColors: true}
  ]) {
    await browser.setViewport(scenario.width, 844, scenario);
    await browser.navigate(base + "/tests/clipboard-browser.html");
    const result = await browser.evaluate("(async()=>{" +
      "const {createPrivateClipboard,createTextClipboardActions,createReadOnlyClipboardActions,initClipboardContextMenu,bindTextClipboardShortcuts}=await import('/src/clipboard.js');" +
      "const {applyTheme}=await import('/src/theme.js');" +
      "applyTheme(document.documentElement,{mode:" + JSON.stringify(scenario.dark ? "dark" : "light") + ",accent:'iris'});" +
      "const t=document.querySelector('#editor'), trigger=document.querySelector('#actions'), menu=document.querySelector('#text-menu');" +
      "const store=createPrivateClipboard(), other=createPrivateClipboard();" +
      "const action=createTextClipboardActions(t,{clipboard:store,authorize:()=>true});" +
      "const context=initClipboardContextMenu(trigger,menu,{surface:t,controller:action,openOnSelection:true});" +
      "const shortcuts=bindTextClipboardShortcuts(t,{controller:action});" +
      "const item=id=>menu.querySelector('[data-gc-clipboard-action='+id+']');" +
      "const settle=()=>new Promise(resolve=>setTimeout(resolve,50));" +
      "const show=()=>{t.focus();t.setSelectionRange(0,5);context.openAt(innerWidth-4,innerHeight-4);};" +
      "const opened=()=>menu.matches(':popover-open');" +
      "const storage=JSON.stringify([localStorage.length,sessionStorage.length,document.cookie]);" +
      "show();const r=menu.getBoundingClientRect();const bounded=r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;" +
      "const focused=document.activeElement===item('copy');" +
      "item('copy').click();await settle();const copied=!opened()&&store.readText()==='alpha'&&t.value==='alpha beta'&&other.read()===null;" +
      "show();item('cut').click();await settle();const cut=!opened()&&t.value===' beta';" +
      "t.focus();t.setSelectionRange(0,0);context.open();const hidden=getComputedStyle(item('cut')).display==='none';" +
      "item('paste').click();await settle();const pasted=!opened()&&t.value==='alpha beta';" +
      "t.focus();t.setSelectionRange(0,5);t.dispatchEvent(new KeyboardEvent('keydown',{key:'c',ctrlKey:true,bubbles:true,cancelable:true}));await settle();" +
      "const shortcut=store.readText()==='alpha';" +
      "store.writeText('<img src=x onerror=alert(1)>');t.focus();t.setSelectionRange(0,t.value.length);context.open();item('paste').click();await settle();" +
      "const literal=t.value==='<img src=x onerror=alert(1)>'&&!document.querySelector('img');" +
      "t.readOnly=true;t.focus();t.setSelectionRange(0,5);context.open();const readonly=getComputedStyle(item('cut')).display==='none'&&getComputedStyle(item('paste')).display==='none';" +
      "const noStorage=storage===JSON.stringify([localStorage.length,sessionStorage.length,document.cookie]);" +
      "context.dispose();shortcuts();action.dispose();other.dispose();" +
      "const code=document.querySelector('#code'),cm=document.querySelector('#code-menu'),selection=document.getSelection(),text=code.querySelector('code').firstChild;" +
      "const ro=createReadOnlyClipboardActions(code,{clipboard:store,authorize:()=>true,readAll:()=>code.textContent});" +
      "const menu2=initClipboardContextMenu(document.querySelector('#code-actions'),cm,{surface:code,controller:ro,openOnSelection:true});" +
      "const range=document.createRange();range.setStart(text,0);range.setEnd(text,5);selection.removeAllRanges();selection.addRange(range);" +
      "menu2.openAt(20,20);const codeHidden=getComputedStyle(cm.querySelector('[data-gc-clipboard-action=cut]')).display==='none';" +
      "cm.querySelector('[data-gc-clipboard-action=copy]').click();await settle();const codeCopy=store.readText()==='alpha';" +
      "range.setEnd(document.querySelector('#outside').firstChild,2);selection.removeAllRanges();selection.addRange(range);" +
      "const crossDenied=!ro.available().includes('copy');menu2.open();cm.querySelector('[data-gc-clipboard-action=copy-all]').click();await settle();" +
      "const codeAll=store.readText()==='alpha beta';menu2.dispose();ro.dispose();store.dispose();selection.removeAllRanges();" +
      "return {bounded,focused,copied,cut,hidden,pasted,shortcut,literal,readonly,noStorage,disposed:!opened(),codeHidden,codeCopy,crossDenied,codeAll};" +
      "})()");
    assert.deepEqual(result,{bounded:true,focused:true,copied:true,cut:true,hidden:true,pasted:true,
      shortcut:true,literal:true,readonly:true,noStorage:true,disposed:true,codeHidden:true,codeCopy:true,crossDenied:true,codeAll:true},
      "Clipboard browser contract: "+JSON.stringify(scenario));
  }
  console.log("Chromium clipboard: desktop, dark mobile and forced colors passed");
}

import React,{useState,useEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import '../../../src/tokens.css';
import './workspace.css';
import Foundry from './Foundry.jsx';
import snapshot from '../../../lab/identity-atlas-snapshot.json';
import mark from '../../../assets/identity/app-icon.svg';
import symbol from '../../../assets/identity/symbol.svg';

const labels={'source-pass':'Source subset passed','review-required':'Review required','not-found':'App icon not found'};
const roles={'app-icon':'App icon','logo-light':'Light logo','logo-dark':'Dark logo','symbol':'Symbol','monochrome':'Monochrome','favicon-svg':'SVG favicon'};
const glyphs={foundry:'M4 20 20 4 M4 20l2-7 5 5z M13 4h7v7',inventory:'M4 6h16M4 12h16M4 18h16 M7 4v4 M7 10v4 M7 16v4',compare:'M3 5h8v14H3z M15 5h6v14h-6z M11 12h4',tokens:'M12 3 21 8l-9 5-9-5z M3 12l9 5 9-5 M3 16l9 5 9-5'};
const pages=[['inventory','Identity inventory'],['compare','Optical comparison'],['tokens','Design tokens'],['foundry','Identity Foundry']];
function Glyph({name}){return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={glyphs[name]}/></svg>}
function App(){
 const [page,setPage]=useState('inventory'),[theme,setTheme]=useState('light');
 useEffect(()=>{document.documentElement.dataset.gcTheme=theme;},[theme]);
 const titleRef=useRef(null);
 function navigate(next){setPage(next);requestAnimationFrame(()=>titleRef.current?.focus());}
 return <><a className="skip" href="#main">Skip to workspace</a><div className="shell">
 <aside className="rail"><div className="brand"><img src={mark} width="40" height="40" alt=""/><div><strong>GoreeCloud UI</strong><span>DESIGN WORKSPACE</span></div></div>
 <nav aria-label="Workspace">{pages.map(([id,name])=><button key={id} aria-label={name} aria-current={page===id?'page':undefined} onClick={()=>navigate(id)}><Glyph name={id}/><span className="nav-long">{name}</span><span className="nav-short" aria-hidden="true">{id==="inventory"?"Identity":id==="compare"?"Compare":id==="tokens"?"Tokens":"Foundry"}</span></button>)}</nav><div className="rail-foot">Local development reference<br/>Independent installation</div></aside>
 <div className="workspace"><header className="top"><span>Workspace / {pages.find(p=>p[0]===page)[1]}</span><label>Appearance <select value={theme} onChange={e=>setTheme(e.target.value)}><option value="light">Light</option><option value="dark">Dark</option></select></label></header>
 <main id="main" tabIndex="-1"><div className="heading"><p className="kicker">GOREECLOUD UI / WEB PREVIEW</p><h1 ref={titleRef} tabIndex="-1">{pages.find(p=>p[0]===page)[1]}</h1><p>Private-by-design tools. Local artwork stays in this browser.</p></div>
 <section hidden={page!=='inventory'}><Inventory/></section><section hidden={page!=='compare'}><Comparison/></section><section hidden={page!=='tokens'}><Tokens/></section><section hidden={page!=='foundry'}><Foundry/></section></main></div></div></>;
}
function Inventory(){
 const [query,setQuery]=useState(''),[filter,setFilter]=useState('all'),[selected,setSelected]=useState('gc-ui');
 const rows=snapshot.products.filter(p=>p.id.includes(query.trim().toLowerCase())&&(filter==='all'||p.appIconStatus===filter));
 const product=rows.find(p=>p.id===selected)||rows[0];
 const counts=['source-pass','review-required','not-found'].map(s=>snapshot.products.filter(p=>p.appIconStatus===s).length);
 return <><div className="summary"><div><b>{snapshot.products.length}</b><small>Product directories</small></div>{counts.map((n,i)=><div key={i}><b>{n}</b><small>{labels[['source-pass','review-required','not-found'][i]]}</small></div>)}</div>
 <p className="muted">Pinned revision {snapshot.revision.slice(0,12)} · Source screening only; all visual acceptance remains outstanding.</p>
 <div className="split"><div><div className="filters"><label>Find a product<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Product ID"/></label><label>App icon status<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All products</option>{Object.entries(labels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label></div><div className="result-line"><p role="status" className="muted">{rows.length} of {snapshot.products.length} products</p>{product&&<a className="jump" href="#product-title" onClick={e=>{e.preventDefault();document.getElementById("product-title").focus();document.getElementById("product-title").scrollIntoView({block:"start"});}}>Inspect selected</a>}</div>
 <ul className="inventory">{rows.map(p=><li key={p.id}><button aria-pressed={product?.id===p.id} onClick={()=>setSelected(p.id)}><span><strong>{p.id}</strong><small>{p.assets.length} recognized SVGs</small></span><small>{labels[p.appIconStatus]}</small></button></li>)}</ul></div>
 <aside className="inspector" aria-label="Selected product"><p className="kicker">SOURCE INSPECTOR</p><h2 id="product-title" tabIndex="-1">{product?.id||'No matching product'}</h2>{product&&<><p className="muted">{labels[product.appIconStatus]} · Visual review outstanding</p>{product.assets.map(a=><div className="asset" key={a.path}><strong>{roles[a.role]} · {a.path.split('/').pop()}</strong><p>{labels[a.sourceStatus]} · {a.findingsCount} findings</p><details><summary>Source fingerprint</summary><code>{a.sha256}</code></details></div>)}</>}</aside></div></>;
}
async function inspectFile(file){
 if(!file||file.size<1||file.size>1024*1024)throw Error('Choose an SVG or PNG up to 1 MiB.');
 const bytes=await file.arrayBuffer(), view=new DataView(bytes);
 let type;
 if(/\.png$/i.test(file.name)){
  if(bytes.byteLength<24||view.getUint32(0)!==0x89504e47||view.getUint32(4)!==0x0d0a1a0a||view.getUint32(12)!==0x49484452||!view.getUint32(16)||!view.getUint32(20)||view.getUint32(16)>4096||view.getUint32(20)>4096)throw Error('Invalid PNG or dimensions exceed 4096 pixels.');
  type='image/png';
 }else if(/\.svg$/i.test(file.name)){
  const source=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  if(/<!\s*(?:DOCTYPE|ENTITY)|<\?(?!xml\s)/i.test(source))throw Error('Unsupported SVG declarations.');
  const root=new DOMParser().parseFromString(source,'image/svg+xml').documentElement;
  if(root.localName!=='svg'||root.namespaceURI!=='http://www.w3.org/2000/svg')throw Error('Invalid SVG document.');
  type='image/svg+xml';
 }else throw Error('Choose an SVG or PNG file.');
 const sha256=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
 const url=URL.createObjectURL(new Blob([bytes],{type}));
 try{const image=new Image();image.src=url;await image.decode();return {url,name:file.name,sha256,local:true};}catch(e){URL.revokeObjectURL(url);throw Error('Artwork could not be decoded.');}
}
const initial=[{name:'Approved GC UI symbol',url:symbol},{name:'Approved GC UI app icon',url:mark}];
function Comparison(){
 const [assets,setAssets]=useState(initial),[mode,setMode]=useState('original'),[background,setBackground]=useState('paper'),[mask,setMask]=useState('none'),[guides,setGuides]=useState(true),[status,setStatus]=useState('Choose trusted local artwork to compare.');
 const current=useRef(initial),generation=useRef([0,0]);
 useEffect(()=>()=>{for(const a of current.current)if(a.local)URL.revokeObjectURL(a.url);},[]);
 async function open(i,e){const file=e.target.files[0];e.target.value='';if(!file)return;const ticket=++generation.current[i];try{const next=await inspectFile(file);if(ticket!==generation.current[i]){URL.revokeObjectURL(next.url);return;}const old=current.current[i];if(old.local)URL.revokeObjectURL(old.url);current.current=current.current.map((a,j)=>j===i?next:a);setAssets(current.current);setStatus('Local artwork decoded and fingerprinted. Visual acceptance remains separate.');}catch(e){if(ticket===generation.current[i])setStatus(e.message);}}
 function reset(){generation.current=generation.current.map(n=>n+1);for(const a of current.current)if(a.local)URL.revokeObjectURL(a.url);current.current=initial;setAssets(initial);setMode('original');setBackground('paper');setMask('none');setGuides(true);setStatus('Reference artwork restored.');}
 return <><div className="comparison-controls"><label>Background<select value={background} onChange={e=>setBackground(e.target.value)}><option value="paper">Light</option><option value="ink">Dark</option><option value="checker">Transparency</option></select></label><label>Rendering<select value={mode} onChange={e=>setMode(e.target.value)}><option value="original">Original</option><option value="gray">Grayscale</option><option value="silhouette">Alpha silhouette</option></select></label><label>Mask<select value={mask} onChange={e=>setMask(e.target.value)}><option value="none">None</option><option value="circle">Circle</option><option value="rounded">Rounded square</option></select></label><label className="toggle"><input type="checkbox" checked={guides} onChange={e=>setGuides(e.target.checked)}/> Optical guides</label><button className="action" onClick={reset}>Reset</button></div>
 <div className="compare" data-mode={mode} data-background={background} data-mask={mask}>{assets.map((a,i)=><section className="slot" key={i}><div className="slot-top"><h2>{i?'B / Comparison':'A / Reference'}</h2><label className="file">Open local file<input aria-label={i?'Open comparison file':'Open reference file'} type="file" accept=".svg,.png" onChange={e=>open(i,e)}/></label></div><p className="muted">{a.name}</p><div className="stage"><div className="art"><img src={a.url} alt={a.name}/>{guides&&<div className="guide" aria-hidden="true"/>}</div></div><div className="size-strip">{[16,24,32,48,64].map(n=><div key={n}><img src={a.url} width={n} height={n} alt=""/><small>{n}px</small></div>)}</div>{a.sha256&&<code className="hash">{a.sha256}</code>}</section>)}</div><p role="status" className="muted">{status}</p><p className="muted">Image-only preview, not an SVG sanitizer or native mask validation. No upload, publication or automatic approval.</p></>;
}
const tokens=['--gc-brand','--gc-on-brand','--gc-canvas','--gc-surface','--gc-surface-tonal','--gc-text','--gc-text-soft','--gc-outline-soft'];
function Tokens(){
 const [status,setStatus]=useState('');
 return <><p className="muted">Canonical semantic roles adapt with the selected appearance. Copy the CSS token name for use in a design.</p><ul className="token-list">{tokens.map((t,i)=><li key={t}><span className={'swatch swatch-'+i} aria-hidden="true"/><code>{t}</code><button className="action" onClick={async()=>{try{await navigator.clipboard.writeText(t);setStatus('Copied '+t);}catch{setStatus('Clipboard unavailable; select the token text instead.');}}}>Copy name</button></li>)}</ul><p role="status">{status}</p></>;
}
createRoot(document.getElementById('root')).render(<App/>);

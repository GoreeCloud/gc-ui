import {createServer} from 'node:http';
import {readFile,readdir} from 'node:fs/promises';
import {join,extname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=fileURLToPath(new URL('./dist/',import.meta.url));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png'};
const csp="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob:; connect-src 'none'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'";
export async function createAppServer({allowedHost='127.0.0.1'}={}){
 if(!/^(?:[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?|\[::1\])$/i.test(allowedHost))throw Error('Invalid explicit allowed host');
 const files=new Map([['/',{data:await readFile(join(root,'index.html')),type:mime['.html']}],['/healthz',{data:Buffer.from('{"status":"ok"}\n'),type:'application/json; charset=utf-8'}]]);
 for(const entry of await readdir(join(root,'assets'),{withFileTypes:true})){
  if(!entry.isFile()||!/^[a-zA-Z0-9._-]+$/.test(entry.name)||!mime[extname(entry.name)])throw Error('Unexpected build asset');
  files.set('/assets/'+entry.name,{data:await readFile(join(root,'assets',entry.name)),type:mime[extname(entry.name)]});
 }
 return createServer((req,res)=>{
  const headers={'Content-Security-Policy':csp,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(), microphone=(), geolocation=()','X-Frame-Options':'DENY','Cache-Control':'no-store'};
  const reply=(status,data,type='text/plain; charset=utf-8',extra={})=>{res.writeHead(status,{...headers,...extra,'Content-Type':type,'Content-Length':Buffer.byteLength(data)});res.end(req.method==='HEAD'?undefined:data);};
  const host=req.headers.host||'';
  if(host!==allowedHost&&!host.startsWith(allowedHost+':'))return reply(421,'Unexpected host');
  if(host!==allowedHost&&!/^\d{1,5}$/.test(host.slice(allowedHost.length+1)))return reply(421,'Unexpected host');
  if(!['GET','HEAD'].includes(req.method))return reply(405,'Method not allowed',undefined,{Allow:'GET, HEAD'});
  const file=files.get(req.url);
  if(!file)return reply(404,'Not found');
  reply(200,file.data,file.type);
 });
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const port=Number(process.env.PORT??4173);
 if(!Number.isInteger(port)||port<1024||port>65535)throw Error('PORT must be 1024–65535');
 const server=await createAppServer({allowedHost:process.env.GC_UI_ALLOWED_HOST||'127.0.0.1'});
 server.listen(port,'127.0.0.1',()=>console.log('Local UI preview listening on loopback, port '+port));
}

import http from 'node:http';
import {createGzip} from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const port=Number(process.env.PORT || 4173);
if(!Number.isInteger(port)||port<1024||port>65535)throw new Error('Invalid local port');
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8','.xml':'application/xml; charset=utf-8','.png':'image/png'};
const headers=Object.fromEntries(fs.readFileSync(path.join(root,'_headers'),'utf8').split('\n').filter(line=>/^\s+\S[^:]+:/.test(line)).map(line=>{const i=line.indexOf(':');return [line.slice(0,i).trim(),line.slice(i+1).trim()];}));
const redirects=fs.readFileSync(path.join(root,'_redirects'),'utf8').split('\n').map(line=>line.trim().split(/\s+/)).filter(parts=>parts.length===3);
const server=http.createServer((req,res)=>{
 for(const [name,value] of Object.entries(headers))res.setHeader(name,value);
 res.setHeader('Cache-Control','no-store');
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'});return res.end();}
 let url,pathname;
 try{url=new URL(req.url,'http://127.0.0.1:'+port);pathname=decodeURIComponent(url.pathname);}catch{res.writeHead(400);return res.end('Invalid URL');}
 const alias=redirects.find(([from])=>from===pathname || from.endsWith('/') && from.slice(0,-1)===pathname);
 if(alias){res.writeHead(Number(alias[2]),{Location:alias[1]+url.search});return res.end();}
 if(pathname.includes('\\')||pathname.includes('\0')){res.writeHead(400);return res.end('Invalid path');}
 if(pathname.startsWith('/.') || ['/_headers','/_redirects'].includes(pathname)){res.writeHead(404);return res.end('Not found');}
 if(pathname.endsWith('.html') && !['/404.html','/index.html'].includes(pathname)){
  const target=pathname.slice(0,-5)+'/';
  if(fs.existsSync(path.join(root,target,'index.html'))){res.writeHead(308,{Location:target+url.search});return res.end();}
 }
 if(pathname==='/index.html'){res.writeHead(308,{Location:'/'+url.search});return res.end();}
 const target=path.resolve(root,'.'+pathname);
 const relative=path.relative(root,target);
 if(relative.startsWith('..') || path.isAbsolute(relative)){res.writeHead(404);return res.end('Not found');}
 let file=target,status=200;
 try{
  if(fs.statSync(file).isDirectory()){
   if(!pathname.endsWith('/')){res.writeHead(308,{Location:pathname+'/'+url.search});return res.end();}
   file=path.join(file,'index.html');
  }
  if(!fs.statSync(file).isFile())throw new Error('not a file');
 }catch{file=path.join(root,'404.html');status=404;}
 const extension=path.extname(file);
 const compress=['.html','.css','.js','.mjs','.svg','.xml','.json'].includes(extension) && /(?:^|,)\s*gzip(?:\s*;\s*q=(?!0(?:\.0*)?(?:\s*,|$))[0-9.]+)?(?:\s*,|$)/i.test(req.headers['accept-encoding'] || '');
 res.setHeader('Vary','Accept-Encoding');
 if(compress)res.setHeader('Content-Encoding','gzip');
 res.writeHead(status,{'Content-Type':types[extension] || 'application/octet-stream'});
 if(req.method==='HEAD')return res.end();
 const stream=fs.createReadStream(file).on('error',()=>res.destroy());
 if(compress)stream.pipe(createGzip().on('error',()=>res.destroy())).pipe(res);
 else stream.pipe(res);
});
server.listen(port,'127.0.0.1',()=>console.log('Discover Independents local candidate: http://127.0.0.1:'+port));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>process.exit()));

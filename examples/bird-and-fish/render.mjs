// node render.mjs <threeDir> stills 0.5,3,10   |  node render.mjs <threeDir> all [workers]  |  patch 15.8-30,36-40  (re-render seconds)
import http from 'http';import fs from 'fs';import path from 'path';import {createRequire} from 'module';import {fileURLToPath} from 'url';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=path.dirname(fileURLToPath(import.meta.url)),[,,three,mode,arg]=process.argv,FPS=30,B=path.resolve(root,process.env.BUILD||'build');
const dir=path.join(B,mode!='stills'?'frames':'stills');fs.mkdirSync(dir,{recursive:true});if(mode!='patch')for(const f of fs.readdirSync(dir))fs.unlinkSync(path.join(dir,f));
const srv=http.createServer((q,s)=>{const u=q.url.split('?')[0];if(q.method=='POST'){const b=[];q.on('data',d=>b.push(d)).on('end',()=>{fs.writeFileSync(path.join(dir,u.split('/').pop().padStart(5,'0')+'.jpg'),Buffer.concat(b));s.end()});return}
 const f=u=='/'?'web/index.html':u.slice(1),p=/three\.(module|core)\.js$/.test(f)?path.join(three,'build',path.basename(f)):f.startsWith('build/')?path.join(B,f.slice(6)):path.join(root,f);
 if(!fs.existsSync(p)){s.writeHead(404);return s.end()}s.setHeader('content-type',{'.js':'text/javascript','.html':'text/html','.json':'application/json'}[path.extname(p)]||'application/octet-stream');s.end(fs.readFileSync(p))}).listen(0);
const url=`http://127.0.0.1:${srv.address().port}/`;
const open=async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()=='error')console.log(m.text().slice(0,1500))});await p.goto(url);await p.waitForFunction('window.ready',null,{timeout:60000});return[b,p]};
const n0=mode=='stills'?2:mode=='patch'?3:+(arg||3),T=Date.now();let list,next=0;
await Promise.all([...Array(n0)].map(async(_,k)=>{const[b,p]=await open();if(!list){const i=await p.evaluate('window.info');fs.writeFileSync(path.join(B,'info.json'),JSON.stringify(i));list=mode=='patch'?arg.split(',').flatMap(r=>{const[a,b]=r.split('-').map(t=>Math.round(+t*FPS));return[...Array(b-a+1).keys()].map(i=>a+i)}):mode=='all'?[...Array(Math.round(i.D*FPS)).keys()]:arg.split(',').map(t=>Math.round(+t*FPS))}
 while(next<list.length){const i=list[next++];await p.evaluate(([i,f])=>window.grab(i,f),[i,FPS]);if(next%150==0)console.log(next,((Date.now()-T)/1000|0)+'s')}await b.close()}));
console.log('done',list.length,((Date.now()-T)/1000).toFixed(1)+'s');srv.close();

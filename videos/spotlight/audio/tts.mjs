// Kokoro narration. Run in a folder with: npm i kokoro-js kokoro-q8-shards; model_dur.onnx (joined shards, with the
// rounded per-token durations added as graph output `tok_dur`);
// kokoro_onnx's config.json at kx/kokoro_onnx/. Usage: node tts.mjs am_michael 1.18 <path to lines.json>
import fs from 'fs'; import {createRequire} from 'module'; const require=createRequire(import.meta.url);
const ort=require('onnxruntime-node'); const {phonemize}=await import('phonemizer');
const vocab=JSON.parse(fs.readFileSync('kx/kokoro_onnx/config.json')).vocab;
const lines=JSON.parse(fs.readFileSync(process.argv[4]));
const s=await ort.InferenceSession.create('model_dur.onnx');
const voice=process.argv[2],speed=+process.argv[3],only=process.argv[5]?.split(',');
const v=new Float32Array(new Uint8Array(fs.readFileSync(`node_modules/kokoro-js/voices/${voice}.bin`)).buffer);
fs.mkdirSync(`out/${voice}`,{recursive:true});
for(const [id,t] of lines){ if(only&&!only.includes(id))continue;
 let ph=[]; for(const part of t.split(/([,.?!]+)/)){ if(!part.trim())continue; if(/^[,.?!]/.test(part)){ph[ph.length-1]+=part[0];continue}
  ph.push((await phonemize(part.trim(),'en-us')).join(' ').trim())}
 let p=ph.join(' ').replace(/wɪððə/g,'wɪð ðə').replace(/ɔnðə/g,'ɔn ðə').replace(/təbi/g,'tə bi').replace(/ˈæ(ɾ|T)ɪt/g,'ˌæt ɪt').replace(/^jˈuːs ɪt|^jˈus ɪt/,'jˈuz ɪt').replace(/ʔn̩/g,'tᵊn').replace(/ˌaʊɾəv/g,'ˌaʊɾ əv').replace(/hædtə/g,'hæd tə').replace(/ɚɹ/g,'ɚ').replace(/kəkˈoːɹoʊ/g,'').replace(/ʲ/g,'j').replace(/r/g,'ɹ').replace(/x/g,'k').replace(/ɬ/g,'l').replace(/dʒ/g,'ʤ').replace(/tʃ/g,'ʧ').replace(/eɪ/g,'A').replace(/aɪ/g,'I').replace(/oʊ/g,'O').replace(/aʊ/g,'W').replace(/ɔɪ/g,'Y').replace(/ɜːɹ/g,'ɜɹ').replace(/ɐ/g,'ə').replace(/ɜː/g,'ɜɹ').replace(/ɚ/g,'əɹ').replace(/ɾ/g,'T').replace(/əl(?=[ ,.?]|$)/g,'ᵊl').replace(/ðˈætwˌʌn/g,'ðˈæt wˈʌn').replace(/ː/g,'').replace(/ðAəɹ/g,'ðɛɹ').replace(/fˈoɹ/g,'fˈɔɹ').replace(/joɹ/g,'jʊɹ');
 const ids=[...p].map(c=>vocab[c]).filter(x=>x!==undefined); const n=Math.min(ids.length,509);
 const r=await s.run({input_ids:new ort.Tensor('int64',BigInt64Array.from([0,...ids,0].map(BigInt)),[1,ids.length+2]),style:new ort.Tensor('float32',v.slice(n*256,n*256+256),[1,256]),speed:new ort.Tensor('float32',[speed],[1])});
 const w=(r.waveform||Object.values(r)[0]).data; fs.writeFileSync(`out/${voice}/${id}.f32`,Buffer.from(w.buffer,w.byteOffset,w.byteLength)); // word times from the model's own token durations
 const du=[...r.tok_dur.data],u=w.length/24000/du.reduce((a,b)=>a+b,0),tk=[...p].filter(c=>vocab[c]!==undefined);let t0=du[0]*u,ws=[],cur=null;tk.slice(0,n).forEach((c,i)=>{const d=du[i+1]*u;if(c===' ')cur=null;else if(!/[,.?!]/.test(c)){if(!cur)ws.push(cur=[t0,t0]);cur[1]=t0+d}t0+=d});fs.writeFileSync(`out/${voice}/${id}.json`,JSON.stringify(ws));
 console.log(id,ws.length,(w.length/24000).toFixed(2),p)}

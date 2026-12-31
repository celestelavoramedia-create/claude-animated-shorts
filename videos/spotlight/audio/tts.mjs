// Kokoro narration. Run in a folder with: npm i kokoro-js kokoro-q8-shards; model.onnx (joined shards);
// kokoro_onnx's config.json at kx/kokoro_onnx/. Usage: node tts.mjs am_michael 1.18 <path to lines.json>
import fs from 'fs'; import {createRequire} from 'module'; const require=createRequire(import.meta.url);
const ort=require('onnxruntime-node'); const {phonemize}=await import('phonemizer');
const vocab=JSON.parse(fs.readFileSync('kx/kokoro_onnx/config.json')).vocab;
const lines=JSON.parse(fs.readFileSync(process.argv[4]));
const s=await ort.InferenceSession.create('model.onnx');
const voice=process.argv[2],speed=+process.argv[3],only=process.argv[5]?.split(',');
const v=new Float32Array(new Uint8Array(fs.readFileSync(`node_modules/kokoro-js/voices/${voice}.bin`)).buffer);
fs.mkdirSync(`out/${voice}`,{recursive:true});
for(const [id,t] of lines){ if(only&&!only.includes(id))continue;
 let ph=[]; for(const part of t.split(/([,.?!]+)/)){ if(!part.trim())continue; if(/^[,.?!]/.test(part)){ph[ph.length-1]+=part[0];continue}
  ph.push((await phonemize(part.trim(),'en-us')).join(' ').trim())}
 let p=ph.join(' ').replace(/kəkˈoːɹoʊ/g,'').replace(/ʲ/g,'j').replace(/r/g,'ɹ').replace(/x/g,'k').replace(/ɬ/g,'l').replace(/dʒ/g,'ʤ').replace(/tʃ/g,'ʧ').replace(/eɪ/g,'A').replace(/aɪ/g,'I').replace(/oʊ/g,'O').replace(/aʊ/g,'W').replace(/ɔɪ/g,'Y').replace(/ɜːɹ/g,'ɜɹ').replace(/ɐ/g,'ə').replace(/ː/g,'');
 const ids=[...p].map(c=>vocab[c]).filter(x=>x!==undefined); const n=Math.min(ids.length,509);
 const r=await s.run({input_ids:new ort.Tensor('int64',BigInt64Array.from([0,...ids,0].map(BigInt)),[1,ids.length+2]),style:new ort.Tensor('float32',v.slice(n*256,n*256+256),[1,256]),speed:new ort.Tensor('float32',[speed],[1])});
 const w=Object.values(r)[0].data; fs.writeFileSync(`out/${voice}/${id}.f32`,Buffer.from(w.buffer,w.byteOffset,w.byteLength)); console.log(id,(w.length/24000).toFixed(2),p)}

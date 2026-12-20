const { chromium } = require('playwright'); const fs=require('fs');
const dir=__dirname, C=JSON.parse(fs.readFileSync(dir+'/'+(process.env.SCENES||'scenes.json')));
C.counts={}; for(const s of C.scenes) C.counts[s.clip]=fs.readdirSync(`${dir}/clips/${s.clip}`).length;
const only=process.argv.slice(2).map(Number), out=process.env.OUT||dir+'/frames';
(async()=>{ fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:886,height:1920}});
 await p.goto('file://'+dir+'/page.html'); await p.evaluate(c=>init(c),C); await p.evaluate(()=>document.fonts.ready);
 const ts= only.length? only : Array.from({length:Math.round(C.total*30)},(_,i)=>i/30);
 let k=0; for(const t of ts){ await p.evaluate(t=>seek(t),t);
   await p.screenshot({path: only.length? `${out}/still-${t.toFixed(2)}.jpg` : `${out}/${String(++k).padStart(5,'0')}.jpg`,type:'jpeg',quality:only.length?85:95}); }
 await b.close(); })();

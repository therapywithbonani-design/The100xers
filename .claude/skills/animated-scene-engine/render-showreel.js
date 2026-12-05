// Usage: node render-showreel.js <out.mp4> [frames,comma,list for stills]
// Serves this folder on localhost so engine.html can be embedded same-origin.
const {chromium}=require('playwright');const {spawn}=require('child_process');const http=require('http');const fs=require('fs');const path=require('path');
const MIME={'.html':'text/html','.css':'text/css','.ttf':'font/ttf','.js':'text/javascript'};
const srv=http.createServer((q,r)=>{const f=path.join(__dirname,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(__dirname)||!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
srv.listen(0,async()=>{const port=srv.address().port;const out=process.argv[2],stills=process.argv[3];
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:720,height:1280}});p.on('pageerror',e=>console.error('PAGEERR',e.message));
 await p.goto(`http://localhost:${port}/showreel.html`);await p.evaluate(()=>window.ready);
 const grab=async f=>{const d=await p.evaluate(f=>{renderFrame(f);return document.getElementById('c').toDataURL('image/jpeg',.92)},f);return Buffer.from(d.split(',')[1],'base64');};
 if(stills){for(const f of stills.split(','))fs.writeFileSync(`${out}_${f}.jpg`,await grab(+f));}
 else{const N=await p.evaluate(()=>TOTAL_FRAMES);const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-i','-','-f','lavfi','-i','anullsrc=r=44100:cl=stereo','-shortest','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-c:a','aac','-movflags','+faststart',out],{stdio:['pipe','inherit','inherit']});
  for(let f=0;f<N;f++){const buf=await grab(f);if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));}ff.stdin.end();await new Promise(r=>ff.on('close',r));}
 await b.close();srv.close();});

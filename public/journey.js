'use strict';
const $=s=>document.querySelector(s),CFG=window.PORTFOLIO.settings,FPS=30,END=CFG.journey.duration-1/30,CLIP=CFG.journey.mode==='single'?CFG.journey.duration:2,COUNT=Math.ceil(CFG.journey.duration/CLIP);
const chapters=[[0,'ABOVE THE CLOUDS'],[3,'THE NEIGHBOURHOOD'],[6,'THE GATE'],[9,'WELCOME INSIDE'],[12,'THE STUDIO'],[15,'MOATAZ EMAM'],[19,'SELECTED WORK'],[24,'LETâ€™S TALK']];
let desired=0,displayed=0,ready=false,previousFocus=null,active=-1,pending=null,lastStep=0,stallAt=0,fatal=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,parts=new Map(),downloads=new Map(),urls=new Map();
if('scrollRestoration' in history)history.scrollRestoration='manual';scrollTo(0,0);
function jump(t){if(!ready)return;window.scrollTo({top:t/END*(document.documentElement.scrollHeight-innerHeight),behavior:reduced?'instant':'smooth'})}
function updateOverlay(){const t=displayed,fade=Math.max(0,1-t/2);$('#intro').style.opacity=fade;$('#intro').style.visibility=fade?'visible':'hidden';const c=chapters.reduce((a,b,i)=>t>=b[0]?i:a,0);$('#chapter').textContent=String(c+1).padStart(2,'0')+' / '+chapters[c][1];$('#progress').style.width=t/END*100+'%';$('#progress').setAttribute('aria-valuenow',Math.round(t/END*100));$('#screen').hidden=!(ready&&t>=CFG.screen[0]&&t<=CFG.screen[1]);$('#wall').hidden=!(ready&&t>=CFG.wall[0]&&t<=CFG.wall[1]);$('#phone').hidden=!(ready&&t>=CFG.phoneStart);window.updateWalls?.(t)}
function onScroll(){if(ready)desired=Math.max(0,Math.min(END,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)*END))}
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',()=>{onScroll();if(ready)updateOverlay()});
async function download(i){if(urls.has(i))return urls.get(i);if(downloads.has(i))return downloads.get(i);
 const promise=(async()=>{const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),60000);try{const response=await fetch(CFG.journey.mode==='single'?CFG.journey.src:`/assets/journey/part-${String(i).padStart(2,'0')}.mp4?v=2`,{signal:controller.signal,credentials:'same-origin'});if(!response.ok)throw new Error('Download failed');const total=Number(response.headers.get('content-length'))||3010351;let n=0,chunks=[];if(response.body){const reader=response.body.getReader();while(true){const {done,value}=await reader.read();if(done)break;chunks.push(value);n+=value.byteLength;if(!ready&&i===0){const p=Math.min(99,Math.round(n/total*100));$('#loadText').textContent=`Preparing the opening Â· ${p}%`;$('#loadBar').style.width=p+'%'}}}else chunks=[await response.arrayBuffer()];const url=URL.createObjectURL(new Blob(chunks,{type:'video/mp4'}));urls.set(i,url);return url}finally{clearTimeout(timeout);downloads.delete(i)}})();downloads.set(i,promise);return promise}
function getPart(i){if(parts.has(i))return parts.get(i);const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.setAttribute('aria-hidden','true');$('#stage').insertBefore(v,$('#hotspots'));const part={v,loaded:false,error:null};parts.set(i,part);
 part.promise=download(i).then(url=>new Promise((resolve,reject)=>{let timer=setTimeout(()=>reject(new Error('Decode timeout')),20000);v.addEventListener('loadeddata',()=>{clearTimeout(timer);part.loaded=true;resolve(part)},{once:true});v.addEventListener('error',()=>{clearTimeout(timer);reject(new Error('Decode failed'))},{once:true});v.src=url;v.load()})).catch(e=>{part.error=e;throw e});part.promise.catch(()=>{});
 v.addEventListener('seeked',()=>{const p=pending;if(p?.i!==i)return;requestAnimationFrame(()=>{if(pending===p&&!v.seeking)present(i,p.actualTime??p.time)})});return part}
function present(i,time){const part=parts.get(i);if(!part?.loaded)return;for(const [j,p]of parts)p.v.classList.toggle('active',j===i);displayed=time;const oldRequest=pending;pending=null;if(oldRequest?.callback!=null)parts.get(oldRequest.i)?.v.cancelVideoFrameCallback?.(oldRequest.callback);stallAt=0;$('#loading').hidden=true;const changed=active!==i;active=i;updateOverlay();if(changed)prefetch(i)}
function prefetch(i){for(let j=i+1;j<=Math.min(COUNT-1,i+3);j++)download(j).catch(()=>{});if(i<COUNT-1)getPart(i+1);if(i>0)getPart(i-1);for(const [j,p]of parts){if(Math.abs(j-i)>1&&p.loaded&&pending?.i!==j){p.v.removeAttribute('src');p.v.load();p.v.remove();parts.delete(j)}}}
function nextTime(from,to){const gap=Math.round(to*FPS)/FPS-from;if(Math.abs(gap)<1/(FPS*2))return from;const step=Math.sign(gap)*Math.min(Math.abs(gap),Math.max(1/FPS,Math.min(.1,Math.abs(gap)*.18)));return Math.max(0,Math.min(END,Math.round((from+step)*FPS)/FPS))}
function fail(){fatal=true;pending=null;$('#loading').hidden=true;$('#error').hidden=false}
function advance(now){requestAnimationFrame(advance);if(!ready||fatal||document.hidden||document.querySelector('dialog[open]'))return;if(pending){if(now-pending.started>8000)fail();return}if(now-lastStep<1000/60)return;lastStep=now;const time=nextTime(displayed,desired);if(time===displayed)return;const i=Math.min(COUNT-1,Math.floor(time/CLIP)),part=getPart(i);if(part.error){fail();return}if(!part.loaded){if(!stallAt)stallAt=now;if(now-stallAt>400){$('#loadText').textContent='Preparing the next partâ€¦';$('#loading').hidden=false}return}if(part.v.seeking)return;
 const local=time-i*CLIP, v=part.v, target=local+0.5/FPS;
 if(Math.abs(v.currentTime-target)<0.001){present(i,time);return}
 const request={i,time,started:now,actualTime:null};pending=request;
 if(typeof v.requestVideoFrameCallback==='function'){
   request.callback=v.requestVideoFrameCallback((_,frame)=>{
     if(pending!==request||!Number.isFinite(frame.mediaTime))return;
     const absolute=i*CLIP+frame.mediaTime;
     if(Math.abs(absolute-time)<0.55/FPS){
       request.actualTime=Math.max(0,Math.min(END,Math.round(absolute*FPS)/FPS));
       if(!v.seeking){present(i,request.actualTime)}
     }
   });
 }
 v.currentTime=target;
}
requestAnimationFrame(advance);
async function prepare(){fatal=false;ready=false;pending=null;desired=displayed=0;$('#error').hidden=true;document.body.classList.add('preparing');scrollTo(0,0);$('#loading').hidden=false;$('#loadText').textContent='Preparing the opening Â· 0%';$('#loadBar').style.width='0%';updateOverlay();try{await getPart(0).promise;ready=true;document.body.classList.remove('preparing');scrollTo(0,0);present(0,0)}catch(e){fail()}}
$('#retry').onclick=()=>{if(!ready){for(const [i,p]of parts){if(p.error){p.v.remove();parts.delete(i)}}prepare();return}for(const [i,p]of parts){if(p.error||pending?.i===i||p.v.seeking){p.v.removeAttribute('src');p.v.load();p.v.remove();parts.delete(i)}}pending=null;fatal=false;stallAt=0;$('#error').hidden=true};
$('#home').onclick=()=>jump(0);$('#enter').onclick=()=>jump(3);document.querySelectorAll('[data-time]').forEach(b=>b.onclick=()=>jump(Number(b.dataset.time)));
function openDialog(id){previousFocus=document.activeElement;$(id).showModal()}
$('#screen').onclick=()=>openDialog('#about');$('#wall').onclick=()=>openDialog('#work');$('#contactOpen').onclick=()=>openDialog('#contact');
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());document.querySelectorAll('dialog').forEach(d=>{d.addEventListener('click',e=>{if(e.target===d)d.close()});d.addEventListener('close',()=>previousFocus?.focus({preventScroll:true}))});
addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||e.target.closest('button,a,input'))return;if(e.key==='Home'){e.preventDefault();jump(0)}else if(e.key==='End'){e.preventDefault();jump(END)}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();jump(Math.max(0,Math.min(END,desired+(e.key==='ArrowDown'?.6:-.6))))}});

prepare();

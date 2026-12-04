(async()=>{const q=s=>document.querySelector(s);let res;try{const r=await fetch('/api/portfolio');if(!r.ok)throw Error();res=await r.json();if(!res.data||!res.data.settings)throw Error()}catch{res={data:await fetch('/defaults.json').then(r=>r.json())}}const data=res.data;window.PORTFOLIO=data;const s=data.settings;
const text=(selector,value)=>{const el=q(selector);if(el)el.textContent=value};document.title=s.name+' â€” Portfolio';document.querySelectorAll('img[src="/assets/logo.png"]').forEach(el=>{el.src=s.logo;el.alt=s.name+' logo'});text('#intro .eyebrow',s.name+' Â· AFTER HOURS');q('#intro h1').textContent=s.headline;q('#intro h1').style.whiteSpace='pre-line';text('#intro p',s.tagline);for(const id of['about','contact']){text('#'+id+' h2',s.name);const links=q('#'+id+' .links');links.replaceChildren();for(const [label,href]of[[s.email,'mailto:'+s.email],[s.phone,'tel:'+s.phone]]){const a=document.createElement('a');a.textContent=label;a.href=href;links.append(a)}}text('#about p',s.role);q('#about').querySelectorAll('p')[1].textContent=s.about;text('#phone span','Contact us');q('#phone').href='tel:'+s.phone;q('#phone').setAttribute('aria-label','Contact us');q('[data-time="16"]').dataset.time=s.screenTime;q('[data-time="19.5"]').dataset.time=s.wallTime;q('[data-time="28.5"]').dataset.time=s.contactTime;
function showProject(id){const p=data.projects.find(x=>x.id===id);if(!p)return;const d=q('#project');d.replaceChildren();const close=document.createElement('button');close.className='close';close.textContent='Ã—';close.setAttribute('aria-label','Close');close.onclick=()=>d.close();d.append(close);let h=document.createElement('h2');h.textContent=p.title;d.append(h);let meta=document.createElement('p');meta.textContent=[p.category,p.client,p.year,p.role].filter(Boolean).join(' Â· ');d.append(meta);let desc=document.createElement('p');desc.textContent=p.description;desc.style.whiteSpace='pre-wrap';d.append(desc);for(const m of p.media){const f=document.createElement('figure'),media=document.createElement(m.type==='video'?'video':'img');media.src=m.src;if(m.type==='video'){media.controls=true;media.playsInline=true;media.preload='metadata'}else{media.alt=m.caption||p.title;media.loading='lazy'}media.className='projectMedia';f.append(media);if(m.caption){const cap=document.createElement('figcaption');cap.textContent=m.caption;f.append(cap)}d.append(f)}if(!p.media.length&&p.cover){const im=document.createElement('img');im.src=p.cover;im.className='projectMedia';im.alt=p.title;d.append(im)}d.showModal()}
window.showProject=showProject;const gallery=q('.projects');gallery.replaceChildren();data.projects.forEach(p=>{const b=document.createElement('button'),im=document.createElement('img'),span=document.createElement('span'),small=document.createElement('small');im.src=p.cover||s.logo;im.alt=p.title;im.loading='lazy';span.textContent=p.title;small.textContent=p.category;span.append(small);b.append(im,span);b.onclick=()=>showProject(p.id);gallery.append(b)});
// Four-corner projective mapping keeps the image inside its filmed frame.
function matrix(points,w,h,bh){let a=[];for(let i=0;i<4;i++){const [u,v]=[[0,0],[1,0],[1,1],[0,1]][i],x=points[i][0]*w,y=points[i][1]*h;a.push([u,v,1,0,0,0,-u*x,-v*x,x],[0,0,0,u,v,1,-u*y,-v*y,y])}for(let c=0;c<8;c++){let best=c;for(let r=c+1;r<8;r++)if(Math.abs(a[r][c])>Math.abs(a[best][c]))best=r;[a[c],a[best]]=[a[best],a[c]];if(Math.abs(a[c][c])<1e-9)return null;let div=a[c][c];for(let k=c;k<9;k++)a[c][k]/=div;for(let r=0;r<8;r++)if(r!==c){let v=a[r][c];for(let k=c;k<9;k++)a[r][k]-=v*a[c][k]}}let m=a.map(r=>r[8]);return `matrix3d(${m[0]/100},${m[3]/100},0,${m[6]/100},${m[1]/bh},${m[4]/bh},0,${m[7]/bh},0,0,1,0,${m[2]},${m[5]},0,1)`}
const stage=q('#stage'),layer=document.createElement('div');layer.id='wallCovers';stage.append(layer);
const projectsById=new Map(data.projects.map(p=>[p.id,p]));
const mapped=[];
for(const w of data.walls){
  const p=projectsById.get(w.projectId);
  const cover=p?.cover||p?.media?.find(m=>m.type==='image')?.src;
  const keys=(w.keys||[]).filter(k=>Number.isFinite(k.time)&&k.points?.length===4&&k.points.every(pt=>pt.length===2&&pt.every(Number.isFinite))).sort((a,b)=>a.time-b.time);
  if(!p||!cover||!keys.length)continue;
  const pp=keys[Math.floor(keys.length/2)].points;
  const dist=(a,z)=>Math.hypot((a[0]-z[0])*1920,(a[1]-z[1])*1080);
  const width=dist(pp[0],pp[1])+dist(pp[3],pp[2]),height=dist(pp[0],pp[3])+dist(pp[1],pp[2]);
  if(width<=0||height<=0)continue;
  const b=document.createElement('button'),im=document.createElement('img'),bh=100*height/width;
  b.type='button';b.className='wallCover';b.hidden=true;b.setAttribute('aria-label',p.title||'Project');
  im.src=cover;im.alt='';b.append(im);b.onclick=()=>showProject(w.projectId);layer.append(b);b.style.height=bh+'px';
  mapped.push({w,b,bh,keys});
}
function cornersAt(keys,t){
  if(t<=keys[0].time)return keys[0].points;
  if(t>=keys[keys.length-1].time)return keys[keys.length-1].points;
  let lo=0,hi=keys.length-1;
  while(hi-lo>1){const mid=(lo+hi)>>1;if(keys[mid].time<=t)lo=mid;else hi=mid}
  const a=keys[lo],z=keys[hi],f=(t-a.time)/(z.time-a.time);
  return a.points.map((p,i)=>p.map((n,j)=>n+(z.points[i][j]-n)*f));
}
window.updateWalls=t=>{
  const rect=stage.getBoundingClientRect(),eps=0.000015;
  for(const {w,b,bh,keys} of mapped){
    if(t<w.from-eps||t>w.to+eps||!rect.width||!rect.height){b.hidden=true;continue}
    const m=matrix(cornersAt(keys,t),rect.width,rect.height,bh);
    if(!m){b.hidden=true;continue}
    b.style.transform=m;b.hidden=false;
  }
};
window.updateWalls(0);
q('#project').addEventListener('close',()=>q('#project').querySelectorAll('video').forEach(v=>v.pause()));const script=document.createElement('script');script.src='/journey.js?v=7';document.body.append(script)})();

'use strict'
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
const level=['Low Risk','Medium Risk','High Risk']
const notes=['Surface particles suggest residue and visible contamination.','Twisted coils reveal disruptions in hidden systems.','Expanding tendrils evoke invasion and uncontrolled spread.']
const studies={
 1:'Small beads cling to a cloudy glass surface, like traces left behind after cleaning.',
 2:'Bubbles rise beneath a turquoise skin. The surface changes as spoilage takes hold.',
 3:'Fragments interrupt the green surface. Their sharp outlines draw the eye to what does not belong.',
 4:'A pink strand doubles back on itself. Each fold hides a little more of its path.',
 6:'A chain of blue loops links storage to delivery. Pull one turn and the next begins to move.',
 8:'A thin glass ring curls back toward its centre. Small branches trace where a chemical might spread.',
 9:'Bright strands wind through a single glass form, making an added ingredient hard to separate.'
}
const samples=['Poor Hygiene','Food Spoilage','Foreign Objects','Food Fraud','Information Failure','Storage & Supply Chain Failure','Biological Contamination','Chemical Contamination','Illegal Additives'].map((title,i)=>({title,id:i+1,num:'0'+(i+1),k:Math.floor(i/3),image:i===4?'Spiral':i===6?'Spire':'S0'+(i+1),live:true}))
const paths={external:'M4 16 16 4 M4 4H16V16',pan:'M10 1V19M1 10H19M7 4 10 1 13 4 M7 16 10 19 13 16M4 7 1 10 4 13M16 7 19 10 16 13',minus:'M3 10H17',plus:'M3 10H17M10 3V17',full:'M2 7V2H7M13 2H18V7M18 13V18H13M7 18H2V13',back:'M18 10H1M8 3 1 10 8 17',close:'M3 3 17 17M3 17 17 3',right:'M2 10H19M12 3 19 10 12 17',reset:'M4 8a7 7 0 1 1 0 6M4 2v6h6',drop:'M10 1v12m-5-5 5 5 5-5M3 18h14',tune:'M1 6h4m4 0h10M1 14h10m4 0h4M5 6a2 2 0 1 0 4 0 2 2 0 1 0 -4 0 M11 14a2 2 0 1 0 4 0 2 2 0 1 0 -4 0',wobble:'M1 10C1 19 6 19 6 10S11 1 11 10 16 19 16 10Q16 4 19 4'}
const icon=(key,size=18)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.45" aria-hidden="true"><path d="'+paths[key]+'"/></svg>'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),tau=2*Math.PI
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const urls=new Map()
function asset(file){return 'assets/'+file.replace(/\.png$/,'.webp')}
const specimenMeshes={},loads=new Map()
let spiralGeometry,spireGeometry
function loadModel(id){
 if(!loads.has(id))loads.set(id,fetch('models/'+id+'.json').then(r=>{
  if(!r.ok)throw Error('Model unavailable')
  return r.json()
 }).then(data=>{
  if(id===5)spiralGeometry=data
  else if(id===7)spireGeometry=data
  else specimenMeshes[id]=data
 }).catch(e=>{loads.delete(id);throw e}))
 return loads.get(id)
}
function showPlates(){
 for(const img of document.querySelectorAll('#plates img[data-src]')){
  img.src=img.dataset.src;img.removeAttribute('data-src')
 }
}
function shape(k,t=0,x=0,y=0,a=0){
 if(k===0)return seq(20,j=>{const q=j*tau/20,dx=Math.cos(q)*28,dy=Math.sin(q)*28,d=Math.hypot(dx-x,dy-y),r=28+a*(Math.sin(t*3+j*1.6)*2+9*Math.exp(-d*d/450))
 return '<circle cx="'+(Math.cos(q)*r)+'" cy="'+(Math.sin(q)*r)+'" r="'+(2.25+a*Math.cos(t*2+j)*.54)+'" fill="currentColor" stroke="none"/>'})
 let path=''
 const n=k===1?110:210
 for(let j=0;j<=n;j++){
  const p=j/n,q=tau*p
  let u,v
  if(k===1){u=90*(p-.5);const w=Math.exp(-(((u-x)/24)**2));v=Math.sin(3*q+a*(Math.sin(2*q+t*3)*.42+w*.86))*(17+6*a*Math.cos(q+t*2))+a*y*w*.28}
  else{const phi=q-1.38,b=Math.cos(7*q+.38*Math.sin(q*3)+a*Math.sin(3*q+t*2)*.55),f=Math.exp(-((Math.cos(phi)*27-x)**2+(Math.sin(phi)*27-y)**2)/460)
  const r=14+(18+4*Math.cos(3*q+.4)+a*(6+10*f+6*Math.sin(q*5-t*3)))*((b+1)/2)**1.65
  u=r*Math.cos(phi)*1.12;v=r*Math.sin(phi)}
  path+=(j?'L':'M')+u.toFixed(2)+' '+v.toFixed(2)
 }
 return '<path d="'+path+(k===2?'Z':'')+'" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/>'
}
const symbol=(k,cls='')=>'<svg class="symbol '+cls+'" data-k="'+k+'" viewBox="-51 -39 102 78" aria-hidden="true">'+shape(k)+'</svg>'
function animateGlyph(el,x,y){
 if(!el||reduced)return
 const r=el.getBoundingClientRect()
 el._mouse=[clamp((x-r.left)/r.width-.5,-.5,.5)*92,clamp((y-r.top)/r.height-.5,-.5,.5)*65]
 if(el._raf)return
 let a=0
 function frame(ts){
  a+=((el._mouse?1:0)-a)*.14
  if(!el.isConnected||(!el._mouse&&a<.02)){el.innerHTML=shape(+el.dataset.k);el._raf=0;return}
  const [x,y]=el._mouse||[0,0];el.innerHTML=shape(+el.dataset.k,ts/1000,x,y,a)
  el._raf=requestAnimationFrame(frame)
 }
 el._raf=requestAnimationFrame(frame)
}
function bindGlyph(host,svg=host.querySelector('.symbol')){
 host.addEventListener('pointermove',e=>animateGlyph(svg,e.clientX,e.clientY))
 host.addEventListener('pointerleave',()=>{if(svg)svg._mouse=null})
}
$$('[data-ico]').forEach(el=>el.innerHTML=icon(el.dataset.ico,el.id==='help'?20:17))
$('#waveform').innerHTML=seq(7,i=>'<i style="--h:'+([5,11,16,8,14,10,4][i])+'px;--d:-'+(i*.38)+'s"></i>')
let audio,enabled=false,lastTone=0
function ring(n=1,gain=.035){
 if(!enabled||performance.now()-lastTone<75)return
 lastTone=performance.now()
 const freq=[523.25,587.33,659.25,783.99,880,987.77,1046.5,1174.7,1318.5][n-1],t=audio.currentTime
 ;[1,2.01,3.96].forEach((ratio,i)=>{
  const tone=audio.createOscillator(),env=audio.createGain()
  tone.frequency.value=freq*ratio;env.gain.setValueAtTime(.00001,t);env.gain.exponentialRampToValueAtTime(gain/(i*4+1),t+.012)
  env.gain.exponentialRampToValueAtTime(.00001,t+1.22/(i+1));tone.connect(env);env.connect(audio.destination);tone.start(t);tone.stop(t+1.25)
 })
}
$('#sound').onclick=()=>{
 audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();enabled=!enabled
 $('#sound').setAttribute('aria-pressed',enabled);$('#sound').setAttribute('aria-label',enabled?'Sound on':'Sound off')
 $('#sound').title=enabled?'Disable sound':'Enable sound';$('#audio-name').textContent=enabled?'Sound on':'Sound off';ring(4)
}
const stage=$('#field'),plates=$('#plates'),study=$('#study'),map=$('#map'),cache=new Map()
let mode='',selected=4,returnMode='index',jelly=null,drag=null,locked=0,raf=0,filter=-1,toastTimer,blockClick=false
const cam={x:0,y:0,z:1},goal={...cam}
const layout=[[105,272,236,'under'],[3,641,301,''],[467,-23,264,'under'],[474,498,502,''],[949,892,286,'over'],[757,4,238,'under'],[978,353,457,''],[1463,349,355,'left'],[1321,714,197,'left']]
const portraitLayout=[[182,330,227],[281,910,215],[746,-354,202],[570,119,546],[609,1300,205],[1114,75,207],[867,794,496],[1340,496,240],[1268,1180,235]]
const area={w:1940,h:1330}
const unit=()=>Math.min(innerWidth/1440,innerHeight/900)*(portrait()?1.36:1)
const portrait=()=>innerWidth<761&&innerHeight>innerWidth
// The eyepiece, dish centres and clickable rows share one layout.
function safeFrame(){
 const cs=getComputedStyle(document.body)
 const px=k=>parseFloat(cs.getPropertyValue('padding-'+k))||0
 const top=px('top'),bottom=px('bottom'),side=Math.max(px('left'),px('right'))
 return {top,bottom,side,h:innerHeight-top-bottom,w:innerWidth-2*side}
}
const shortWide=()=>innerHeight<=510&&innerWidth>innerHeight&&innerWidth<1100
function mobileRows(level=false){
 const {top:inset,h,w}=safeFrame()
 const left=level?w*.06:w*.037, gap=w*.026, col=(w-2*left-2*gap)/3
 const top=inset+Math.min(76,Math.max(54,h*.092))
 const heading=level?clamp(h*.15,90,128):clamp(h*.119,67,106)
 const row=(h-(top-inset)-heading-(level?64:Math.max(h*.018,12)))/3
 const diameter=level?Math.min(w*.345,row*.91):Math.min(col*.992,row-Math.min(46,row*.31))
 return {left,gap,col,top,heading,row,diameter}
}
function indexLayout(){
 if(portrait())return mobileRows()
 if(shortWide()){
  const {top:inset,h,w,side}=safeFrame(),left=side+w*.026,gap=w*.032,col=(w-2*w*.026-2*gap)/3
  const top=inset+44,heading=44,row=(h-96)/3,diameter=Math.min(col*.43,row*.93)
  return {left,gap,col,top,heading,row,diameter}
 }
 const w=innerWidth,h=innerHeight,small=portrait()
 const left=.034*w,gap=(small?.041:.035)*w,col=(w-2*left-2*gap)/3
 const top=small?.16*h:Math.max(56,.093*h)
 const heading=small?.19*h:Math.max(102,Math.min(.155*h,.102*w))
 const bottom=h*(small?.08:.029)
 const row=(h-top-heading-bottom)/3
 const diameter=small?Math.min(.82*col,.115*h):Math.min(.505*col,.925*row)
 return {left,gap,col,top,heading,row,diameter}
}
function position(i,view=mode){
 if(view==='level'&&portrait()){
  const {left,top,heading,row,diameter:d}=mobileRows(true)
  return [left+d/2,top+heading+(i%3+.5)*row,d]
 }
 if(view==='level'){
  const d=Math.min(innerWidth*.281,innerHeight*.464)
  return [innerWidth*(.172+(i%3)*.328),innerHeight*.53,d]
 }
 if(view==='index'){
  const {left,gap,col,top,heading,row,diameter:d}=indexLayout()
  return [left+(col+gap)*Math.floor(i/3)+(portrait()?col:d)/2,top+heading+(i%3+.5)*row-(portrait()?Math.min(21,row*.14):0),d]
 }
 let [x,y,d]=layout[i],u=unit()*cam.z
 if(portrait()){[x,y,d]=portraitLayout[i]}
 return [(x-720-cam.x)*u+innerWidth/2,(y-450-cam.y)*u+innerHeight/2,d*u]
}
function marks(){
 const s=unit()*cam.z
 let p=''
 for(let x=-800;x<=800;x+=200)for(let y=-600;y<=600;y+=200){
  const a=(x-cam.x)*s+innerWidth/2,b=(y-cam.y)*s+innerHeight/2
  if(y===-200&&x===-400)continue
  if((portrait()?portraitLayout:layout).some(([cx,cy,d])=>Math.hypot(x+720-cx,y+450-cy)<d*.57))continue
  p+='M'+(a-3.6)+' '+b+'h7.2m-3.6 -3.6v7.2'
 }
 $('#marks').innerHTML='<path d="'+p+'" fill="none" stroke="#a8afab" stroke-width=".9" opacity=".65"/>'
}
function gauge(id){
 return '<svg viewBox="0 0 400 400" class="trace">'+seq(37,i=>{const a=(id===5?29:200)+i*1.65,l=i%9===0?10:i%3===0?6:3.5;return '<path d="M400 200h'+l+'" transform="rotate('+a+' 200 200)" stroke-width="'+(i%9===0?1.35:.76)+'"/>'})+'</svg>'
}
function plate(r,i){
 const el=document.createElement('div');el.className='plate '+(r.live?'live':'empty '+layout[i][3]);el.dataset.id=r.id
 const line='<svg class="line" viewBox="0 0 50 32"><path d="M0 0h24l23 28"/><circle cx="47" cy="28" r="2.5"/></svg>'
 el.innerHTML='<button class="disc" aria-label="'+r.num+' '+r.title+'" data-open="'+r.id+'"><span class="glass '+(r.id===7?'violet':'')+'"><img draggable="false" alt="" data-src="'+asset(r.image+'.png')+'"></span>'+(r.live?gauge(r.id):'<span class="ghost">'+symbol(r.k)+'</span>')+'</button><button tabindex="-1" class="tag" data-open="'+r.id+'"><span class="num">'+r.num+'</span><span class="name">'+r.title+(r.live?icon('external',16):'')+'</span>'+(r.live?line:'')+'</button>'
 plates.append(el);r.el=el
 const disc=el.querySelector('.disc')
 // Give the compact, round specimens more space inside the same optical rim.
 if(r.k===0){
  const original=disc.querySelector('.glass img')
  const centre=original.cloneNode(false)
  centre.className='centre-glass';original.after(centre)
 }
 disc.onpointerenter=e=>{
  if(mode!=='field'||drag||lensOn()||e.pointerType==='touch'||performance.now()<locked)return
  if(r.live)turn(r)
  ring(r.id,.018)
 }
 // A sweep over a dish turns it once. A tap turns the dish and enters the work.
 let sweep=null,skipTap=false
 disc.addEventListener('pointerdown',e=>{
  skipTap=false
  if(e.pointerType!=='touch'||!['level','index'].includes(mode)||!e.isPrimary)return
  sweep={x:e.clientX,y:e.clientY,id:e.pointerId}
  disc.setPointerCapture(e.pointerId)
 })
 disc.addEventListener('pointermove',e=>{
  if(pendingTap||!sweep||e.pointerId!==sweep.id||Math.hypot(e.clientX-sweep.x,e.clientY-sweep.y)<16)return
  sweep=null;skipTap=true;turn(r);ring(r.id,.018)
 })
 for(const ev of ['pointerup','pointercancel'])disc.addEventListener(ev,()=>{sweep=null})
 disc.addEventListener('click',e=>{if(skipTap&&e.detail!==0){e.preventDefault();e.stopPropagation()}skipTap=false})
 if(!r.live)bindGlyph(disc)
 if(r.live&&!reduced){
  const trace=el.querySelector('.trace')
  disc.addEventListener('pointermove',e=>{
   if(mode!=='field'||drag||lensOn())return
   const b=disc.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5
   if(r.k===1)trace.style.transform='rotate('+(22*x-18*y)+'deg)'
   else{
    const aim=clamp(.5+x-y,0,1)
    Array.from(trace.children).forEach((p,i)=>{const h=4+11*Math.exp(-(((i/36-aim)*6)**2))*(1+Math.cos(.63*i)*.45)
     p.setAttribute('d','M400 200h'+h)})
    el.querySelector('.tag').style.translate=(x*6)+'px '+(y*5)+'px'
   }
  })
  disc.addEventListener('pointerleave',()=>{
   trace.style.transform=''
   if(r.k!==1){el.querySelector('.tag').style.translate='';Array.from(trace.children).forEach((p,i)=>p.setAttribute('d','M400 200h'+(i%9===0?10:i%3===0?6:3.5)))}
  })
 }
}
samples.forEach(plate)
function showIndex(){
 $('#indexhead').style.cssText='' 
 const {left,gap,col,top,heading,row,diameter}=indexLayout()
 $('#indexhead').innerHTML=level.map((name,k)=>{
  const style='left:'+(left+k*(col+gap))+'px;width:'+col+'px;top:'+top+'px;height:'+(heading+row*3)+'px;--lead:'+heading+'px;--dish:'+diameter+'px;--stride:'+row+'px'
  let html='<div class="column" style="'+style+'"><button class="legend" data-go="level'+(k+1)+'"><h2><span class="id">0'+(k+1)+'</span>'+name+'</h2>'+symbol(k)+'</button><p>'+notes[k]+'</p>'
  return html+samples.slice(3*k,3*k+3).map((r,i)=>'<button class="index-row" style="top:'+(heading+i*row)+'px;height:'+row+'px" data-open="'+r.id+'"><span class="id">'+r.num+'</span><span class="entry">'+r.title+'</span><span class="mini-arrow">'+icon('external',16)+'</span></button>').join('')+'</div>'
 }).join('')
 $$('.column').forEach(col=>bindGlyph(col))
}
function drawMap(){
 const s=unit()*cam.z,wx=innerWidth/s,hy=innerHeight/s
 function mx(x){return 56+x*.048}function my(y){return 31+y*.042}
 map.innerHTML='<rect x=".5" y=".5" width="111" height="61" fill="#f1f3f1" opacity=".76" stroke="#afb5b0"/>'+layout.map(([x,y],i)=>'<circle cx="'+mx(x-720)+'" cy="'+my(y-450)+'" r="'+(samples[i].live?2.8:1.9)+'" fill="'+(samples[i].live?'#424744':'#acb1ae')+'"/>').join('')+'<rect x="'+mx(cam.x-wx/2)+'" y="'+my(cam.y-hy/2)+'" width="'+wx*.048+'" height="'+hy*.042+'" fill="none" stroke="#4c514e" stroke-width="1.1"/>'
 $('#percent').textContent=Math.round(cam.z*100)+'%'
}
function place(morph=false){
 const before=morph?samples.map(r=>r.el.querySelector('.disc').getBoundingClientRect()):null
 samples.forEach((r,i)=>{
  const [x,y,d]=position(i),el=r.el
  el.style.setProperty('--tagSize',clamp(d*.035,12,19)+'px')
  el.classList.toggle('outside',mode==='level'&&r.k!==groupNumber)
  el.style.width=d+'px';el.style.transform='translate3d('+(x-d/2)+'px,'+(y-d/2)+'px,0)'
  if(before&&!reduced){let old=before[i]
   el.getAnimations().forEach(a=>a.cancel())
   el.animate([{transform:'translate3d('+old.x+'px,'+old.y+'px,0) scale('+old.width/d+')'},{transform:el.style.transform}],{duration:720,easing:'cubic-bezier(.2,.8,.18,1)',delay:i*18,fill:'backwards'})
  }
 })
 if(mode==='field'){drawMap();marks();if(lensOn())paintLens()}
}
// One transfer per dish. Keep compressed bytes and decode only on demand.
const turnFiles=new Map()
function packedTurn(key,small,priority='auto'){
 const name=key+(small?'':'.full')+'.bin'
 if(!turnFiles.has(name)){
  const transfer=fetch('assets/diagonal/'+name,{priority}).then(response=>{
   if(!response.ok)throw Error('Missing turn')
   return response.arrayBuffer()
  }).catch(error=>{turnFiles.delete(name);throw error})
  turnFiles.set(name,transfer)
 }
 return turnFiles.get(name)
}
async function loadTurn(key){
 const small=matchMedia('(pointer:coarse)').matches
 const data=new DataView(await packedTurn(key,small,'high')),frames=[]
 for(let at=0;at<data.byteLength;){
  const size=data.getUint32(at,true);at+=4
  const img=new Image(),url=URL.createObjectURL(new Blob([new Uint8Array(data.buffer,at,size)],{type:'image/webp'}))
  img.src=url;at+=size
  frames.push(img.decode().then(()=>img).finally(()=>URL.revokeObjectURL(url)))
 }
 if(frames.length!==(small?19:39))throw Error('Incomplete turn')
 return Promise.all(frames)
}
let warming=false
function warmTurns(){
 if(warming||reduced||!matchMedia('(pointer:fine)').matches||navigator.connection?.saveData)return
 warming=true
 const ids=[5,1,7,4,2,8,6,3,9]
 async function next(){
  if(!ids.length||(!entering&&!['scope','index','level'].includes(mode))){warming=false;return}
  const key=samples[ids.shift()-1].image
  try{await packedTurn(key,false,'low')}catch{}
  setTimeout(next,75)
 }
 setTimeout(next,120)
}
async function getFrames(key){
 if(cache.has(key))return cache.get(key)
 if(cache.size>=(matchMedia('(pointer:coarse)').matches?1:3))cache.delete(cache.keys().next().value)
 const run=loadTurn(key)
 cache.set(key,run);return run
}
// Track the item across its overlapping dish, caption and number. Listen for
// actual movement so a stationary cursor cannot turn dishes during arrival.
let underMouse=0,turnEpoch=0
function resetHover(){
 underMouse=0
}
function followDish(e){
 if(e.pointerType==='touch'||e.buttons||stage.hidden||drag||lensOn())return
 if(mode==='field')return
 const node=e.target.closest('[data-open]')
 let id=Number(node?.dataset.open)||0
 // Include a small margin around the rim, but allow re-entry from the
 // empty corners of the same cell without crossing a column boundary.
 if(id&&node===e.target&&node.classList.contains('index-row')){
  const box=samples[id-1].el.getBoundingClientRect()
  if(Math.hypot(e.clientX-box.left-box.width/2,e.clientY-box.top-box.height/2)>box.width/2+9)id=0
 }
 if(underMouse===id)return
 underMouse=id
 if(!id)return
 const r=samples[id-1]
 if(!r?.live)return
 ring(id,.018)
 if(r.motion){
  // Finish a nearly completed turn smoothly when the pointer returns.
  if(performance.now()-r.turnStart>580){
   const epoch=turnEpoch
   r.motion.then(()=>{if(epoch===turnEpoch&&underMouse===id&&!r.motion)turn(r)})
  }
 }else turn(r)
}
document.addEventListener('pointermove',followDish,{passive:true})
document.documentElement.addEventListener('pointerleave',resetHover)
window.addEventListener('blur',resetHover)
// Keep one pending selection. Leaving the grid cancels its deferred navigation.
let pendingTap=null,lastTouch=null
document.addEventListener('pointerdown',e=>{
 lastTouch=null
 if(e.pointerType!=='touch'||reduced||pendingTap||!['index','level'].includes(mode))return
 const id=Number(e.target.closest('[data-open]')?.dataset.open)
 if(id)lastTouch={id,time:performance.now()}
 if(id)getFrames(samples[id-1].image).catch(()=>{})
},{passive:true})
async function tapInto(r){
 if(pendingTap)return
 const ticket=pendingTap={id:r.id}
 ring(r.id)
 if(typeof loadModel==='function')loadModel(r.id).catch(()=>{})
 const disc=r.el.querySelector('.disc')
 disc.animate([{scale:1},{scale:.94},{scale:1}],{duration:220,easing:'ease-out'})
 await turn(r,true)
 if(pendingTap===ticket)go(String(r.id))
}
function turn(r,tapped=false){
 if(reduced)return
 if(r.motion)return r.motion
 r.turnStart=performance.now()
 const run=tapped||matchMedia('(pointer:coarse)').matches?playTouchTurn:playTurn
 r.motion=run(r,tapped).finally(()=>{r.motion=null})
 return r.motion
}
// A tilt of the existing glass starts on the first paint, even before the
// photographed sequence arrives. Keep the button itself stationary for hit testing.
async function playTurn(r){
 const origin=mode,epoch=turnEpoch,disc=r.el.querySelector('.disc'),glass=disc.querySelector('.glass')
 const duration=960
 const start=r.turnStart
 let frames=null,last=0,ctx=null,c=null,closed=false
 getFrames(r.image).then(list=>{if(!closed)frames=list}).catch(()=>cache.delete(r.image))
 disc.classList.add('rolling')
 if(mode==='index'&&r.k===0)disc.classList.add('prepare-turn')
 const lift=glass.animate([{scale:1},{scale:1.036,offset:.12},{scale:1,offset:.44},{scale:1}],{duration,easing:'ease-out'})
 await new Promise(resolve=>{
  function tick(ts){
   const p=clamp((ts-start)/duration,0,1)
   if(p>=1||stage.hidden||mode!==origin||epoch!==turnEpoch||drag?.active){resolve();return}
   const angle=p-.36*Math.sin(tau*p)/tau
   if(!c&&frames&&angle<=.17&&!(r.k===0&&origin==='index'&&ts-start<60)){
    c=document.createElement('canvas');c.width=c.height=frames[0].width
    ctx=c.getContext('2d');glass.append(c)
   }
   if(c){
    const f=clamp(Math.round((frames.length+1)*angle),1,frames.length)
    if(f!==last){
     glass.style.transform='';disc.classList.add('turning')
     ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(frames[f-1],0,0);last=f
    }
   }else{
    glass.style.transform='perspective(950px) rotate3d(1,1,0,'+(-360*angle)+'deg)'
   }
   requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
 })
 closed=true;lift.cancel();c?.remove();glass.style.transform=''
 disc.classList.remove('rolling','turning','prepare-turn')
}
async function playTouchTurn(r,tapped){
 const origin=mode,disc=r.el.querySelector('.disc'),glass=disc.querySelector('.glass')
 const duration=tapped?880:1150
 const ready=getFrames(r.image).catch(()=>{cache.delete(r.image);return null})
 const frames=tapped?await Promise.race([ready,new Promise(resolve=>setTimeout(resolve,420))]):await ready
 if(drag||stage.hidden||mode!==origin)return
 if(!frames){
  if(tapped){
   // A cold or offline connection must never block entry.
   const anim=disc.animate([{transform:'perspective(560px) rotate3d(1,-1,0,0deg)'},{transform:'perspective(560px) rotate3d(1,-1,0,360deg)'}],{duration,easing:'cubic-bezier(.39,.15,.55,.89)'})
   await anim.finished.catch(()=>{})
  }
  return
 }
 if(mode==='index'&&r.k===0){
  disc.classList.add('prepare-turn')
  await new Promise(resolve=>setTimeout(resolve,135))
  disc.classList.remove('prepare-turn')
 }
 if(drag||stage.hidden||mode!==origin)return
 const c=document.createElement('canvas');c.width=c.height=frames[0].width;const ctx=c.getContext('2d')
 glass.append(c);let last=0,start=performance.now()
 await new Promise(resolve=>{
  function tick(ts){
   const p=Math.min(1,(ts-start)/duration),f=Math.round((frames.length+1)*(p-.62*Math.sin(tau*p)/tau))
   if(f>frames.length||stage.hidden||mode!==origin||drag?.active){resolve();return}
   if(f>0&&last!==f){disc.classList.add('turning');ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(frames[f-1],0,0);last=f}
   requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
 })
 c.remove();disc.classList.remove('turning')
}
function constrain(){
 goal.z=clamp(goal.z,.68,1.86)
 const s=unit()*goal.z
 const w=Math.max(0,area.w/2-innerWidth*.36/s),h=Math.max(0,(portrait()?1030:area.h/2)-innerHeight*.33/s)
 goal.x=clamp(goal.x,-w,w);goal.y=clamp(goal.y,-h,h)
}
function settle(){
 raf=0;if(mode!=='field')return
 let still=true
 for(const key of ['x','y','z']){
  const diff=goal[key]-cam[key]
  if(reduced||Math.abs(diff)<(key==='z'?.00015:.08))cam[key]=goal[key]
  else{cam[key]+=diff*(drag?.active?.43:.18);still=false}
 }
 place();if(!still)raf=requestAnimationFrame(settle)
}
function seek(x,y,z=goal.z){Object.assign(goal,{x,y,z});constrain();if(!raf)raf=requestAnimationFrame(settle)}
function scale(z,x=innerWidth/2,y=innerHeight/2){
 z=clamp(z,.68,1.86)
 const d=(1/goal.z-1/z)/unit()
 seek(goal.x+(x-innerWidth/2)*d,goal.y+(y-innerHeight/2)*d,z)
}
function recenter(){seek(0,0,1)}
stage.onpointerdown=e=>{
 if(lensOn())return
 if(mode!=='field'||e.button!==0)return
 blockClick=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY,u:cam.x,v:cam.y,lastX:e.clientX,lastY:e.clientY,time:performance.now(),active:false}
}
stage.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(!drag.active&&Math.hypot(dx,dy)<5)return
 if(!drag.active){stage.setPointerCapture(e.pointerId);drag.active=true;document.body.classList.add('dragging');blockClick=true}
 const dt=Math.max(10,performance.now()-drag.time),s=unit()*cam.z
 drag.vx=(drag.lastX-e.clientX)/dt;drag.vy=(drag.lastY-e.clientY)/dt
 drag.lastX=e.clientX;drag.lastY=e.clientY;drag.time=performance.now()
 seek(drag.u-dx/s,drag.v-dy/s)
}
function release(e){
 if(!drag||e.pointerId!==undefined&&drag.id!==e.pointerId)return
 if(drag.active&&performance.now()-drag.time<64)seek(goal.x+clamp(drag.vx*88,-175,175),goal.y+clamp(drag.vy*88,-175,175))
 drag=null;document.body.classList.remove('dragging');setTimeout(()=>blockClick=false,50)
}
stage.onpointerup=stage.onpointercancel=release
window.addEventListener('blur',release)
stage.ondblclick=e=>{if(mode==='field'&&!e.target.closest('button'))recenter()}
window.addEventListener('wheel',e=>{
 if(mode==='field'){
  e.preventDefault();locked=performance.now()+160
  if(Math.abs(e.deltaX)>Math.abs(e.deltaY)&&!e.ctrlKey)seek(goal.x+e.deltaX/(unit()*cam.z),goal.y+e.deltaY/(unit()*cam.z))
  else scale(goal.z*Math.exp(-clamp(e.deltaY*(e.deltaMode?14:1)*(e.ctrlKey?.007:.00175),-.23,.23)),e.clientX,e.clientY)
 }else if(mode==='detail'&&jelly&&!e.target.closest('input')){
  e.preventDefault();jelly.zoomBy(-clamp(e.deltaY*(e.deltaMode?14:1)*.0015,-.18,.18))
 }
},{passive:false})
$('#mini').onclick=e=>{const b=map.getBoundingClientRect();if(!e.detail)recenter();else seek(((e.clientX-b.left)/b.width-.5)*112/.048,((e.clientY-b.top)/b.height-.5)*62/.042)}
$('#percent').onclick=recenter
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{hint('Use the window’s full-screen control')}} 
function hint(t){clearTimeout(toastTimer);$('#hint').textContent=t;$('#hint').hidden=false;toastTimer=setTimeout(()=>$('#hint').hidden=true,3000)}
$('#help').onclick=()=>hint('Drag to move  ·  Scroll to zoom  ·  Hold Space for a closer look')
function tools(){
 return '<div class="panel"><div class="control-heading"><button id="reveal" aria-expanded="false">'+icon('tune')+'Interaction controls<span>'+icon('plus')+'</span></button><button data-act="reset-jelly" title="Restore shape and view (0)" aria-keyshortcuts="0">'+icon('reset')+'Reset</button></div>'+
 '<div class="fold" inert><div><div class="actions"><button data-act="wobble" title="Wobble into a new pose">'+icon('wobble',23)+'Wobble</button><button data-act="drop">'+icon('drop')+'Drop</button></div>'+
 '<label for="softness">Jelly softness<output id="soft-label">65%</output></label><input type="range" id="softness" min="0" max="100" value="65">'+
 '<label for="jelly-magnify">Magnification<output id="jelly-zoom">2.0×</output></label><div class="mag"><button data-act="minus" aria-label="Zoom out">'+icon('minus',16)+'</button><input type="range" id="jelly-magnify" min="130" max="290" value="200" style="--at:43.75%"><button data-act="plus" aria-label="Zoom in">'+icon('plus',16)+'</button></div></div></div></div>'
}
function openStudy(r){
 const source=new Image()
 const object=r.id===7?'LensSpire':r.id===5?'LensGlass':'Lens'+r.image
 if(r.live)source.src=asset(object+'.png')
 const lens='<div class="lens"><div class="optics"><img class="bowl" alt="" draggable="false" src="'+asset('LensDish.png')+'"><canvas id="floor-shadow" width="340" height="340"></canvas><div class="sculpture '+(r.id===7?'violet':'')+'"><img id="jelly-poster" draggable="false" alt="'+r.title+'" src="'+source.src+'"><canvas tabindex="0" id="jelly" aria-label="Drag the glass to stretch or empty space to rotate"></canvas></div><img class="rim" draggable="false" alt="" src="'+asset('LensDish.png')+'"></div></div>'
 const studyShape='<div class="lens"><div class="waiting"><img src="'+asset('Dish.png')+'" draggable="false" alt=""><div class="notation">'+symbol(r.k)+'</div></div></div>'
 study.scrollTop=0;study.dataset.specimen=r.num;study.className='detail risk'+r.k
 study.innerHTML=(r.live?lens:studyShape)+'<aside><div class="meta">'+symbol(r.k)+'<span class="id">Nº '+r.num+'</span></div><h1>'+r.title+'</h1><div class="riskline">Level 0'+(r.k+1)+'<b></b>'+level[r.k]+'</div><p>'+(r.id===7?'Blue-violet tendrils extend from a coiled core. Each orange-red tip marks a new point of contact.':studies[r.id]||notes[r.k])+'</p>'+
 (r.live?tools():'<div class="reserved">Glass specimen forthcoming</div>')+'</aside>'+
 '<div class="bottom"><button class="return" data-go="'+returnMode+'">'+icon('back',22)+'Back to '+(returnMode.startsWith('level')?'level':returnMode==='scope'?'viewfinder':returnMode==='home'?'microscope':returnMode)+'</button><span class="cue">'+(r.live?'Drag glass to stretch &nbsp; / &nbsp; Drag empty space to rotate':'Move over the symbol to explore its form')+'</span><div class="sequence"><button data-dir="-1" aria-label="Previous specimen">'+icon('back',20)+'</button><span class="id">'+r.num+' <em>/ 09</em></span><button data-dir="1" aria-label="Next specimen">'+icon('right',20)+'</button></div></div>'
 if(r.live){
  const tip=document.createElement('div');tip.className='touch-note';tip.textContent='Drag glass to stretch · Pinch to zoom'
  study.querySelector('.lens').append(tip)
 }
 bindGlyph(study.querySelector('aside'))
 if(r.live){
  const current=$('#jelly'),panel=study.querySelector('.panel')
  panel.inert=true
  current.setAttribute('aria-busy','true')
  const init=()=>loadModel(r.id).then(()=>{
   if(!current.isConnected)return
   jelly=mountJelly(study,source,r.id);panel.inert=false
   current.removeAttribute('aria-busy')
  }).catch(()=>{
   if(!current.isConnected)return
   hint('Could not load the model. Tap the glass to retry.')
   current.addEventListener('click',init,{once:true})
  })
  init()
  const reveal=$('#reveal')
  reveal.onclick=()=>{
   const active=reveal.getAttribute('aria-expanded')!=='true'
   reveal.setAttribute('aria-expanded',String(active));$('.fold').inert=!active;$('.panel').classList.toggle('expanded',active)
  }
  const canvas=$('#jelly')
  canvas.addEventListener('pointermove',e=>{if(study.classList.contains('held')){const svg=$('.meta svg');const b=svg.getBoundingClientRect();animateGlyph(svg,b.left+b.width*e.offsetX/canvas.clientWidth,b.top+b.height*e.offsetY/canvas.clientHeight)}})
  canvas.addEventListener('lostpointercapture',()=>{const s=$('.meta svg');if(s)s._mouse=null})
 }else bindGlyph($('.waiting'))
}
study.addEventListener('pluck',()=>ring(selected,.03))
function aboutPage(){
 $('#aboutpage').innerHTML='<div class="essay"><div class="id">Five Star Rating &nbsp;/&nbsp; Digital Specimen Archive</div><h1>How do you recognise a risk you can’t see?</h1><p>Nine food hygiene issues take shape in glass. A speck breaks the surface. A coil twists out of line. Tendrils reach beyond their point of origin.</p><p>Each form belongs to one of three risk levels. Touch the glass and it behaves like living tissue. Pull a strand, let it go and watch it settle.</p><button class="return" data-go="'+returnMode+'">'+icon('back',20)+'Back to '+(returnMode.startsWith('level')?'level':returnMode==='scope'?'viewfinder':returnMode==='home'?'microscope':returnMode)+'</button></div><div class="key">'+level.map((l,i)=>'<button data-go="level'+(1+i)+'">'+symbol(i)+'<span><small>Level 0'+(i+1)+'</small>'+l+'</span>'+icon('external',20)+'</button>').join('')+'</div>'
 $$('.key button').forEach(el=>bindGlyph(el))
}
function go(to,save=true){
 pendingTap=null;resetHover();turnEpoch++
 const oldGroup=groupNumber
 if(['level1','level2','level3'].includes(to)){groupNumber=+to.slice(-1)-1;to='level'}
 if(to==='level'&&groupNumber<0)groupNumber=0
 const prev=mode
 const id=Number(to)
 if(id>=1&&id<=9){selected=id;to='detail'}
 if(!['home','scope','field','index','level','about','detail'].includes(to))to='home'
 if(prev===to&&to!=='detail'&&oldGroup===groupNumber){if(mode==='field')recenter();return}
 const fromLens=prev==='scope'&&to==='index'&&introActive
 if(prev==='scope')cancelIntro()
 const switching=['field','index','level'].includes(prev)&&['field','index','level'].includes(to)
 if(prev==='home'||prev==='field')indexOrigin=prev
 if(prev==='scope')indexOrigin='scope'
 if(['home','scope','field','index'].includes(prev))returnMode=prev
 if(prev==='home')stopEntry()
 if(prev==='scope'&&to!=='detail')stopOptics()
 if(prev==='detail'&&to==='scope'&&samples[selected-1].live)slot=selected
 if(prev==='level')returnMode='level'+(oldGroup+1)
 pinned=heldSpace=false;toggleLens()
 if(drag)release({});cancelAnimationFrame(raf);raf=0
 jelly?.dispose();jelly=null;study.classList.remove('held');study.innerHTML=''
 if(['field','level','index','scope'].includes(to))showPlates()
 if(['scope','index','level'].includes(to))warmTurns()
 mode=to;locked=mode==='field'?performance.now()+(prev?640:210):0
 document.body.dataset.mode=mode;$('#hint').hidden=true
 study.hidden=mode!=='detail';stage.hidden=!['field','index','level'].includes(mode);$('#tools').hidden=mode!=='field'
 $('#aboutpage').hidden=mode!=='about'
 if(mode==='about')$('#aboutpage').scrollTop=0
 const nav=$('#navigate')
 nav.innerHTML=mode==='index'?(indexOrigin==='scope'?'Viewfinder':indexOrigin==='field'?'Field':'Microscope'):'Index<sup>09</sup>';nav.dataset.go=mode==='index'?indexOrigin:'index'
 $('#entrance').hidden=mode!=='home';$('#ocular').hidden=mode!=='scope'
 const sub=mode==='detail'||mode==='about'
 $('#about').innerHTML=sub?'Close '+icon('close',16):'About '+icon('external',16)
 $('#about').dataset.go=sub?returnMode:'about'
 if(mode==='index'||mode==='level')$('#indexhead').removeAttribute('inert');else $('#indexhead').setAttribute('inert','')
 if(mode==='home')startEntry()
 else if(mode==='scope')startOptics()
 else if(!stage.hidden){
  if(mode==='index')showIndex();if(mode==='level')showLevel()
  samples.forEach(r=>{r.el.querySelector('.disc').tabIndex=mode!=='field'?-1:0})
  place(switching)
  if(fromLens&&!reduced)revealGrid()
  else if(!switching&&!reduced)plates.animate([{opacity:0,transform:'scale(1.06)'},{opacity:1,transform:'none'}],{duration:610,easing:'cubic-bezier(.17,.75,.22,1)'})
 }else if(mode==='detail'){
  const r=samples[selected-1];openStudy(r)
  if(!reduced){
   const [x,y,d]=position(selected-1,returnMode.startsWith('level')?'level':returnMode),b=$('.lens').getBoundingClientRect()
   const start=(prev===returnMode||prev==='level')&&['field','index','level'].includes(prev)?'translate('+(x-b.x-b.width/2)+'px,'+(y-b.y-b.height/2)+'px) scale('+(d/Math.min(b.width,b.height))+')':'translateY(20px) scale(.94)'
   $('.lens').animate([{opacity:.15,transform:start},{opacity:1,transform:'none'}],{duration:700,easing:'cubic-bezier(.18,.8,.17,1)'})
  }
 }else aboutPage()
 document.title='Five Star Rating — '+(mode==='detail'?samples[selected-1].title:mode==='home'?'Digital Specimen Archive':mode==='scope'?'Viewfinder':mode[0].toUpperCase()+mode.slice(1))
 $('#announce').textContent=document.title
 guide.route(mode,fromLens,selected)
 if(save)location.hash=hashFor()
}
document.addEventListener('click',e=>{
 const el=e.target.closest('button')
 if(!el||blockClick)return
 if(e.detail>0)el.blur()
 const a=el.dataset
 if(a.swap)changeSpecimen(+a.swap)
 if(a.go)go(a.go)
 if(a.open&&lensOn()){pinned=heldSpace=false;toggleLens();return}
 if(a.open){
  // WebKit can synthesise a mouse click after a touch pointerup.
  const touch=e.pointerType==='touch'||(e.detail>0&&lastTouch?.id===+a.open&&performance.now()-lastTouch.time<1800)
  lastTouch=null
  if(touch&&!reduced&&['index','level'].includes(mode)){tapInto(samples[+a.open-1]);return}
  ring(+a.open);go(a.open)
 }
 if(a.dir){const next=(selected-1+Number(a.dir)+9)%9+1;ring(next);go(next)}
 if(a.zoom)scale(goal.z+Number(a.zoom)*.15)
 if(a.act){jelly?.command(a.act);if(['wobble','drop'].includes(a.act))ring(selected,.028)}
})
window.addEventListener('hashchange',()=>{
 const h=location.hash.slice(1)||'home'
 if(h!==hashFor())go(h,false)
})
document.addEventListener('keydown',e=>{
 if($('#paths').open)return
 if(e.ctrlKey||e.altKey||e.metaKey||e.target.type==='range'&&e.key!=='Escape')return
 const k=e.key
 if(introActive){
  if(k==='Escape'){go('home',false);return}
  if(['Enter',' ','i','I','ArrowRight'].includes(k)){e.preventDefault();go('index')}
  return
 }
 if(mode==='home'&&k==='Escape'){stopEntry();startEntry();return}
 if(mode==='home'&&['Enter',' '].includes(k)&&!e.target.closest('button')){e.preventDefault();enterScope();return}
 if(mode==='scope'&&(k==='ArrowLeft'||k==='ArrowRight'||k===' '&&!e.target.closest('button'))){e.preventDefault();changeSpecimen(k==='ArrowLeft'?-1:1);return}
 if(mode==='scope'&&['+','=','-','0'].includes(k)){e.preventDefault();setPower(k==='0'?100:power+(k==='-'?-15:15));return}
  if(mode==='field'&&e.code==='Space'&&!e.target.closest('button:focus-visible')){e.preventDefault();heldSpace=true;toggleLens();return}
 if(k==='Escape'&&lensOn()){pinned=heldSpace=false;toggleLens();return}
 if(mode==='level'&&['ArrowLeft','ArrowRight'].includes(k)){go('level'+(1+(groupNumber+(k==='ArrowLeft'?2:1))%3));return}
 if(k==='Escape'){if($('.panel.expanded'))$('#reveal').click();else go(mode==='level'?'index':mode==='index'?indexOrigin:mode==='scope'||mode==='field'?'home':returnMode);return}
 if(k.toLowerCase()==='i')go(mode==='index'?indexOrigin:'index')
 if(/^[1-9]$/.test(k))go(k)
 if(mode==='detail'){
  if(k==='ArrowLeft'||k==='ArrowRight')go((selected-1+(k==='ArrowRight'?1:8))%9+1)
  if(k==='0')jelly?.command('reset-jelly')
  if(['+','=','-'].includes(k))jelly?.command(k==='-'?'minus':'plus')
 }else if(mode==='field'){
  if(k==='0'||k==='Home')recenter()
  if(['+','=','-'].includes(k))scale(goal.z+(k==='-'?-.15:.15))
  if(k.startsWith('Arrow')){e.preventDefault();seek(goal.x+(k==='ArrowRight'?120:k==='ArrowLeft'?-120:0),goal.y+(k==='ArrowDown'?120:k==='ArrowUp'?-120:0))}
 }
})
window.addEventListener('resize',()=>{if(mode==='index')showIndex();if(mode==='level')showLevel();if(!stage.hidden){constrain();place()}})
/*INIT*/

let groupNumber=0,heldSpace=false,pinned=false
const hashFor=()=>mode==='detail'?'0'+selected:mode==='level'?'level'+(groupNumber+1):mode
function showLevel(){
 const k=groupNumber
 const l=mobileRows(true)
 $('#indexhead').style.cssText='--top:'+l.top+'px;--lead:'+l.heading+'px;--stride:'+l.row+'px;--dish:'+l.diameter+'px'
 $('#indexhead').innerHTML='<div class="leveltop">'+symbol(k)+'<h1><span class="id">0'+(k+1)+'</span>'+level[k]+'</h1><p>'+notes[k]+'</p></div><div class="levelnames">'+samples.slice(k*3,k*3+3).map(r=>'<button data-open="'+r.id+'"><span class="id">'+r.num+'</span>'+r.title+icon('external')+'</button>').join('')+'</div><div class="levelbottom"><button data-go="index">'+icon('back')+'All levels</button><button data-go="level'+((k+1)%3+1)+'">'+level[(k+1)%3]+icon('right')+'</button></div>'
 bindGlyph($('.leveltop'))
}
const loupe=$('#loupe'), lensBtn=$('#view-glass'),ctx=$('#loupe canvas').getContext('2d')
const lensOn=()=>mode==='field'&&(heldSpace||pinned)
let pointer=[innerWidth*.33,innerHeight*.54],magnifying=0
function toggleLens(){
 const on=lensOn()
 lensBtn.setAttribute('aria-pressed',String(on));loupe.hidden=!on;document.body.classList.toggle('zoomglass',on)
 if(on)paintLens()
}
function paintLens(){
 if(magnifying)return
 magnifying=requestAnimationFrame(()=>{
  magnifying=0;if(!lensOn())return
  const [x,y]=pointer,w=loupe.offsetWidth,ratio=680/w*2.5
  loupe.style.transform='translate3d('+(x-w/2)+'px,'+(y-w/2)+'px,0)'
  ctx.clearRect(0,0,680,680)
  let focus=null
  samples.forEach((r,i)=>{
   const [a,b,d]=position(i),dist=Math.hypot(a-x,b-y)
   if(dist>d*.5+w*.22)return
   const img=r.el.querySelector('img')
   if(!img.naturalWidth)return
   ctx.drawImage(img,340+(a-x-d/2)*ratio,340+(b-y-d/2)*ratio,d*ratio,d*ratio)
   if(!r.live){
    const svg=r.el.querySelector('.symbol'),factor=d*ratio*.28/102
    ctx.save();ctx.translate(340+(a-x)*ratio,340+(b-y)*ratio);ctx.scale(factor,factor);ctx.globalAlpha=.58
    ctx.fillStyle=ctx.strokeStyle='#444946';ctx.lineWidth=2;ctx.lineJoin='round'
    const stroke=svg.querySelector('path')
    if(stroke)ctx.stroke(new Path2D(stroke.getAttribute('d')))
    else for(const dot of svg.querySelectorAll('circle')){
     ctx.beginPath();ctx.arc(+dot.getAttribute('cx'),+dot.getAttribute('cy'),+dot.getAttribute('r'),0,tau);ctx.fill()
    }
    ctx.restore()
   }
   if(dist<d*.5)focus=r
  })
  ctx.canvas.classList.toggle('violet',focus?.id===7)
  loupe.querySelector('span').textContent=(focus?'Nº '+focus.num+'  /  ':'')+'2.5×'
 })
}
stage.addEventListener('pointermove',e=>{pointer=[e.clientX,e.clientY];if(lensOn())paintLens()})
lensBtn.onclick=()=>{pinned=!pinned;if(pinned)pointer=[innerWidth*.32,innerHeight*.55];toggleLens();if(pinned)hint('Move to inspect  ·  Esc to close')}
window.addEventListener('keyup',e=>{if(e.code==='Space'){heldSpace=false;toggleLens()}})
window.addEventListener('blur',()=>{heldSpace=false;toggleLens()})
// The entrance and the microscope view share a focal point, independent of the archive grid.
let indexOrigin='home',instrument=null,unavailable=false,flight=0,anim=0,slot=5,power=100
let introActive=false,introMotion=null,introTimer=0,arrivalTimer=0
let gaze=[0,0],aim=[0,0],entering=false,slideAnimation=null
const door=$('#entrance'),optic=$('#ocular'),scopeBtn=$('#enter-scope'),darkness=$('#shutter')
const slide=$('#slide'),focusControl=$('#focus'),available=samples.filter(r=>r.live)

function drawScope(t=0){
 const eye=instrument?.render(t,...gaze)
 const macro=clamp((t-.742)/.102,0,1)
 $('#instrument').style.filter=macro?'blur('+(macro*macro*10)+'px)':''
 if(eye&&t===0){
  door.style.setProperty('--eye-x',eye[0]+'px')
  door.style.setProperty('--eye-y',eye[1]+'px')
 }
}
function startEntry(){
 const poster=$('#backup-optic')
 if(!poster.src)poster.src=asset('Instrument.png')
 if(!poster.complete){poster.onload=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{if(mode==='home'&&!entering)startEntry()}));return}
 if(!instrument&&!unavailable){
  try{instrument=createInstrument($('#instrument'),poster);drawScope()
   requestAnimationFrame(()=>{if(instrument)poster.hidden=true})}
  catch(e){unavailable=true;instrument=null;$('#instrument').hidden=true}
 }else drawScope()
}
function stopEntry(){
 cancelAnimationFrame(flight);cancelAnimationFrame(anim);flight=anim=0;entering=false
 door.classList.remove('approach');darkness.hidden=true;darkness.style.opacity=0
 $('#backup-optic').style.transform='';$('#backup-optic').style.filter=''
}
function parallax(){
 anim=0
 if(entering||mode!=='home'||!instrument||reduced)return
 gaze=gaze.map((g,i)=>g+(aim[i]-g)*.114);drawScope()
 if(gaze.some((g,i)=>Math.abs(g-aim[i])>.003))anim=requestAnimationFrame(parallax)
}
door.onpointermove=e=>{if(e.pointerType==='touch')return;aim=[2*e.clientX/innerWidth-1,2*e.clientY/innerHeight-1];if(!anim&&!entering)anim=requestAnimationFrame(parallax)}
window.addEventListener('resize',()=>{if(mode==='home'&&!entering)drawScope()})
function enterScope(){
 if(entering||mode!=='home')return
 showPlates()
 ring(1,.018)
 if(reduced){beginIntro();return}
 entering=true;warmTurns();door.classList.add('approach');darkness.hidden=false
 const start=performance.now()
 function approach(now){
  const p=clamp((now-start)/2350,0,1)
  const t=.914*p*p*(3-2*p)
  if(instrument)drawScope(t)
  else{
   const still=$('#backup-optic')
   still.style.transform='scale('+Math.pow(8,t)+')'
   still.style.filter='blur('+(clamp((t-.32)/.4,0,1)*1.8)+'px)'
  }
  const shade=instrument?clamp((t-.758)/.132,0,1):clamp((t-.45)/.34,0,1)
  darkness.style.opacity=shade*shade*(3-2*shade)
  if(p<1){flight=requestAnimationFrame(approach);return}
  beginIntro()
  darkness.hidden=false
  darkness.animate([{opacity:1},{opacity:0}],{duration:650,easing:'ease-out'}).onfinish=()=>{if(!entering)darkness.hidden=true}
 }
 flight=requestAnimationFrame(approach)
}
scopeBtn.onclick=enterScope
const measure=$('#reticle')
measure.innerHTML=seq(4,j=>'<g transform="rotate('+(j*90)+' 300 300)">'+seq(17,i=>'<path d="M300 3v'+(i===8?17:i%4===0?10:4)+'" transform="rotate('+((i-8)*1.15)+' 300 300)" stroke-width="'+(i===8?1.45:.8)+'"/>')+'</g>')
function beginIntro(){
 slot=5;setPower(100);slide.style.removeProperty('--mx');slide.style.removeProperty('--my')
 introActive=true;document.body.classList.add('intro-lens')
 // This is a transition between the microscope and the index, not a history stop.
 go('scope',false)
 $('#exchange').setAttribute('aria-label','Continue to the specimen index')
 introTimer=setTimeout(moveLens,reduced?2600:2400)
}
function cancelIntro(){
 if(!introActive)return
 introActive=false;clearTimeout(introTimer)
 introMotion?.cancel();introMotion=null
 document.body.classList.remove('intro-lens')
}
function moveLens(){
 if(!introActive||introMotion)return
 clearTimeout(introTimer)
 if(reduced){go('index');return}
 const lens=$('.objective')
 const start=lens.getBoundingClientRect()
 // Read the very same centre and diameter used by place(), including on resize.
 const [cx,cy,diameter]=position(slot-1,'index')
 const X=cx-start.left-start.width/2,Y=cy-start.top-start.height/2
 const finalSize=diameter/start.width
 const frames=[]
 const ease=t=>t*t*t*(10+t*(6*t-15))
 for(let i=0;i<=72;i++){
  const u=i/72,travel=ease(clamp((u-.155)/.845,0,1))
  const radius=1-(1-finalSize)*(.57*ease(clamp(u/.79,0,1))+.43*travel)
  const ring=1-ease(clamp((u-.27)/.63,0,1))
  frames.push({offset:u,'--optic-ring':String(ring),transform:'translate(-50%,-50%) translate3d('+(X*travel)+'px,'+(Y*travel)+'px,0) scale('+radius+')'})
 }
 introMotion=lens.animate(frames,{duration:1430,fill:'both',easing:'linear'})
 introMotion.onfinish=()=>{if(introActive&&mode==='scope')go('index')}
}
function revealGrid(){
 clearTimeout(arrivalTimer)
 document.body.classList.add('lens-arrival')

 const lift=(el,delay,y=9,duration=570)=>{
  el.animate([{opacity:0,translate:'0 '+y+'px'},{opacity:1,translate:'0 0'}],{duration,delay,easing:'cubic-bezier(.2,.76,.24,1)',fill:'backwards'})
 }
 lift($('header nav'),105,0)
 $$('.column').forEach((col,k)=>{
  const distance=Math.abs(k-1)
  lift(col,distance*85,0,390)
  lift(col.querySelector('.legend'),distance*85)
  lift(col.querySelector('p'),40+distance*85)
  col.querySelectorAll('.index-row').forEach((row,j)=>{
   const delay=55+distance*88+j*90
   lift(row,delay)
   // The landing dish is already visible. Keep it steady while its neighbours emerge.
   if(k*3+j!==slot-1)lift(samples[k*3+j].el,delay)
  })
 })
 arrivalTimer=setTimeout(()=>document.body.classList.remove('lens-arrival'),1050)
}
window.addEventListener('resize',()=>{if(introActive&&introMotion)go('index')})
function startOptics(){
 renderSlide(0)
 if(introActive){
  if(!reduced)$('.objective').animate([{opacity:.22,filter:'blur(12px)'},{opacity:1,filter:'blur(0)'}],{duration:740,easing:'ease-out'})
  return
 }
 if(!reduced)optic.animate([{opacity:0,filter:'blur(13px)',transform:'scale(.93)'},{opacity:1,filter:'blur(0)',transform:'scale(1)'}],{duration:800,easing:'cubic-bezier(.22,.66,.21,1)'})
}
function stopOptics(){slideAnimation?.cancel();slideAnimation=null}
function setPower(n){
 power=clamp(Math.round(n),100,245)
 focusControl.value=power;$('#optical-power').textContent=(power/100).toFixed(1)+'×'
 optic.style.setProperty('--power',power/100)
 focusControl.style.setProperty('--at',((power-100)/1.45)+'%')
}
function renderSlide(direction){
 const r=samples[slot-1]
 const caption=$('#caption')
 if(slide.firstElementChild&&direction&&!reduced){
  const old=slide.firstElementChild
  old.animate([{opacity:1,transform:'none'},{opacity:0,filter:'blur(7px)',transform:'translateX('+(-direction*55)+'%)'}],{duration:370,fill:'forwards'}).onfinish=()=>old.remove()
 }else slide.replaceChildren()
 const tray=document.createElement('span');tray.className='carrier'
 tray.innerHTML='<img class="'+(r.id===7?'violet':'')+'" draggable="false" alt="'+r.title+'" src="'+asset(r.image+'.png')+'">'
 slide.prepend(tray);tray.style.setProperty('--fill',r.id===5?'1.48':'.985')
 caption.innerHTML='<div class="spec-id"><span>Nº '+r.num+'</span>'+symbol(r.k)+'</div><h1>'+r.title+'</h1><div class="spec-level">Level 0'+(r.k+1)+' &nbsp;/&nbsp; '+level[r.k]+'</div><button id="open-work" data-open="'+r.id+'">Interact with glass '+icon('external',16)+'</button>'
 bindGlyph(caption)
 $('#exchange').setAttribute('aria-label',r.title+' · Click to switch specimen')
 if(direction&&!reduced){
  tray.animate([{opacity:0,transform:'translateX('+direction*54+'%)',filter:'blur(10px)'},{opacity:1,transform:'translateX(0%)',filter:'blur(0)'}],{duration:660,easing:'cubic-bezier(.22,.72,.2,1)'})
  caption.animate([{opacity:.1,translate:'0 8px'},{opacity:1,translate:'0 0'}],{duration:520})
 }
 setPower(power)
}
function changeSpecimen(direction){
 if(mode!=='scope')return
 const i=available.findIndex(r=>r.id===slot)
 slot=available[(i+direction+available.length)%available.length].id
 ring(slot,.024);renderSlide(direction)
}
const exchange=$('#exchange')
let scopeTouch=null,suppressTap=false
const gapBetween=ts=>Math.hypot(ts[1].clientX-ts[0].clientX,ts[1].clientY-ts[0].clientY)
exchange.addEventListener('touchstart',e=>{
 if(introActive)return
 if(e.touches.length===1){suppressTap=false;scopeTouch={x:e.touches[0].clientX,y:e.touches[0].clientY}}
 if(e.touches.length===2){suppressTap=true;scopeTouch={span:Math.max(1,gapBetween(e.touches)),power}}
},{passive:true})
exchange.addEventListener('touchmove',e=>{
 if(!scopeTouch||introActive)return
 if(e.cancelable)e.preventDefault()
 if(scopeTouch.span&&e.touches.length===2)setPower(scopeTouch.power*gapBetween(e.touches)/scopeTouch.span)
},{passive:false})
exchange.addEventListener('touchend',e=>{
 if(scopeTouch&&!scopeTouch.span&&!introActive){
  const dx=e.changedTouches[0].clientX-scopeTouch.x,dy=e.changedTouches[0].clientY-scopeTouch.y
  if(Math.abs(dx)>32&&Math.abs(dx)>Math.abs(dy)){suppressTap=true;changeSpecimen(dx<0?1:-1)}
 }
 scopeTouch=null
})
exchange.addEventListener('touchcancel',()=>{scopeTouch=null;suppressTap=false})
exchange.onclick=e=>{if(suppressTap&&e.detail){suppressTap=false;return}introActive?moveLens():changeSpecimen(1)}
$('#exchange').onpointermove=e=>{
 if(introActive||e.pointerType==='touch')return
 const b=e.currentTarget.getBoundingClientRect()
 const shift=(power/100-1)*38+2
 slide.style.setProperty('--mx',((.5-(e.clientX-b.x)/b.width)*shift*2)+'%')
 slide.style.setProperty('--my',((.5-(e.clientY-b.y)/b.height)*shift*2)+'%')
}
$('#exchange').onpointerleave=()=>{slide.style.setProperty('--mx','0%');slide.style.setProperty('--my','0%')}
focusControl.oninput=e=>setPower(e.target.value)
optic.addEventListener('wheel',e=>{e.preventDefault();if(introActive)return;setPower(power-clamp(e.deltaY*(e.deltaMode?14:1)*.15,-22,22))},{passive:false})
go(location.hash.slice(1)||'home',false)

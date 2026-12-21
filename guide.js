// Only a fresh microscope entry starts the demonstration. Direct links remain interactive.
const guide=(()=>{
 const label=document.createElement('div'),point=document.createElement('div')
 label.id='guide';point.id='guide-point';point.hidden=label.hidden=true
 label.innerHTML='<span role="status" aria-live="polite"></span><button type="button">Skip</button>'
 document.body.append(label,point)
 const text=label.firstChild,skip=label.lastChild
 const paths=document.querySelector('#paths')
 let state='',timer,frame,driver
 function say(msg,canSkip=true){
  label.hidden=false;text.textContent=msg;skip.hidden=!canSkip
  label.dataset.step=state
  const note=document.querySelector('.touch-note')
  label.style.setProperty('--guide-y',note?.offsetHeight?note.getBoundingClientRect().bottom-10+'px':'85%')
 }
 function stop(){
  if(state==='opening')pendingTap=null
  clearTimeout(timer);cancelAnimationFrame(frame);paths.close()
  driver?.end();driver=null
  point.hidden=label.hidden=true;point.className=""
  document.body.classList.remove('guiding')
  document.querySelectorAll('.demo-target').forEach(el=>el.classList.remove('demo-target'))
  state=''
 }

 function animate(ms,draw,done){
  const start=performance.now()
  function tick(now){
   const t=Math.min(1,Math.max(0,(now-start)/ms))
   draw(t*t*(3-2*t))
   if(t<1)frame=requestAnimationFrame(tick)
   else done()
  }
  frame=requestAnimationFrame(tick)
 }
 function cursor(x,y){
  point.hidden=false;point.className='glass-demo'
  point.style.left=x+'px';point.style.top=y+'px'
 }
 function glide(destination,done){
  const x=parseFloat(point.style.left),y=parseFloat(point.style.top)
  animate(reduced?60:460,t=>{
   const [u,v]=destination()
   cursor(x+(u-x)*t,y+(v-y)*t)
  },done)
 }
 function press(el,done){
  const x=point.hidden?innerWidth*.56:parseFloat(point.style.left)
  const y=point.hidden?innerHeight*.67:parseFloat(point.style.top)
  el.classList.add('demo-target')
  animate(reduced?60:850,t=>{
   const r=el.getBoundingClientRect()
   cursor(x+(r.left+r.width*.5-x)*t,y+(r.top+r.height*.5-y)*t)
  },()=>{
   point.classList.add('press')
   timer=setTimeout(()=>{
    point.classList.remove('press')
    el.classList.remove('demo-target')
    done()
   },420)
  })
 }
 function handoff(){
  stop()
  if(mode==='detail')go('index')
  if(mode!=='index')return
  state='turn';say("It's your turn",false)
  timer=setTimeout(stop,3000)
 }
 function finish(){
  const nav=document.querySelector('#navigate')
  say('Index   ·   Back to all nine specimens')
  press(nav,()=>{state='returning';nav.click()})
 }
 skip.onclick=handoff
 function interrupt(e){
  if(!state||label.contains(e.target)||state==='lens'||paths.open)return
  if(e.type==='keydown'&&e.key==='Escape'&&state==='demo'){
   e.preventDefault();e.stopImmediatePropagation();handoff();return
  }
  if(e.type==='keydown'&&e.key==='Tab')return
  stop()
 }
 for(const event of ['pointerdown','wheel','keydown'])window.addEventListener(event,interrupt,true)
 function route(mode,fromLens,id){
  if(mode==='index'&&state==='returning'){handoff();return}
  if(mode==='detail'&&id===5&&state==='opening'){
   state='loading';document.body.classList.add('guiding')
   say('05  /  Information Failure')
   timer=setTimeout(stop,15000)
   return
  }
  stop()
  if(mode==='scope'&&introActive){
   state='lens';say('Nine glass specimens. Nine food hygiene issues.',false)
   loadModel(5).catch(()=>{})
  }else if(mode==='index'&&fromLens){
   state='choice'
   timer=setTimeout(()=>paths.showModal(),reduced?0:900)
  }
 }
 function ready(api){
  if(state!=='loading')return
  clearTimeout(timer)
  driver=api;state='demo'
  const canvas=document.querySelector('#jelly')
  const moves=[[-.04,-.028,-.14,-.17],[.14,-.04,.16,.10],[-.17,.02,-.12,.13],[.04,0,.07,-.19],[.04,0,.07,-.19]]
  function onGlass(x,y){
   const r=canvas.getBoundingClientRect()
   return [r.left+(.5+x)*r.width,r.top+(.5+y)*r.height]
  }
  function slider(id,to,msg,next){
   const input=document.querySelector('#'+id),from=Number(input.value)
   const aside=input.closest('aside')
   const gap=input.getBoundingClientRect().bottom-aside.getBoundingClientRect().bottom
   if(gap>0)aside.scrollTop+=gap+10
   say(msg)
   function move(t){
    const v=Math.round(from+(to-from)*t)
    input.value=v
    input.dispatchEvent(new Event('input',{bubbles:true}))
    cursor(...thumb())
   }
   function thumb(){
    const r=input.getBoundingClientRect()
    return [r.left+8+(r.width-16)*(input.value-input.min)/(input.max-input.min),r.top+r.height/2]
   }
   glide(thumb,()=>{
    point.classList.add('press')
    timer=setTimeout(()=>animate(950,move,()=>{timer=setTimeout(next,420)}),230)
   })
  }
  function drag(i){
   if(i===moves.length){
    slider('jelly-magnify',270,'Magnification   ·   Zoom in',()=>
     slider('jelly-magnify',170,'Magnification   ·   Zoom out',()=>action(0)))
    return
   }
   const [cx,cy,dx,dy]=moves[i]
   glide(()=>onGlass(cx,cy),()=>stretch(i,cx,cy,dx,dy))
  }
  function stretch(i,cx,cy,dx,dy){
   const start=api.grab(cx,cy)
   if(!start){drag(i+1);return}
   const [x,y]=start
   say('Drag & release   ·   '+(i+1)+' / 5')
   cursor(...onGlass(x,y));point.classList.add('press')
   let elapsed=0,prev
   function tick(now){
    elapsed+=prev?Math.min(now-prev,60):0;prev=now
    const t=Math.max(0,Math.min(1,(elapsed-190)/570)),s=t*t*(3-2*t)
    const [u,v]=api.pull(dx*s,dy*s)
    cursor(...onGlass(x+u,y+v))
    if(elapsed<860){frame=requestAnimationFrame(tick);return}
    api.end()
    timer=setTimeout(()=>{
     if(i===2){
      const reveal=document.querySelector('#reveal')
      say('Open interaction controls')
      press(reveal,()=>{
       reveal.click()
       timer=setTimeout(()=>slider('softness',15,'Jelly softness   ·   Firm',()=>drag(3)),550)
      })
     }else if(i===3)slider('softness',100,'Jelly softness   ·   Soft',()=>drag(4))
     else drag(i+1)
    },440)
   }
   frame=requestAnimationFrame(tick)
  }
  function action(i){
   const [key,msg,duration]=[
    ['wobble','Wobble   ·   Bend and hold',2050],
    ['drop','Drop   ·   Set the glass down',1550],
    ['reset-jelly','Reset   ·   Restore the original shape',1150]
   ][i]
   const target=document.querySelector('[data-act="'+key+'"]')
   say(msg)
   press(target,()=>{
    target.classList.add('demo-target')
    target.click()
    timer=setTimeout(()=>{
     target.classList.remove('demo-target')
     if(i===2)finish();else action(i+1)
    },duration)
   })
  }
  timer=setTimeout(()=>drag(0),880)
 }
 document.querySelector('#demo-start').onclick=()=>{
  const r=document.querySelector('#demo-start').getBoundingClientRect()
  cursor(r.left+r.width/2,r.top+r.height/2)
  paths.close()
  state='grid'
  say('Three risk levels. Let’s try specimen 05.')
  document.querySelector('.index-row[data-open="5"]').classList.add('demo-target')
  const disc=document.querySelector('.disc[data-open="5"]')
  timer=setTimeout(()=>press(disc,()=>{
   state='opening'
   disc.dispatchEvent(new PointerEvent('click',{bubbles:true,pointerType:'touch'}))
  }),420)
 }
 document.querySelector('#free-start').onclick=stop
 paths.oncancel=stop
 return {route,ready}
})()

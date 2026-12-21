// Body-space lattice and surface from the original Blender spiral.
function makeSpiralBody(encoded,spire=false,model=null){
 const raw=Uint8Array.from(atob(encoded),v=>v.charCodeAt(0)),[nv,ni]=new Uint32Array(raw.buffer,0,2)
 const base=Float32Array.from(new Int16Array(raw.buffer,8,nv*3),a=>a/60000)
 const faces=new Uint16Array(raw.buffer,8+nv*6,ni),pos=new Float32Array(nv*3)
 const [nx,ny,nz]=model?model.dims:spire?[17,17,11]:[15,13,9],xy=nx*ny,count=xy*nz
 const pigment=model?Float32Array.from(raw.subarray(8+nv*6+ni*2),v=>v/255):null
 const rest=new Float32Array(count*3),shift=new Float32Array(count*3),vel=new Float32Array(count*3)
 const seed=new Uint16Array(nv),frac=new Float32Array(nv*3),weights=new Float32Array(count)
 const ids=[],cen=model?model.cen:spire ? .2053 : .127,ox=(nx-1)/2,oy=(ny-1)/2,oz=(nz-1)/2
 for(let n=0;n<count;n++){
  const j=n*3,x=n%nx,y=Math.floor(n/nx)%ny,z=Math.floor(n/xy)
  rest[j]=(x-ox)/22;rest[j+1]=(y-oy)/22;rest[j+2]=(z-oz)/22
  if(x>0)ids.push(j,j-3)
  if(y>0)ids.push(j,j-nx*3)
  if(z>0)ids.push(j,j-xy*3)
 }
 const edges=Uint16Array.from(ids)
 for(let n=0;n<nv;n++){
  const j=3*n,x=base[j]*22+ox,y=base[j+1]*22+oy,z=(base[j+2]-cen)*22+oz
  seed[n]=3*(Math.floor(x)+nx*Math.floor(y)+xy*Math.floor(z))
  frac[j]=x%1;frac[j+1]=y%1;frac[j+2]=z%1
 }
 // Same 70.56 mm horizontal camera and 44-degree pitch as the fixed glass rim.
 const A=44*Math.PI/180,B=(model?model.yaw:spire?18:9)*Math.PI/180,ca=Math.cos(A),sa=Math.sin(A),cb=Math.cos(B),sb=Math.sin(B)
 const eye=[cb,-sb,0,ca*sb,ca*cb,-sa,sa*sb,sa*cb,ca],ground=new Float32Array(nv*3)
 const initialZ=.127*1.115+.0281-.073,initialY=model?model.y:spire ? .093 : .064,cam=1.96
 let support=.13633
 let rot=eye.slice(),soft=.65,zoom=1,goal=1,grab=null,lift=0,vLift=0,dropTime=0,squish=0,vSquish=0
 // A small picking footprint drives an elastic volume. Integrate the regularized
 // Kelvinlet in a moving frame so even a long pull cannot fold a cell over.
 let anchor=null,lighting=0
 const handle=new Float32Array(3),speed=new Float32Array(3)
 function drive(dt){
  const wanted=grab||pose!==base||dropTime>0||rot[0]!==eye[0]||rot[4]!==eye[4]?1:0
  lighting+=(wanted-lighting)*(1-Math.exp(-dt*(wanted?21:9)))
  if(Math.abs(lighting-wanted)<.001)lighting=wanted
  if(!anchor)return Math.abs(lighting-wanted)
  const length=grab?Math.sqrt(grab.x*grab.x+grab.y*grab.y):0
  const dz=grab ? .014+.122*Math.tanh(length*6.3) : 0
  const f=1-(anchor[2]+dz+lift*ca)/cam
  const k=grab?1480-390*soft:390-235*soft
  const drag=(grab?1.66:1.04-.46*soft)*Math.sqrt(k)
  let activity=0
  for(let i=0;i<3;i++){
   const goal=!grab?0:i===2?dz:(i===0?grab.x:grab.y)*f-anchor[i]*(dz+lift*ca)/(cam-anchor[2])+(i===1?lift*sa:0)
   speed[i]+=((goal-handle[i])*k-speed[i]*drag)*dt
   handle[i]+=speed[i]*dt
   activity=Math.max(activity,Math.abs(speed[i]),Math.abs(handle[i])*12)
  }
  if(!grab&&activity<.0007){anchor=null;handle.fill(0);speed.fill(0);return 0}
  return activity
 }
 function deformGrip(sz,oy,oz){
  if(!anchor)return
  const ax=anchor[0],ay=anchor[1]-oy,az=anchor[2]-oz
  const radius=(.061+.016*soft)*Math.sqrt(sz),r2=radius*radius
  const [dx,dy,dz]=handle,d=Math.sqrt(dx*dx+dy*dy+dz*dz)
  const steps=Math.max(1,Math.ceil(d/(.42*radius)))
  const hx=dx/steps,hy=dy/steps,hz=dz/steps
  for(let j=0;j<pos.length;j+=3){
   let x=pos[j]-ax,y=pos[j+1]-ay,z=pos[j+2]-az
   for(let s=0;s<steps;s++){
    const inv=1/(x*x+y*y+z*z+r2)
    const g=radius*Math.sqrt(inv),a=g*(.5+.5*r2*inv)-1,b=.5*g*inv*(x*hx+y*hy+z*hz)
    // Midpoint integration retains the lifted cross-section on both sides.
    const X=x+.5*(a*hx+b*x),Y=y+.5*(a*hy+b*y),Z=z+.5*(a*hz+b*z)
    const q=1/(X*X+Y*Y+Z*Z+r2),h=radius*Math.sqrt(q)
    const u=h*(.5+.5*r2*q)-1,v=.5*h*q*(X*hx+Y*hy+Z*hz)
    x+=u*hx+v*X;y+=u*hy+v*Y;z+=u*hz+v*Z
   }
   pos[j]=ax+dx+x;pos[j+1]=ay+dy+y;pos[j+2]=az+dz+z
  }
 }

 function orbit(dx,dy){
  const a=dx*5.6,b=dy*5.6,c=Math.cos(a),s=Math.sin(a),u=Math.cos(b),v=Math.sin(b)
  for(let k=0;k<3;k++){
   const x=rot[k],y=rot[k+3],z=rot[k+6],q=-s*x+c*z
   rot[k]=c*x+s*z;rot[k+3]=u*y+v*q;rot[k+6]=-v*y+u*q
  }
 }
 function update(){
  advancePose()
  const a=nx*3,b=xy*3,sz=zoom*(model?model.scale:spire ? .82 : 1.115)
  const ux=-sa*rot[3]+ca*rot[6],uy=-sa*rot[4]+ca*rot[7],uz=-sa*rot[5]+ca*rot[8]
  let bottom=0
  for(let j=0;j<base.length;j+=3)bottom=Math.min(bottom,ux*pose[j]+uy*pose[j+1]+uz*(pose[j+2]-cen))
  support=-bottom
  const rise=spire||model?sz*support-.055+lift:initialZ+sz*support-.13633*1.115+lift
  const offsetY=initialY*ca-rise*sa,offsetZ=initialY*sa+rise*ca
  for(let i=0,j=0;i<nv;i++,j+=3){
   let x=pose[j],y=pose[j+1],z=pose[j+2]-cen
   const fx=frac[j],fy=frac[j+1],fz=frac[j+2]
   for(let k=0;k<3;k++){
    const p=seed[i]+k,q=p+b
    const lo=(shift[p]*(1-fx)+shift[p+3]*fx)*(1-fy)+(shift[p+a]*(1-fx)+shift[p+a+3]*fx)*fy
    const hi=(shift[q]*(1-fx)+shift[q+3]*fx)*(1-fy)+(shift[q+a]*(1-fx)+shift[q+a+3]*fx)*fy
    const r=3*k
    pos[j+k]=sz*(rot[r]*x+rot[r+1]*y+rot[r+2]*z)+lo*(1-fz)+hi*fz
   }
  }
  if(anchor)deformGrip(sz,offsetY+lift*sa,offsetZ-lift*ca)
  for(let j=0;j<pos.length;j+=3){
   let X=pos[j]*(1+squish*.47)
   let Y=pos[j+1]+offsetY,Z=pos[j+2]+offsetZ
   let floorY=ca*Y+sa*Z
   let height=Math.max(0,(-sa*Y+ca*Z+.055)*(1-squish))
   const rho=Math.hypot(X,floorY)
   if(rho>.407){const limit=(.407+.037*Math.tanh((rho-.407)/.037))/rho;X*=limit;floorY*=limit}
   // Feather the limits of the display volume at the top and sides of the
   // dish. At high softness a second impulse can otherwise cross the canvas.
   if(pose!==base||anchor){
    const depth=cam-sa*floorY
    const projected=(sa*(height-.055)-ca*floorY)*cam/(depth-ca*(height-.055))
    if(projected>.345){
     const top=.345+.075*Math.tanh((projected-.345)/.075)
     height=Math.max(0,.055+(top*depth+ca*floorY*cam)/(sa*cam+top*ca))
    }
    const plane=(depth-ca*(height-.055))/cam
    const side=Math.abs(X)/plane
    if(side>.427)X=Math.sign(X)*plane*(.427+.052*Math.tanh((side-.427)/.052))
   }
   Y=ca*floorY-sa*(height-.055);Z=sa*floorY+ca*(height-.055)
   const persp=cam/(cam-Z)
   pos[j]=X*persp;pos[j+1]=Y*persp;pos[j+2]=Z
   const shadowY=floorY+(spire||model ? .095 : .26)*height,shadowScale=cam/(cam-sa*shadowY+ca*.055)
   ground[j]=(X+(spire||model ? .045 : .11)*height)*shadowScale;ground[j+1]=(ca*shadowY+sa*.055)*shadowScale;ground[j+2]=height
  }
 }
 function pick(x,y){
  let best=-Infinity,point=null
  for(let t=0;t<ni;t+=3){
   const a=faces[t]*3,b=faces[t+1]*3,c=faces[t+2]*3,ax=pos[a],ay=pos[a+1]
   if((x<ax&&x<pos[b]&&x<pos[c])||(x>ax&&x>pos[b]&&x>pos[c])||
      (y<ay&&y<pos[b+1]&&y<pos[c+1])||(y>ay&&y>pos[b+1]&&y>pos[c+1]))continue
   const bx=pos[b]-ax,by=pos[b+1]-ay,cx=pos[c]-ax,cy=pos[c+1]-ay,det=bx*cy-cx*by
   if(Math.abs(det)<1e-11)continue
   const h=((x-ax)*cy-(y-ay)*cx)/det,g=((y-ay)*bx-(x-ax)*by)/det,m=1-h-g
   if(h<0||g<0||m<0)continue
   const depth=pos[a+2]*m+pos[b+2]*h+pos[c+2]*g
   if(depth>best){
    best=depth
    point=[0,1,2].map(k=>base[a+k]*m+base[b+k]*h+base[c+k]*g)
    point[2]-=cen
    point.hit=[x*(1-depth/cam),y*(1-depth/cam),depth]
   }
  }
  return point
 }
 function catchAt(point){
  grab={x:0,y:0};dropTime=0;vLift=0
  anchor=point.hit?point.hit.slice():[0,0,0]
  anchor[1]+=sa*lift;anchor[2]-=ca*lift
  handle.fill(0);speed.fill(0)
  for(let i=0;i<count;i++){
   const j=i*3,x=rest[j]-point[0],y=rest[j+1]-point[1],z=rest[j+2]-point[2]
   weights[i]=Math.exp(-(x*x+y*y+z*z*.86)/(.00165+.0016*soft))
   vel[j+1]+=.32*weights[i];vel[j+2]-=.4*weights[i]
  }
 }
 function pull(dx,dy){
  if(!grab)return
  const r=Math.hypot(dx,dy),reach=.12+.32*soft
  const factor=r?reach*Math.tanh(r/reach)/r:1
  grab.x=dx*factor;grab.y=dy*factor;return [grab.x,grab.y]
 }
 function release(tap=false){
  if(grab&&tap){
   for(let n=0;n<count;n++){
    const j=n*3,f=weights[n]*(1.2+.9*soft)
    vel[j+1]+=f;vel[j]+=f*Math.sin(rest[j+1]*28)*.45;vel[j+2]-=f*.67
   }
   vSquish+=1.15
  }
  grab=null
 }
 // The pose is a new rest surface in object space. The original mesh remains
 // the coordinate system for picking, texture sampling and local elasticity.
 let pose=base,fromPose=null,toPose=null,poseTime=0,poseLength=0,poseNumber=0
 const reduceMotion=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
 let halfX=0,halfY=0
 for(let j=0;j<base.length;j+=3){
  halfX=Math.max(halfX,Math.abs(base[j]))
  halfY=Math.max(halfY,Math.abs(base[j+1]))
 }
 function wobble(){
  const phase=(poseNumber++%5)*Math.PI*.8+.18
  const strength=.72+.43*soft
  const shape=new Float32Array(base.length)
  // Bend along the length of the specimen and twist its cross sections.
  // Rebuild from the original every time, even for rapid repeated presses.
  for(let j=0;j<base.length;j+=3){
   const x=base[j],y=base[j+1],z=base[j+2]-cen
   const u=x/halfX,v=y/halfY
   // Compose a roll and a bend in three dimensions. Keep each local
   // cross-section round, especially at the tight turns of the spiral.
   const wave=3.56*u+phase,roll=.31*strength*Math.sin(2.45*u+phase+.32)
   const co=Math.cos(roll),si=Math.sin(roll)
   const Y=y*co-z*si,Z=y*si+z*co
   const broad=halfX>.319
   const lengthGain=broad?.088:.16
   const open=1+strength*lengthGain
   const bend=.065*strength*Math.sin(wave)
   const rise=.053*strength*Math.cos(wave+.33)
   const curl=Math.sin(2.54*v-phase+.63)
   const X=x*open+strength*(.020*curl-.076*Z)
   shape[j]=X
   shape[j+1]=Y*(1+.055*strength)+bend
   shape[j+2]=cen+Z*(1+.078*strength)+rise-.016*strength*curl
  }
  roundSections(shape)
  if(reduceMotion){
   pose=shape;fromPose=toPose=null;poseTime=poseLength=0
   return
  }
  fromPose=pose;toPose=shape;pose=new Float32Array(fromPose)
  poseTime=0;poseLength=.95+.42*soft
  for(let j=0;j<vel.length;j+=3){
   const k=1.02+soft*.92
   vel[j]=k*Math.cos(15*rest[j+1]+6*rest[j+2]+phase)
   vel[j+1]=k*Math.sin(16*rest[j]+4*rest[j+1]+phase)
   vel[j+2]=k*.48*Math.sin(rest[j]*16+phase)
  }
  dropTime=0;vLift=.55+.22*soft;vSquish=-2.25
 }
 function advancePose(){
  if(!toPose)return
  if(poseTime>=poseLength){pose=toPose;fromPose=toPose=null;return}
  const t=poseTime/poseLength,w=19.8,d=5.55
  // Underdamped step response with a smooth stop at the held pose.
  const f=1-Math.exp(-d*t)*(Math.cos(w*t)+d/w*Math.sin(w*t))*(1-t*t)
  for(let i=0;i<pose.length;i++)pose[i]=fromPose[i]+(toPose[i]-fromPose[i])*f
 }

 // Smooth the displacement, never the glass itself. Trilinear local averages
 // restrain shear across narrow stems without erasing their surface detail.
 function roundSections(shape){
  const sums=new Float32Array(4*count),stride=nx*4,slab=xy*4
  for(let pass=0;pass<2;pass++){
   for(let i=0,j=0;i<nv;i++,j+=3){
    const ix=seed[i]/3*4,fx=frac[j],fy=frac[j+1],fz=frac[j+2]
    const dx=shape[j]-base[j],dy=shape[j+1]-base[j+1],dz=shape[j+2]-base[j+2]
    let X=0,Y=0,Z=0
    for(let k=0;k<8;k++){
     const q=ix+((k&1)?4:0)+((k&2)?stride:0)+((k&4)?slab:0)
     const w=((k&1)?fx:1-fx)*((k&2)?fy:1-fy)*((k&4)?fz:1-fz)
     if(!pass){
      sums[q]+=w*dx;sums[q+1]+=w*dy;sums[q+2]+=w*dz;sums[q+3]+=w
     }else{
      const f=w/Math.max(.000001,sums[q+3])
      X+=sums[q]*f;Y+=sums[q+1]*f;Z+=sums[q+2]*f
     }
    }
    if(pass){
     shape[j]+=.82*(X-dx);shape[j+1]+=.82*(Y-dy);shape[j+2]+=.82*(Z-dz)
    }
   }
  }
 }
 function step(dt){
  if(toPose)poseTime+=dt
  const spring=100+390*(1-soft)**1.5,damping=5.8+12*(1-soft),link=120+180*(1-soft)
  const ease=1-Math.exp(-dt*13)
  zoom+=(goal-zoom)*ease
  if(grab||dropTime>0){
   const target=grab ? .026 : .15
   lift+=(target-lift)*(1-Math.exp(-dt*(grab?13:17)))
   dropTime=Math.max(0,dropTime-dt);vLift=0
  }else if(lift>0||vLift>0){
   vLift-=3.65*dt;lift+=vLift*dt
   if(lift<0){
    lift=0;vSquish+=Math.min(4,-vLift*(2.1+1.25*soft))
    vLift=-vLift*(.24+.34*soft)
    if(vLift<.075)vLift=0
   }
  }
  vSquish+=(-squish*spring*1.75-vSquish*damping)*dt
  squish=Math.max(-.19,Math.min(.27,squish+vSquish*dt))
  for(let e=0;e<edges.length;e+=2){
   let a=edges[e],b=edges[e+1]
   for(let k=0;k<3;k++,a++,b++){
    const force=(shift[b]-shift[a])*link+(vel[b]-vel[a])*2.15
    vel[a]+=force*dt;vel[b]-=force*dt
   }
  }
  let energy=Math.abs(goal-zoom)+Math.abs(vSquish)+Math.abs(squish)+Math.abs(vLift)+lift
  for(let n=0,j=0;n<count;n++,j+=3){

   for(let k=0;k<3;k++){
    const i=j+k
    let force=-spring*shift[i]-damping*vel[i]
    vel[i]+=force*dt;shift[i]+=vel[i]*dt
    energy=Math.max(energy,Math.abs(vel[i]),Math.abs(shift[i])*10)
   }
  }
  const moving=drive(dt)
  return !!toPose||!!grab||dropTime>0||energy>.0012||moving>0
 }
 function reset(){
  anchor=null;handle.fill(0);speed.fill(0);lighting=0
  pose=base;poseNumber=poseTime=poseLength=0;fromPose=toPose=null
  grab=null;lift=vLift=dropTime=squish=vSquish=0;zoom=goal=1;rot=eye.slice();shift.fill(0);vel.fill(0);update()
 }
 update()
 const baked=pos.slice()
 return {base:baked,pigment,ground,faces,pos,step,update,orbit,pick,catchAt,pull,release,wobble,reset,
   drop(){release();dropTime=.23;vLift=0},setSoft(v){soft=v},setZoom(v){goal=Math.max(.65,Math.min(1.45,v))},
   get lighting(){return pose!==base&&(!toPose||poseNumber>1)?1:lighting},get goal(){return goal},get lift(){return lift},get zoom(){return zoom},get rest(){return pose===base&&!grab&&Math.abs(zoom-1)<1e-5&&rot[0]===eye[0]&&rot[4]===eye[4]}}
}

// Join texture seams for shading only. The original topology and hit locations
// stay intact. Accumulate area-weighted face normals before the perspective divide.
function glassNormals(body){
 const {pos,faces,base}=body
 const n=new Float32Array(pos.length),local=new Float32Array(pos.length)
 const ids=new Uint32Array(pos.length/3),map=new Map()
 for(let j=0;j<base.length;j+=3){
  const z=base[j+2],f=1-z/1.96
  const code=(Math.round((base[j]*f+1)*640)*2048+Math.round((base[j+1]*f+1)*640))*2048+Math.round((z+1)*640)
  if(!map.has(code))map.set(code,j)
  ids[j/3]=map.get(code)
 }
 const idx=Uint32Array.from(faces,v=>ids[v])
 const smooth=new Float32Array(n.length)
 function rebuild(){
  n.fill(0);smooth.fill(0)
  for(let j=0;j<pos.length;j+=3){
   const z=pos[j+2],f=1-z/1.96
   local[j]=pos[j]*f;local[j+1]=pos[j+1]*f;local[j+2]=z
  }
  for(let t=0;t<idx.length;t+=3){
   const a=idx[t],b=idx[t+1],c=idx[t+2]
   const x=local[b]-local[a],y=local[b+1]-local[a+1],z=local[b+2]-local[a+2]
   const u=local[c]-local[a],v=local[c+1]-local[a+1],w=local[c+2]-local[a+2]
   const X=z*v-y*w,Y=x*w-z*u,Z=y*u-x*v
   n[a]+=X;n[a+1]+=Y;n[a+2]+=Z
   n[b]+=X;n[b+1]+=Y;n[b+2]+=Z
   n[c]+=X;n[c+1]+=Y;n[c+2]+=Z
  }
  for(let j=0;j<n.length;j+=3){
   const len=1/Math.sqrt(1e-24+n[j]*n[j]+n[j+1]*n[j+1]+n[j+2]*n[j+2])
   n[j]*=len;n[j+1]*=len;n[j+2]*=len
  }
  for(let t=0;t<idx.length;t+=3){
   const a=idx[t],b=idx[t+1],c=idx[t+2]
   for(let k=0;k<3;k++){
    const avg=n[a+k]+n[b+k]+n[c+k]
    smooth[a+k]+=avg;smooth[b+k]+=avg;smooth[c+k]+=avg
   }
  }
  for(let i=0,j=0;i<ids.length;i++,j+=3){
   const k=ids[i],x=smooth[k],y=smooth[k+1],z=smooth[k+2],l=.76/Math.sqrt(1e-22+x*x+y*y+z*z)
   local[j]=n[k]*.24+x*l;local[j+1]=n[k+1]*.24+y*l;local[j+2]=n[k+2]*.24+z*l
  }
  return local
 }
 return {rebuild,local}
}

function makeGlassRenderer(canvas,body,source){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true,premultipliedAlpha:false})
 if(!gl)return cpuGlass(canvas,body,source)
 const program=gl.createProgram()
 function compile(type,src){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(program,s);gl.deleteShader(s)
 }
 compile(gl.VERTEX_SHADER,`#version 300 es
 in vec3 p;in vec3 arc;out vec3 vNormal;in vec3 rest;in vec3 tint;out vec3 dye;
 out vec3 world;out vec3 origin;
 void main(){vNormal=arc;dye=tint;origin=rest;world=p;gl_Position=vec4(2.*p.x,-2.*p.y,-p.z,1.);}`)
 compile(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec3 world;in vec3 origin;in vec3 dye;
 uniform sampler2D pigment;
 out vec4 color;
 in vec3 vNormal;
 uniform sampler2D layers;
 uniform float posed;
 uniform bool depthOnly;
 float gauss(float x){return exp(-x*x);}
 float boxLight(vec2 p,vec2 size,float softness){
  vec2 d=abs(p)-size;
  return 1.-smoothstep(-softness,softness,max(d.x,d.y));
 }
 vec3 studioReflection(vec3 r){
  // Long studio flags and a broad overhead light, fixed in the room.
  vec2 a=mat2(.945,.327,-.327,.945)*r.xy;
  float left=boxLight(a-vec2(-.37,-.55),vec2(.43,.055),.042);
  float right=boxLight(a-vec2(.79,.03),vec2(.043,.41),.039);
  float bounce=boxLight(a-vec2(.03,.78),vec2(.58,.038),.038);
  float top=gauss((a.y+.61)*4.1)*gauss((a.x+.31)*2.3);
  return (vec3(.91,.99,1.)*(.39*left+.105*top)+vec3(.84,.96,1.)*.30*right+
          vec3(1.,.95,.84)*.21*bounce)*smoothstep(-.08,.34,r.z);
 }
 vec3 glassLight(vec3 tint,vec3 V,vec3 N){
  vec2 screen=vec2(.5+world.x,.5-world.y);
  vec2 depths=texture(layers,screen).rg;
  float front=depths.r*2.-1.,back=1.-depths.g*2.;
  float ndv=clamp(dot(N,V),0.,1.);
  float thickness=(depths.g>.01&&front>back)?clamp(front-back,.002,.24):.036*ndv;
  float path=smoothstep(.008,.153,thickness);
  // Local occlusion between neighbouring turns, evaluated from the new pose.
  float ao=0.;
  vec2 dir=vec2(1.,0.);
  for(int i=0;i<10;i++){
   float dist=.013+float(i)*.0044;
   vec2 uv=screen+dir*dist;
   float z=texture(layers,uv).r*2.-1.;
   vec3 delta=vec3(dir.x*dist,-dir.y*dist,z-world.z);
   ao+=max(0.,dot(N,normalize(delta))-.12)*(1.-smoothstep(.035,.29,length(delta)));
   dir=mat2(-.737,.675,-.675,-.737)*dir;
  }
  ao=clamp(ao*.18,0.,.63);
  vec3 R=reflect(-V,N);
  vec3 T=refract(-V,N,.68);
  float rim=pow(1.-ndv,2.65);
  float lamp=dot(N,normalize(vec3(-.45,-.77,.55)));
  float fade=smoothstep(-.20,.21,world.z);
  // The reference texture is already exposed and shaded. Apply a relative
  // light change, preserving RGB ratios through shadows and transmitted light.
  float peak=max(max(tint.r,tint.g),tint.b);
  vec3 hue=tint/max(peak,.001);
  float gain=.945+.058*smoothstep(.76,.98,peak)+.156*(lamp-.33)+.05*(fade-.52)-.038*(path-.5)-.29*ao;
  float caustic=gauss((T.x+.17)*9.)*gauss((T.y-.26)*6.5);
  gain+=(.045*gauss((T.y-.30)*5.)+.075*caustic)*(1.-ao);
  float v=peak*gain;
  // Keep the colour in the glass. Only the narrow reflections and the
  // Fresnel edge pick up neutral light from the studio.
  vec3 shine=studioReflection(R)*(.69+.31*ndv)*(1.-ao*.68);
  shine+=vec3(.092,.113,.13)*pow(max(0.,dot(R,normalize(vec3(-.78,.41,.5)))),19.);
  float glint=max(max(shine.r,shine.g),shine.b);
  float headroom=max(0.,1.-v);
  float level=min(1.,v+glint*(.58+.42*headroom));
  float saturation=1.-min(min(hue.r,hue.g),hue.b);
  float chroma=1.027+.050*path+.042*smoothstep(.34,.73,saturation);
  // Warm glass loses more chroma under the cool rim light.
  chroma+=.023*smoothstep(.08,.45,hue.r-hue.g);
  vec3 glass=level*clamp(1.-(1.-hue)*chroma,0.,1.);
  glass=mix(glass,vec3(1.,.995,.99),smoothstep(.025,.39,glint)*.74);
  return mix(glass,vec3(.93,.98,1.),rim*.25);
 }

 vec3 surface(vec3 p){
    vec3 n=normalize(cross(dFdx(p),dFdy(p)));
    return n.z<0.?-n:n;
 }
 void main(){
    if(depthOnly){
     float depth=world.z*.5+.5;
     color=gl_FrontFacing?vec4(depth,0.,0.,1.):vec4(0.,1.-depth,0.,1.);
     return;
    }
    vec3 normal=surface(world),before=surface(origin);
    float change=min(1.,length(normal-before));
    vec4 coat=texture(pigment,origin.xy+vec2(.5));
    vec3 base=mix(${body.pigment?"dye":"vec3(.29,.80,.86)"},coat.rgb,smoothstep(.08,.9,coat.a));
    ${body.pigment?"base=mix(base,dye,.48*smoothstep(.4,1.,change));":""}
    float edge=pow(1.-abs(normal.z),3.);
    float key=pow(max(0.,dot(normal,normalize(vec3(-.32,-.46,1.)))),14.);
    float strip=pow(max(0.,dot(normal,normalize(vec3(.6,.13,.9)))),30.);
    float gloss=.35*key+.4*strip+.26*edge;
    vec3 shaded=base*(.89+.12*normal.z-.09*normal.y)+vec3(.87,.98,1.)*gloss;
    vec3 original=mix(base,shaded,.78*change);
    if(posed>0.){
     vec3 V=normalize(vec3(-world.xy,1.96));
     vec3 N=length(vNormal)>.001?normalize(vNormal):normal;
     if(dot(N,V)<0.)N=-N;
     vec4 broad=textureLod(pigment,origin.xy+vec2(.5),1.55);
     vec3 tint=mix(base,broad.rgb,.19*smoothstep(.85,.99,broad.a));
     original=mix(original,glassLight(tint,V,N),posed);
    }
    color=vec4(original,1.);
 }`)
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 function attr(name,data,usage){
  const b=gl.createBuffer(),a=gl.getAttribLocation(program,name)
  gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,usage);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,0,0)
  return b
 }
 const normals=glassNormals(body)
 const arc=attr('arc',normals.local,gl.DYNAMIC_DRAW)
 attr('rest',body.base,gl.STATIC_DRAW)
 if(body.pigment)attr('tint',body.pigment,gl.STATIC_DRAW)
 const b=attr('p',body.pos,gl.DYNAMIC_DRAW),ix=gl.createBuffer()
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ix);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,body.faces,gl.STATIC_DRAW)
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);gl.generateMipmap(gl.TEXTURE_2D)
 gl.clearColor(0,0,0,0);gl.enable(gl.DEPTH_TEST);gl.viewport(0,0,canvas.width,canvas.height)
 const depthOnly=gl.getUniformLocation(program,'depthOnly'),posed=gl.getUniformLocation(program,'posed')
 gl.uniform1i(gl.getUniformLocation(program,'layers'),1)
 const w=Math.min(860,canvas.width)
 const fbo=gl.createFramebuffer(),layers=gl.createTexture()
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,layers)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,w,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
 gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,layers,0)
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 const tris=()=>gl.drawElements(gl.TRIANGLES,body.faces.length,gl.UNSIGNED_SHORT,0)
 return {draw(){
  gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferSubData(gl.ARRAY_BUFFER,0,body.pos)
  gl.uniform1f(posed,body.lighting)
  if(body.lighting>0){
   gl.bindBuffer(gl.ARRAY_BUFFER,arc);gl.bufferSubData(gl.ARRAY_BUFFER,0,normals.rebuild())
   gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,fbo)
   gl.viewport(0,0,w,w);gl.uniform1i(depthOnly,1)
   gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendEquation(gl.MAX)
   gl.clear(gl.COLOR_BUFFER_BIT);tris()
   gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.uniform1i(depthOnly,0)
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,layers)
   gl.viewport(0,0,canvas.width,canvas.height)
  }
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);tris()
 },
 dispose(){gl.getExtension('WEBGL_lose_context')?.loseContext()}}
}
// Depth-buffered rasterizer for browsers without accelerated WebGL.
function cpuGlass(canvas,body,source){
 const N=canvas.width=canvas.height=Math.min(860,canvas.width),ctx=canvas.getContext('2d')
 const tmp=document.createElement('canvas'),S=tmp.width=tmp.height=source.naturalWidth
 const c=tmp.getContext('2d');c.drawImage(source,0,0)
 const map=new Uint32Array(c.getImageData(0,0,S,S).data.buffer)
 const im=ctx.createImageData(N,N),pixels=new Uint32Array(im.data.buffer),depth=new Float32Array(N*N)
 const {faces,base,pos}=body,p=new Float32Array(pos.length)
 const geometry=glassNormals(body)
 function draw(){
  const light=body.lighting,normals=light?geometry.rebuild():null
  pixels.fill(0);depth.fill(-2)
  for(let i=0;i<pos.length;i+=3){p[i]=(pos[i]+.5)*N;p[i+1]=(pos[i+1]+.5)*N}
  for(let t=0;t<faces.length;t+=3){
   const a=3*faces[t],b=3*faces[t+1],d=3*faces[t+2]
   const ax=p[a],ay=p[a+1],bx=p[b]-ax,by=p[b+1]-ay,cx=p[d]-ax,cy=p[d+1]-ay
   const det=bx*cy-by*cx;if(Math.abs(det)<.00001)continue
   const m=Math.floor(Math.min(ax,p[b],p[d])),M=Math.ceil(Math.max(ax,p[b],p[d]))
   const n=Math.floor(Math.min(ay,p[b+1],p[d+1])),H=Math.ceil(Math.max(ay,p[b+1],p[d+1]))
   for(let y=n;y<H;y++)for(let x=m;x<M;x++){
    const u=((x+.5-ax)*cy-(y+.5-ay)*cx)/det,v=((y+.5-ay)*bx-(x+.5-ax)*by)/det,w=1-u-v
    if(u<0||v<0||w<0)continue
    const z=pos[a+2]*w+pos[b+2]*u+pos[d+2]*v,k=y*N+x
    if(z<=depth[k])continue
    depth[k]=z
    const tx=((.5+base[a]*w+base[b]*u+base[d]*v)*S)|0,ty=((.5+base[a+1]*w+base[b+1]*u+base[d+1]*v)*S)|0
    const rgba=map[ty*S+tx]
    if((rgba>>>24)>48)pixels[k]=rgba|0xff000000
    else if(body.pigment){const rgb=body.pigment;pixels[k]=0xff000000|((rgb[a+2]*255)<<16)|((rgb[a+1]*255)<<8)|(rgb[a]*255)}
    else pixels[k]=0xffdbc778
    if(normals){
     const nx=normals[a]*w+normals[b]*u+normals[d]*v
     const ny=normals[a+1]*w+normals[b+1]*u+normals[d+1]*v
     const nz=normals[a+2]*w+normals[b+2]*u+normals[d+2]*v
     const inv=(nz<0?-1:1)/Math.sqrt(nx*nx+ny*ny+nz*nz+1e-9)
     const facing=Math.abs(nz*inv),rim=(1-facing)**3
     const facingLight=inv*(-.42*nx-.72*ny+.55*nz)
     const spec=Math.max(0,inv*(-.22*nx-.36*ny+.906*nz))**48
     const rgb=pixels[k],r=rgb&255,g=(rgb>>8)&255,blue=(rgb>>16)&255
     const peak=Math.max(r,g,blue)
     const amount=1+light*(-.073+.15*facingLight-.115*rim)
     const glint=light*(39*rim+94*spec)
     const contrast=amount*(1+.065*light)
     const offset=glint+(amount-contrast)*peak
     pixels[k]=0xff000000|Math.min(255,Math.max(0,r*contrast+offset))|
      (Math.min(255,Math.max(0,g*contrast+offset))<<8)|
      (Math.min(255,Math.max(0,blue*contrast+offset))<<16)
    }
   }
  }
  ctx.putImageData(im,0,0)
 }
 return {draw,dispose(){}}
}
const softnessByModel=Array(10).fill(65)
function mountJelly(root,source,id){
 const spire=id===7,model=specimenMeshes[id]
 let jellySoftness=softnessByModel[id]
 const contact=document.createElement('canvas')
 contact.width=contact.height=384
 contact.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:.46;filter:blur(2px)"
 const contactCtx=contact.getContext('2d')
 root.querySelector('#floor-shadow').after(contact)
 const shadow=root.querySelector('#floor-shadow'),shadowCtx=shadow.getContext('2d')
 const canvas=root.querySelector('#jelly'),poster=root.querySelector('#jelly-poster'),slider=root.querySelector('#softness')
 const body=model?makeSpiralBody(model.data,false,model):spire?makeSpiralBody(spireGeometry,true):makeSpiralBody(spiralGeometry)
 const abort=new AbortController(),on=(el,type,cb,opts={})=>el.addEventListener(type,cb,{...opts,signal:abort.signal})
 let held=null,render=null,raf=0,last=0,dead=false,want=false,loaded=false
 canvas.width=canvas.height=Math.max(760,Math.min(1460,Math.round(canvas.getBoundingClientRect().width*(window.devicePixelRatio||1))))
 function floorShadow(){
  const g=body.ground,c=shadowCtx,W=shadow.width
  c.clearRect(0,0,W,W)
  c.fillStyle=model?'rgb('+model.shade+')':spire?'rgb(53,65,120)':'rgb(26,106,117)'
  for(let k=0;k<g.length;k+=9){
   const h=g[k+2],x=(.5+g[k])*W,y=(.5+g[k+1])*W
   if((g[k]*g[k]+(g[k+1]-.09)**2*1.96)>.19)continue
   const r=2.2+9*h
   c.globalAlpha=model ? Math.min(.13,1150/g.length*3)/(1+h*31) : spire ? .056/(1+h*46) : .067/(1+h*24)
   c.fillRect(x-r,y-r,r*2,r*2)
  }
  c.globalAlpha=1
  shadow.style.filter='blur('+(4+body.lift*45)+'px)'
  contactCtx.clearRect(0,0,384,384)
  if(body.lighting>0){
   contactCtx.fillStyle='rgb(46,59,65)'
   for(let i=0;i<g.length;i+=6){
    const h=g[i+2]
    if(h>.097)continue
    const x=(g[i]+.5)*384,y=(g[i+1]+.5)*384
    if((g[i]**2+(g[i+1]-.09)**2*1.96)>.195)continue
    contactCtx.globalAlpha=body.lighting*Math.min(.26,4200/g.length)*Math.exp(-39*h)
    const size=2+20*h
    contactCtx.fillRect(x-size,y-size*.72,size*2,size*1.44)
   }
  }
 }
 function draw(){
  if(dead||!render)return
  render.draw();floorShadow()
  poster.style.display='none';canvas.style.visibility='visible'
  canvas.style.filter='none'
  root.querySelector('#jelly-zoom').textContent=(body.zoom*2).toFixed(1)+'×'
  root.querySelector('#jelly-magnify').style.setProperty('--at',((body.zoom-.65)/.8*100)+'%')
 }
 function tick(ts){
  raf=0;if(dead)return
  const elapsed=Math.max(.001,Math.min(.05,last?(ts-last)/1000:1/60))
  last=ts
  const steps=Math.ceil(elapsed*150)
  let active
  for(let k=0;k<steps;k++)active=body.step(elapsed/steps)
  body.update();draw()
  if(active)raf=requestAnimationFrame(tick)
  else{last=0;want=false;if(body.rest){poster.style.display='';canvas.style.opacity='0'}}
 }
 function wake(){want=true;canvas.style.opacity='1';if(!raf&&render)raf=requestAnimationFrame(tick)}
 function ready(){
  if(dead||loaded)return
  loaded=true;render=makeGlassRenderer(canvas,body,source);floorShadow()
  if(id===5)guide.ready({
   command,
   grab(x,y){
    for(let r=0;r<.18;r+=.008)for(let a=0;a<6.28;a+=.4){
     const u=x+r*Math.cos(a),v=y+r*Math.sin(a),part=body.pick(u,v)
     if(part){body.catchAt(part);wake();return [u,v]}
    }
   },
   pull:body.pull,end(){body.release();wake()}
  })
  if(want)wake()
 }
 if(source.complete&&source.naturalWidth)ready();else on(source,'load',ready)
 function local(e){const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)/r.width-.5,(e.clientY-r.top)/r.height-.5]}
 const fingers=new Map()
 let pinch=null
 function spacing(){
  const [a,b]=fingers.values()
  return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
 }
 function begin(e){
  if(e.pointerType==='touch'){
   e.preventDefault();e.stopPropagation()
   fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
   canvas.setPointerCapture(e.pointerId)
   if(fingers.size>1){
    if(held?.part)body.release()
    held=null;root.classList.remove('held')
    if(fingers.size===2)pinch={dist:spacing(),zoom:body.goal}
    wake();return
   }
  }
  if(e.button!==0||held)return
  e.preventDefault();e.stopPropagation()
  const [x,y]=local(e),part=body.pick(x,y)
  held={id:e.pointerId,x,y,px:x,py:y,part,moved:false,time:performance.now()}
  canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing'
  if(part){root.classList.add('held');body.catchAt(part);wake();root.dispatchEvent(new CustomEvent('pluck'))}
 }
 function move(e){
  if(e.pointerType==='touch'){
   if(!fingers.has(e.pointerId))return
   fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
   if(pinch){
    if(fingers.size===2){
     body.setZoom(pinch.zoom*spacing()/pinch.dist)
     mag.value=Math.round(body.goal*200);wake()
    }
    return
   }
   if(!held)return
  }
  const [x,y]=local(e)
  if(!held){canvas.style.cursor=body.pick(x,y)?'grab':'move';return}
  if(e.pointerId!==held.id)return
  e.stopPropagation()
  const dx=x-held.x,dy=y-held.y
  if(Math.hypot(dx,dy)>.005)held.moved=true
  if(held.part)body.pull(dx,dy)
  else body.orbit(x-held.px,y-held.py)
  held.px=x;held.py=y;wake()
 }
 function up(e){
  if(e.pointerId===undefined)fingers.clear();else fingers.delete(e.pointerId)
  if(fingers.size<2)pinch=null
  if(!held||e.pointerId!==undefined&&e.pointerId!==held.id)return
  if(held.part)body.release(e.type==='pointerup'&&!held.moved&&performance.now()-held.time<270)
  root.classList.remove('held');const id=held.id;held=null
  if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
  canvas.style.cursor='grab';wake()
 }
 on(canvas,'pointerdown',begin);on(canvas,'pointermove',move)
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])on(canvas,ev,up)
 on(window,'blur',up)
 function setSoftness(){
  softnessByModel[id]=jellySoftness=Number(slider.value);body.setSoft(jellySoftness/100)
  root.querySelector('#soft-label').textContent=jellySoftness+'%'
  slider.style.setProperty('--at',jellySoftness+'%')
  slider.setAttribute('aria-valuetext',jellySoftness+'%')
 }
 slider.value=jellySoftness;on(slider,'input',setSoftness);setSoftness()
 const mag=root.querySelector('#jelly-magnify')
 on(mag,'input',()=>{body.setZoom(Number(mag.value)/200);wake()})
 function zoomBy(amount){body.setZoom(body.goal+amount);mag.value=Math.round(body.goal*200);wake()}
 function command(key){
  if(key==='wobble'){
   body.wobble()
   root.querySelector('.panel').classList.add('has-pose')
  }
  if(key==='drop')body.drop()
  if(key==='reset-jelly'){
   const panel=root.querySelector('.panel')
   if(!panel.classList.contains('expanded')&&document.activeElement===panel.querySelector('[data-act="reset-jelly"]'))root.querySelector('#reveal').focus({preventScroll:true})
   panel.classList.remove('has-pose')
   body.reset();mag.value=200;slider.value=65;setSoftness()}
  if(key==='minus'||key==='plus')zoomBy(key==='plus'?.15:-.15)
  const el=root.querySelector('[data-act="'+key+'"]')
  if(el){el.classList.add('pulse');setTimeout(()=>el.classList.remove('pulse'),180)}
  wake()
 }
 return {command,zoomBy,dispose(){dead=true;cancelAnimationFrame(raf);abort.abort();render?.dispose()}}
}

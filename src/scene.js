import * as T from 'three'
import {rng,clamp,layout,extent,height,fold,realms,labels} from './world.js'
import {portrait} from './hero.js'
const slots={rock:6,bush:9,reed:12,ore:15,coal:16,ice:17,gate:18,boss:21,mob:24,fire:27,tent:28,table:29,wall:30,cache:31}
const scales={tree:4.7,rock:1.88,reed:1.48,bush:1.6,ore:1.85,coal:1.9,ice:2,gate:3.6,boss:5.3,mob:1.55,fire:1.7,tent:2.4,table:1.85,wall:1.97,cache:1.42}
const slot=(o,b)=>o.k==='tree'?(o.id%2===0?0:3)+b:o.k==='gate'?18+o.to:slots[o.k]+(['rock','bush','reed','boss','mob'].includes(o.k)?b:0)
const vec=new T.Vector3(),up=new T.Vector3(0,1,0),tmp=new T.Object3D()
const mix=T.MathUtils.lerp
const palette=['#94fcdc','#ffab38','#a2ebff']
export function loadArt(full){
 return new Promise((resolve,reject)=>{
  let image=new Image()
  image.onload=()=>resolve(image)
  image.onerror=reject
  image.src=full?'./art/full-hd.png':'./art/hd.png'
 })
}
function pix(image){
 const t=new T.Texture(image)
 t.colorSpace=T.SRGBColorSpace;t.magFilter=T.NearestFilter;t.minFilter=T.NearestMipmapLinearFilter;t.needsUpdate=true
 return t
}
function sky(b){
 const c=document.createElement('canvas');c.width=640;c.height=360
 const g=c.getContext('2d'),r=rng(892+b)
 let colors=[['#347dc2','#ffed9f','#79a7a8','#508e8d','#16595e','#123b46'],['#662e40','#ffb347','#eb7839','#b34230','#682732','#301f2d'],['#2597b6','#fff6c9','#78bdce','#6397c3','#27638b','#103d64']][b]
 const grad=g.createLinearGradient(0,0,0,186);grad.addColorStop(0,colors[0]);grad.addColorStop(1,colors[1])
 g.fillStyle=grad;g.fillRect(0,0,640,360)
 g.fillStyle='#fff3b2';g.beginPath();g.arc(431,95,35,0,Math.PI*2);g.fill()
 for(let i=0;i<39;i++){g.fillStyle='#fff8c657';g.fillRect(r()*640,10+r()*129,15+r()*65,2+r()*3)}
 for(let j=0;j<4;j++){
  g.fillStyle=colors[j+2]
  let noise=0
  for(let x=0;x<640;x++){
   noise=noise*.91+(r()-.5)*5
   let y=Math.floor(62+j*44+noise+(40-j*7)*(1+Math.cos(x/(26-j*3)+j*30))+Math.sin(x*.05+5*j)*11)
   g.fillRect(x,y,1,320)
   if(j===3&&r()>.82){let h=12+r()*36;for(let i=0;i<h;i++)g.fillRect(x-i/6,y+i-h,i/3,1)}
  }
 }
 const tx=new T.CanvasTexture(c);tx.magFilter=T.NearestFilter;tx.colorSpace=T.SRGBColorSpace;return tx
}
function terrain(b,atlas){
 const geo=new T.BufferGeometry(),pts=[],uv=[],colors=[]
 const tile=(verts,i,col)=>{
  const coords=[0,0, 1,0, 1,1, 0,1]
  for(let j of [0,1,2,0,2,3]){
   pts.push(...verts[j])
   uv.push((i%8+.012+coords[j*2]*.976)/8,(7-Math.floor(i/8)+.012+coords[2*j+1]*.976)/8)
   colors.push(col,col,col)
  }
 }
 let v=(x,z)=>[x,height(x,z,b),z],r=rng(7192+b)
 for(let x=-21;x<21;x+=1)for(let z=-14;z<14;z+=1){
  if(Math.abs(z+.5)>extent(x+.5))continue
  const a=v(x,z),c=v(x+1,z),d=v(x+1,z+1),e=v(x,z+1)
  const ramp=.89+Math.cos(x*.87+z*.48)*.06+Math.sin(z*.91)*.04
  tile([a,c,d,e],36+b+Math.floor(r()*4)*3,ramp)
  for(const [m,n] of [[a,c],[c,d],[d,e],[e,a]]){
   const wallX=(m[0]+n[0])-x-.5,wallZ=(m[2]+n[2])-z-.5
   const adjacent=Math.abs(wallX)<21&&Math.abs(wallZ)<extent(wallX)
   // Front face for the side-scrolling cutaway.
   if(!adjacent||m===d&&z===0)tile([[m[0],-6,m[2]],[n[0],-6,n[2]],n,m],48+b,.7)
  }
 }
 for(const [name,data,size] of [['position',pts,3],['uv',uv,2],['color',colors,3]])geo.setAttribute(name,new T.Float32BufferAttribute(data,size))
 return new T.Mesh(geo,new T.MeshBasicMaterial({map:atlas,side:T.DoubleSide,vertexColors:true}))
}
function water(b){
 const color=[0x208599,0xc84921,0x337e9e][b]
 const m=new T.ShaderMaterial({
  uniforms:{tone:{value:new T.Color(color)},time:{value:0}},
  vertexShader:'varying vec2 v;void main(){vec4 p=modelMatrix*vec4(position,1.);v=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:`uniform vec3 tone;uniform float time;varying vec2 v;
  void main(){
   vec2 p=floor(v*12.)/12.;
   float k=sin(4.*p.y+time+sin(p.x*.83)+sin(p.y*1.37))*cos(p.x*1.7+p.y+time*.65+sin(p.y*11.));
   vec3 c=tone*(.69+.22*smoothstep(.0,.08,k)+.35*smoothstep(.45,.58,k));
   if(k>.98)c+=vec3(.35);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`,side:T.DoubleSide})
 const plane=new T.Mesh(new T.PlaneGeometry(230,230),m);plane.rotation.x=-Math.PI/2;plane.position.y=-1.15
 return plane
}
// A single instanced draw for all animated and static environmental sprites.
function grove(t){
 const geom=new T.PlaneGeometry(1,1)
 geom.translate(0,.43,0)
 const ids=new T.InstancedBufferAttribute(new Float32Array(800*3),3)
 geom.setAttribute('sprite',ids)
 const material=new T.ShaderMaterial({
  uniforms:{atlas:{value:t}},
  vertexShader:`attribute vec3 sprite; varying vec2 v; varying vec2 fx;
  void main(){v=(uv*.996+.002+vec2(mod(sprite.x,8.),7.-floor(sprite.x/8.)))/8.;fx=sprite.yz;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;varying vec2 fx;uniform sampler2D atlas;
   void main(){vec4 c=texture2D(atlas,v);if(c.a<.4)discard;
   if(fx.y<.99 && mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),3.)>0.)discard;
   gl_FragColor=vec4(c.rgb*fx.x,1.);
   #include <colorspace_fragment>
   }`,side:T.DoubleSide
 })
 const mesh=new T.InstancedMesh(geom,material,800);mesh.frustumCulled=false
 return mesh
}
export class Stage{
 constructor(canvas,overlay,atlas,full){
  this.canvas=canvas;this.hud=overlay;this.g=overlay.getContext('2d')
  this.screen=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance'})
  this.scene=new T.Scene()
  this.cam=new T.OrthographicCamera(-10,10,6,-6,.1,210)
  this.cam.position.set(0,24,30)
  this.skies=realms.map((_,i)=>sky(i))
  this.atlas=pix(atlas);this.full=full
  this.trees=grove(this.atlas)
  this.shadows=new T.InstancedMesh(new T.CircleGeometry(.5,12),new T.MeshBasicMaterial({color:0x071927,transparent:true,opacity:.27,depthWrite:false,side:T.DoubleSide}),600)
  this.shadows.frustumCulled=false
  this.scene.add(this.trees,this.shadows)
  this.avatars=new Map();this.motes=[];this.actors=[];this.names=[];this.lookup=[];this.hits={}
  this.yaw=.66;this.elevation=.605;this.cx=0;this.cz=0;this.depth=0
  this.mapYaw=.68;this.mapEl=.84;this.zoom=1;this.panX=0;this.panZ=0;this.filter='all'
  this.size()
 }
 size(){
  const w=this.W=innerWidth,h=this.H=innerHeight
  const ratio=Math.min(devicePixelRatio,(this.full?1920:1280)/Math.max(w,h),2.5)
  this.screen.setPixelRatio(ratio);this.screen.setSize(w,h,false)
  this.hud.width=w*Math.min(devicePixelRatio,2);this.hud.height=h*Math.min(devicePixelRatio,2)
  this.g.setTransform(this.hud.width/w,0,0,this.hud.height/h,0,0)
 }
 upgrade(image,full){
  this.atlas.image=image;this.atlas.needsUpdate=true;this.full=full;this.size()
 }
 load(seed,b){
  for(const mesh of [this.base,this.sea])if(mesh){this.scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose()}
  this.b=b;this.seed=seed;this.stuff=layout(seed,b);this.motes=[];this.decor=[];this.actors=[]
  const r=rng(seed+b)
  for(let i=0;i<390;i++){
   let x=r()*40-20,z=(r()*2-1)*extent(x)
   this.decor.push({x,z,id:33+b+(r()<.7?0:18+3*Math.floor(r()*4)),s:.45+r()*.92})
  }
  this.base=terrain(b,this.atlas);this.sea=water(b);this.scene.background=this.skies[b];this.scene.add(this.base,this.sea)
 }
 point(x,y,z){
  vec.set(x,y,z).project(this.cam);return [(vec.x+1)*this.W*.5,(1-vec.y)*this.H*.5]
 }
 locate(x,z,high=0){return this.point(x,height(x,z,this.b)+high,z)}
 click(x,y){
  return this.lookup.filter(a=>Math.hypot(a.sx-x,a.sy-y)<a.radius).sort((a,b)=>Math.hypot(a.sx-x,a.sy-y)-Math.hypot(b.sx-x,b.sy-y))[0]
 }
 navigate(x,y){
  const v=this.cam
  vec.set(x/this.W*2-1,1-y/this.H*2,0).unproject(v)
  const dir=v.getWorldDirection(new T.Vector3())
  if(this.depth>.7)return {x:vec.x,z:0}
  vec.addScaledVector(dir,-vec.y/dir.y)
  return {x:vec.x,z:vec.z}
 }
 event(e){
  if(e.b!==this.b)return
  if(e.fx==='pull')this.actors.push({...e,age:0})
  if(e.fx==='hit'){this.hits[e.user]=.21;return}
  if(e.fx==='hurt'||e.fx==='phase'||e.fx==='blast'||e.fx==='win')this.shake=.24
  const c={loot:'#ffdc7a',jump:'#faf2ce',win:'#65fff7',strike:'#fcf594',hurt:'#ff532d',heal:'#9cff94',blast:'#fb7831',craft:'#45ffee'}[e.fx]||palette[e.b]
  for(let i=0;i<(e.fx==='win'?110:19);i++)this.motes.push({...e,age:0,c,vx:(Math.random()-.5)*4,vy:Math.random()*4+2,vz:(Math.random()-.5)*4})
 }
 sprite(id,x,y,z,s,l=1,a=1,tilt=0){
  const mesh=this.trees,n=mesh.count++
  tmp.position.set(x,y,z);tmp.scale.setScalar(s);tmp.quaternion.copy(this.cam.quaternion)
  if(tilt)tmp.rotateZ(tilt)
  tmp.updateMatrix();mesh.setMatrixAt(n,tmp.matrix)
  mesh.geometry.attributes.sprite.setXYZ(n,id,l,a)
 }
 shadow(x,z,s){
  const mesh=this.shadows
  tmp.position.set(x,height(x,z,this.b)+.075,z)
  tmp.rotation.set(-Math.PI*.5,0,0);tmp.scale.set(s,s*.68,1);tmp.updateMatrix()
  mesh.setMatrixAt(mesh.count++,tmp.matrix)
 }
 label(text,x,y,color='#fff4d7',small=false){
  const g=this.g;g.font=(small?'600 12px':'700 14px')+' Barlow,sans-serif';g.textAlign='center'
  const w=g.measureText(text).width+14
  g.fillStyle='#051723d9';g.fillRect(x-w/2,y-14,w,20)
  g.fillStyle=color;g.fillText(text,x,y)
 }
 hero(p,me,time,dt,map){
  let a=this.avatars.get(p.name),sig=JSON.stringify([p.gear,p.look])
  if(a&&a.sig!==sig){this.remove(p.name);a=null}
  if(!a){
   const sprite=new T.Sprite(new T.SpriteMaterial({alphaTest:.35,transparent:true,depthTest:false,depthWrite:false}))
   sprite.renderOrder=8;sprite.center.set(.5,.05);this.scene.add(sprite)
   a={sprite,sig,texture:{},x:p.x,z:p.z,dir:1};this.avatars.set(p.name,a)
  }
  const {sprite}=a,dist=Math.hypot(a.x-p.x,a.z-p.z),t=dist>4?1:Math.min(1,dt*17)
  let dir=(p.x-a.x)*Math.cos(this.yaw)-(p.z-a.z)*Math.sin(this.yaw)
  if(Math.abs(dir)>.01)a.dir=dir>0?1:-1
  if(p.b!==this.b){sprite.visible=false;return}
  sprite.visible=true
  a.x=mix(a.x,p.x,t);a.z=mix(a.z,p.z,t)
  const jump=Math.sin(Math.PI*p.jump/.66)*1.45
  const y=height(a.x,a.z,this.b)+jump+.08
  sprite.position.set(a.x,y,a.z)
  this.hits[p.name]=Math.max(0,(this.hits[p.name]||0)-dt)
  const attack=this.hits[p.name]>0,frame=dist>.03?(time*10|0)%3:Math.sin(time*3)>.4?0:1
  const key=frame+':'+attack+':'+a.dir
  if(!a.texture[key]){
   const tx=pix(portrait(p.look,frame,attack,p.gear))
   if(a.dir<0){tx.repeat.x=-1;tx.offset.x=1}
   a.texture[key]=tx
  }
  sprite.material.map=a.texture[key]
  sprite.material.color.setScalar(p.inv>0&&Math.sin(time*35)>0?1.75:1)
  sprite.scale.setScalar(map?3:2.05)
  this.shadow(a.x,a.z,1.09)
  const [sx,sy]=this.point(a.x,y+(map?3:2.13),a.z)
  if(!me||map)this.label(me?'Sen':p.name,sx,sy,'#87ffe4',true)
  if(attack&&!map){
   const [x,y]=this.locate(a.x,a.z,jump+.9),g=this.g
   g.save();g.translate(x,y);g.scale(a.dir,1);g.beginPath();g.arc(0,0,1.18*this.unit,-1.5,1-this.hits[p.name]*5);g.strokeStyle='#ffe794';g.lineWidth=4;g.stroke();g.restore()
  }
 }
 remove(n){const a=this.avatars.get(n);for(const t of Object.values(a.texture))t.dispose();this.scene.remove(a.sprite);a.sprite.material.dispose();this.avatars.delete(n)}
 render(w,name,time,dt,map=false,mapBiome=null,mark=null){
  const p=w.people[name],b=map?mapBiome:p.b,r=w.realms[b],side=fold(r,b)
  if(this.b!==b||w.seed!==this.seed)this.load(w.seed,b)
  const g=this.g,W=this.W,H=this.H
  g.clearRect(0,0,W,H)
  const ease=1-Math.exp(-dt*4.3)
  this.depth=mix(this.depth,side&&!map?1:0,ease)
  const D=this.depth
  this.yaw=map?this.mapYaw:.66*(1-D)
  this.elevation=map?this.mapEl:mix(.655,.035,D)
  let h=map?Math.max(36,51*H/W)/this.zoom:Math.max(10,Math.min(18,15*H/W))+(r.awake?3.18:0)
  if(map)h*=1.16
  const cx=map?this.panX:p.x,cz=map?this.panZ:p.z
  this.cx=mix(this.cx,cx,Math.abs(cx-this.cx)>7?1:Math.min(1,dt*12));this.cz=mix(this.cz,cz,Math.abs(cz-this.cz)>7?1:Math.min(1,dt*12))
  const cam=this.cam
  this.unit=H/h;cam.top=h/2;cam.bottom=-h/2;cam.left=-h*W/H/2;cam.right=-cam.left
  const cy=map?-.65:height(this.cx,this.cz,b)+.62+.81*D+(r.awake?1.12:0)
  this.shake=Math.max(0,(this.shake||0)-dt)
  const focus=new T.Vector3(this.cx+this.shake*(Math.random()-.5),cy,this.cz)
  cam.position.setFromSphericalCoords(75,Math.PI/2-this.elevation,this.yaw).add(focus)
  cam.lookAt(focus);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  this.base.material.clippingPlanes=D>.62?[new T.Plane(new T.Vector3(0,0,-1),1.01)]:[]
  this.screen.localClippingEnabled=true
  this.sea.material.uniforms.time.value=time;this.sea.visible=D<.85
  this.trees.count=0;this.shadows.count=0;this.lookup=[]
  const visible=(x,z,n=4)=>map||Math.hypot(x-this.cx,z-this.cz)<Math.max(h*W/H,h)*.82+n
  if(!map)for(const it of this.decor){
   if(!visible(it.x,it.z,1)||D>.6&&it.z>1)continue
   this.sprite(it.id,it.x,height(it.x,it.z,b),it.z,it.s,1,1,.04*Math.sin(time+it.x))
  }
  const list=[...this.stuff.filter(o=>!r.gone[o.id]&&!(o.k==='boss'&&r.won)),...r.built,...r.mobs]
  const ann=[]
  for(const o of list){
   const k=o.k,isBoss=k==='boss',key=k==='gate'||isBoss||k==='cache'
   const terrain=['tree','rock','reed','bush','ore','coal','ice'].includes(k)
   if(map&&this.filter!=='all'&&!(this.filter==='gates'?key:this.filter==='wild'?terrain:!key&&!terrain))continue
   const x=o.x,z=o.z*(1-D)
   // Lane resources sit behind gates and combatants while the world folds.
   const bg=D>.6&&terrain
   const distant=bg&&Math.abs(o.z)>3
   const laneScale=bg?(distant?.52:.84):1
   if(!visible(x,z,6))continue
   const fade=!map&&!bg&&(k==='tree'||k==='tent'||k==='gate')&&((x-p.x)*Math.sin(this.yaw)+(z-p.z)*Math.cos(this.yaw))>-.06&&Math.abs((x-p.x)*Math.cos(this.yaw)-(z-p.z)*Math.sin(this.yaw))<1.2&&Math.hypot(x-p.x,z-p.z)<4
   const s=scales[k]*laneScale*(isBoss?1+(r.phase-1)*.12+Math.min(.55,r.absorbed*.034):k==='tree'?(.8+o.id%7*.05)*(1-D*.38):1)*(map?.78:1)
   const y=height(x,z,b)+(isBoss?.46+Math.sin(time*2)*.17:k==='mob'?.12+.1*Math.sin(time*6):.04)
   const attr=map?0:bg?(distant?2.1+Math.abs(o.z)*.08:1.2):D*((o.id%5||0)*.07)
   const tilt=k==='tree'?.024*Math.sin(time*1.4+x):k==='mob'?.09*Math.sin(time*6):isBoss?Math.sin(time*1.7)*.035:0
   const brightness=isBoss&&r.flash>.02||o.hurt>0?2.75:k==='fire'?1.6+.55*Math.sin(time*9):distant?.61:1
   const forward=isBoss&&!map?1.32:0
   this.sprite(slot(o,b),x+forward*Math.sin(this.yaw),y+forward*Math.tan(this.elevation)*(map?0:1),z-attr+forward*Math.cos(this.yaw),s,brightness,fade?.4:1,tilt)
   if(!map||s>2)this.shadow(x,z,s*.51)
   const [sx,sy]=this.point(x,y+s*.34,z)
   const label=k==='gate'?realms[o.to].name:isBoss?realms[b].boss:labels[k]
   if(key||map||k==='mob')ann.push({o,label,sx,sy,top:sy-s*this.unit*(k==='cache'?.24:.55),key})
   this.lookup.push({...o,label,sx,sy,radius:clamp(s*this.unit*.27,13,62)})
  }
  if(!map){
   for(const h of r.hazards){
    const [x,y]=this.locate(h.x,h.z,.09)
    g.strokeStyle='#ffba53';g.lineWidth=2;g.fillStyle='rgba(255,51,20,'+(.18+.37*(1-h.t/h.max))+')'
    g.beginPath();g.ellipse(x,y,h.rad*this.unit,Math.max(7,h.rad*this.unit*Math.sin(this.elevation)),0,0,Math.PI*2);g.fill();g.stroke()
    if(D>.6){g.fillStyle='#ff52263d';g.fillRect(x-h.rad*this.unit,y-130,h.rad*2*this.unit,130)}
    this.label(h.t.toFixed(1)+' sn',x,y-20,'#ffb16a',true)
   }
   for(const e of this.actors){
    let q=e.age+=dt,t=q*q
    this.sprite(slot({...e,id:0},b),mix(e.x,15,t),.35+Math.sin(q*2.2)*3.5,e.z*(1-t),scales[e.k]*(1-.75*q),1,1,q*7)
   }
   this.actors=this.actors.filter(e=>e.age<1)
   for(const e of this.motes){
    let t=e.age+=dt,[x,y]=this.locate(e.x+t*e.vx,(e.z+t*e.vz)*(1-D),Math.max(0,.52+e.vy*t-5*t*t))
    g.fillStyle=e.c;g.fillRect(x,y,4,4)
   }
   this.motes=this.motes.filter(e=>e.age<.77)
  }
  for(const n of this.avatars.keys())if(!w.people[n])this.remove(n)
  for(const q of Object.values(w.people))this.hero(q,q.name===name,time,dt,map)
  for(const {o,label,sx,sy,top,key} of ann){
   if(o.k==='gate'||o.k==='fire'){
    g.save();g.globalCompositeOperation='lighter'
    let k=(o.k==='gate'?1.24:.74)*this.unit
    const grad=g.createRadialGradient(sx,sy,1,sx,sy,k)
    grad.addColorStop(0,(o.k==='gate'?palette[o.to]:'#ffaf30')+'73');grad.addColorStop(1,'#00152200');g.fillStyle=grad;g.fillRect(sx-k,sy-k,k*2,k*2)
    g.restore()
    for(let i=0;i<10;i++){g.fillStyle=o.k==='gate'?palette[o.to]:'#ffd35b';g.fillRect(sx+k*.5*Math.cos(time+i*8),sy-((time*.6+i*.381)%1)*k*1.5,3,3)}
   }
   if(key&&!(o.k==='boss'&&r.awake&&!map)&&top>22)this.label(label,sx,top-3,o.k==='gate'?palette[o.to]:'#ffe39c',map)
   if(o.k==='mob'){g.fillStyle='#4d1d2d';g.fillRect(sx-15,sy-19,30,4);g.fillStyle='#ff6b52';g.fillRect(sx-15,sy-19,30*o.hp/(26+8*b),4)}
   if(map&&!key){g.fillStyle=o.k==='mob'?'#ff684e':o.k==='tree'?'#9affb1':'#fafde2';g.fillRect(sx-1,sy-1,3,3)}
  }
  if(mark&&mark.b===b){
   const [x,y]=this.locate(mark.x,mark.z,1)
   const u=clamp(x,22,W-22),v=clamp(y,100,H-85)
   this.label('◆ '+mark.label+' · '+Math.round(Math.hypot(p.x-mark.x,p.z-mark.z))+' m',clamp(u,75,W-75),v,'#ffe46d')
   g.fillStyle='#ffd34a';g.fillRect(u-2,v+7,4,16)
  }
  for(const mesh of [this.trees,this.shadows])mesh.instanceMatrix.needsUpdate=true
  this.trees.geometry.attributes.sprite.needsUpdate=true
  this.screen.render(this.scene,cam)
  if(!map){
   const night=clamp(Math.min(w.t%300-175,300-w.t%300)/20,0,1)
   if(night>0){
    const [x,y]=this.locate(p.x,p.z,1)
    const lit=r.built.some(o=>o.k==='fire'&&Math.hypot(p.x-o.x,p.z-o.z)<4)
    const grad=g.createRadialGradient(x,y,10,x,y,this.unit*(lit?6:3))
    grad.addColorStop(0,lit?'#ff961834':'#08256126');grad.addColorStop(1,'#041337a6')
    g.globalAlpha=night;g.fillStyle=grad;g.fillRect(0,0,W,H);g.globalAlpha=1
   }
   for(let i=0;i<46;i++){
    const x=((i*171.23+time*(14+i%9))%W),y=((i*53+time*(b===1?-23:18)+H*1000)%H)
    g.fillStyle=['#fffc9488','#ffb733ce','#edffffcc'][b];g.fillRect(x,y,2+i%3,2)
   }
  }
 }
}

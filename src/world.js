// The simulation is shared by the offline client and the authoritative Worker.
// Coordinates are in world units. The folded plane uses X for travel and Y for jumps.
export const realms = [
 {name:'Şafak Korusu',boss:'Yutakök',title:'Ormanı Yiyen',color:'#74f5b4',tip:'Kök fırtınasından sıçrayarak kaç. Yutulan her ağaç onu büyütür.'},
 {name:'Köz Yarığı',boss:'Alevkanat',title:'Güneşin Külü',color:'#ff9859',tip:'Parlayan yarıklardan uzaklaş. İkinci evrede zemin açılacak.'},
 {name:'Sırça Denizi',boss:'Aynayel',title:'Kutbun Yankısı',color:'#76dbff',tip:'Buz çemberleri izini sürer. Patlama anında sıçra.'}
]
export const labels={wood:'Odun',stone:'Taş',ore:'Kristal',berry:'Yemiş',fiber:'Lif',heart:'Öz',coal:'Köz',ice:'Buz',tree:'Ağaç',rock:'Kaya',bush:'Çalı',reed:'Saz',cache:'Sandık',fire:'Kamp ateşi',tent:'Çadır',table:'Tezgâh',wall:'Siper',gate:'Geçit',boss:'Muhafız',mob:'Gölge',hero:'Gezgin',soup:'Çorba',tonic:'İksir',star:'Gökyüzü tacı'}
export const recipes=[
 ['axe','Taş balta',{wood:2,stone:2},'Odun ve taş verimini ikiye katlar.'],
 ['blade','Avcı kılıcı',{wood:3,stone:3,fiber:1},'Vuruş hasarını 8 → 18 artırır.'],
 ['fire','Kamp ateşi',{wood:3,stone:2},'Yakınında iyileşir, geceyi aydınlatırsın.','build'],
 ['soup','Yaban çorbası',{berry:2,fiber:1},'+55 tokluk ve +25 can.','fire'],
 ['table','İş tezgâhı',{wood:5,stone:3},'Gelişmiş tariflerin kilidini açar.','build'],
 ['wall','Ahşap siper',{wood:2},'Gölge avcılarının yolunu keser.','build'],
 ['tent','Çadır',{wood:4,fiber:4},'Yeni doğuş noktası. Yakınında dinlen.','build'],
 ['vest','Kök zırhı',{fiber:5,stone:4,ore:2},'Alınan hasarı %35 azaltır.','table'],
 ['tonic','Yaşam iksiri',{ore:1,berry:2},'Anında 60 can yeniler.','fire'],
 ['pick','Ay kazması',{wood:4,ore:3},'Kristal, köz ve buz verimini ikiye katlar.','table'],
 ['storm','Fırtına kılıcı',{ore:4,coal:2,ice:2},'32 hasar ve daha uzun erişim.','table'],
 ['boots','Rüzgâr çizmesi',{fiber:4,ice:3},'Hareket hızı +%30.','table'],
 ['star','Gökyüzü tacı',{heart:3,ore:3},'Üç muhafızın gücünü birleştir. Azami can +50.','table']
]
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
export const xy=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const extent=(x)=> Math.max(2,Math.sqrt(Math.max(0,1-(x/21)**2))*14)
export const height=(x,z,b)=>b===1?Math.cos(x*.43)*.48+Math.sin(x*.18)*.43:Math.sin(x*.45+z*.23)*.26+Math.cos(z*.55)*.19
export const fold=(r,b)=> (b===1)!==(r.awake&&r.phase===2 || b===2&&r.awake&&r.phase===3)
export const range=(a,b,side)=>side? Math.abs(a.x-b.x):xy(a,b)
export const limit=(p,side)=>{p.x=clamp(p.x,-19.7,19.7);p.z=side?0:clamp(p.z,1-extent(p.x),extent(p.x)-1)}
export function layout(seed,b){
 const rand=rng(seed+b*46711), list=[]
 const add=(k,x,z,to)=>list.push({id:list.length,k,x,z,to})
 add('gate',6,0,(b+1)%3);add('gate',-6,0,(b+2)%3);add('boss',15,0)
 add('tree',-2,-1);add('rock',1.75,-.6);add('bush',-1.9,1.9);add('reed',2.3,1.5);add('cache',-14,0)
 for(let i=0;i<118;i++){
  let x=+(rand()*39-19.5).toFixed(2),z=+((rand()*2-1)*(extent(x)-.7)).toFixed(2)
  if(Math.hypot(x,z)<3.7||list.some(o=>Math.hypot(o.x-x,o.z-z)<(o.k==='boss'?3.2:o.k==='gate'?2:1.35)))continue
  let k=['tree','rock','tree','reed','bush','tree','rock','bush','ore','tree',b===1?'coal':b===2?'ice':'ore'][Math.floor(rand()*11)]
  add(k,x,z)
 }
 for(let i=0;i<4;i++)add(b===1?'coal':b===2?'ice':'ore',-9+i*1.7,i%2?4:-4)
 return list
}
export function createWorld(seed=13591){
 return {seed,t:0,day:1,people:{},realms:realms.map((_,i)=>({gone:{},built:[],mobs:[],hazards:[],awake:false,phase:1,hp:0,max:0,won:false,absorbed:0,next:0,spawn:8+i,last:0})),seq:0}
}
export function spawn(w,name,look={}){
 const p=w.people[name]??={name,x:0,z:0,b:0,life:100,food:90,st:100,bag:{berry:3},gear:{},trophies:[],cool:0,jump:0,inv:0,dir:1,kills:0}
 p.look=look;return p
}
export const maxHP=p=>p.gear.star?150:100
export const isNight=w=>w.t%300>=194
const designs=new WeakMap()
export function objects(w,b){
 let data=designs.get(w)
 if(!data){data=realms.map((_,i)=>layout(w.seed,i));designs.set(w,data)}
 const r=w.realms[b]
 return [...data[b].filter(o=>!r.gone[o.id]&&!(r.won&&o.k==='boss')),...r.built]
}
export function options(w,p){
 const r=w.realms[p.b],side=fold(r,p.b)
 return objects(w,p.b).filter(o=>!['wall','fire','table','tent'].includes(o.k))
 .map(o=>({...o,d:range(p,o,side)})).filter(o=>o.d<(o.k==='boss'?3.1:2.35))
 .sort((a,b)=>(a.k==='gate'&&a.d<1.5?-2:a.d)-(b.k==='gate'&&b.d<1.5?-2:b.d))
}
export function give(p,k,n){p.bag[k]=(p.bag[k]||0)+n}
export function canCraft(r,p,recipe){
 let [k,,cost,,place]=recipe
 if(p.gear[k])return 'Kuşanıldı'
 if(['fire','table'].includes(place)&&!r.built.some(o=>o.k===place&&range(o,p,fold(r,p.b))<4))return labels[place]+' gerekli'
 if(place==='build'&&r.built.length>=60)return 'Yapı sınırı'
 if(Object.entries(cost).some(([item,n])=>!(p.bag[item]>=n)))return 'Eksik malzeme'
 return ''
}
export class Simulation{
 constructor(w){this.w=w;this.input=new Map();this.events=[]}
 emit(p,msg,fx,o=p){this.events.push({user:p.name,b:p.b,x:o.x,z:o.z,msg,fx,k:o.k})}
 players(b){return [...this.input.keys()].map(n=>this.w.people[n]).filter(p=>p&&p.b===b)}
 connect(name,look){this.input.set(name,{});return spawn(this.w,name,look)}
 act(name,a,id){
  const w=this.w,p=w.people[name]
  if(!p||!this.input.has(name)||p.life<=0)return
  const r=w.realms[p.b],side=fold(r,p.b),d=o=>range(p,o,side)
  const tell=(m,f,o)=>this.emit(p,m,f,o)
  if(a==='jump'&&p.st>=15&&p.jump<=0){p.jump=.66;p.st-=15;p.inv=.52;tell('','jump');return}
  if(a==='eat'){
   const k=p.bag.tonic&&p.life<48?'tonic':p.bag.soup?'soup':p.bag.berry?'berry':p.bag.tonic?'tonic':null
   if(!k)return tell('Çalılardan yemiş topla.')
   give(p,k,-1);p.food=Math.min(100,p.food+({tonic:0,soup:55,berry:22}[k]));p.life=Math.min(maxHP(p),p.life+({tonic:60,soup:25,berry:8}[k]));tell(labels[k]+' tüketildi','heal');return
  }
  if(a==='make'){
   const recipe=recipes.find(rec=>rec[0]===id);if(!recipe)return
   const [k,title,cost,,place]=recipe,why=canCraft(r,p,recipe)
   if(why)return tell(why)
   if(place==='build'){
    const o={k,x:p.x+p.dir*1.15,z:p.z,id:'s'+w.seq++};limit(o,side)
    if(r.built.some(v=>range(o,v,side)<.85)||Math.abs(Math.abs(o.x)-6)<1.3&&Math.abs(o.z)<1.6)return tell('Yapı için boş alan bul.')
    r.built.push(o)
   }else if(place==='fire')give(p,k,1)
   else {p.gear[k]=true;if(k==='star')p.life=150}
   for(const [item,n] of Object.entries(cost))give(p,item,-n)
   return tell(title+' hazır','craft')
  }
  if(p.cool>0)return
  const boss={k:'boss',x:15,z:0}
  const mob=r.mobs.filter(o=>d(o)<2.65).sort((a,b)=>d(a)-d(b))[0]
  if(a==='attack'){
   if(p.st<5)return
   p.st-=5;p.cool=.37;tell('','hit')
   const dmg=p.gear.storm?32:p.gear.blade?18:8
   if(mob){
    mob.hp-=dmg;mob.hurt=.22
    if(mob.hp<=0){p.kills++;r.mobs.splice(r.mobs.indexOf(mob),1);give(p,'ore',1);give(p,'berry',1);tell('+1 Kristal  ·  +1 Yemiş','loot',mob)}
   }
   if(r.awake&&d(boss)<(p.gear.storm?5:3.9)){
    r.hp=Math.max(0,r.hp-dmg);r.flash=.16;tell('','strike',boss)
    if(r.hp===0){
     r.won=true;r.awake=false;r.hazards=[]
     for(const q of this.players(p.b)){
      if(!q.trophies.includes(p.b)){q.trophies.push(p.b);give(q,'heart',1)}
      give(q,'ore',3);this.emit(q,realms[p.b].boss+' düştü!  +1 Öz  ·  +3 Kristal','win',boss)
     }
     return
    }
    this.phase(p,r,Math.max(r.phase,Math.min(3,1+Math.floor(3*(1-r.hp/r.max)))))
   }
   return
  }
  if(a!=='use')return
  const nearby=options(w,p),o=id==null?nearby[0]:nearby.find(o=>o.id===id)
  if(!o)return tell('Bir ağaç, taş veya geçide yaklaş.')
  p.cool=.31
  if(o.k==='gate'){
   p.b=o.to;p.x=0;p.z=0;p.inv=2
   tell(realms[p.b].name+'  ·  '+(fold(w.realms[p.b],p.b)?'2D':'İzometrik'),'warp');return
  }
  if(o.k==='boss'){
   if(!r.awake){
    r.awake=true;r.hp=r.max=(300+125*p.b)*(1+(this.players(p.b).length-1)*.56);r.phase=1;r.next=w.t+.9;r.last=w.t;r.absorbed=0
    for(const q of this.players(p.b))this.emit(q,realms[p.b].tip,'roar',boss)
   }else tell('Saldırı tuşunu basılı tut.')
   return
  }
  r.gone[o.id]=w.t+(o.k==='cache'?420:90)
  const lot=({tree:{wood:p.gear.axe?6:3},rock:{stone:p.gear.axe?6:3},bush:{berry:3,fiber:1},reed:{fiber:3},cache:{ore:3,berry:4,wood:4,stone:4}})[o.k]||{[o.k]:p.gear.pick?4:2}
  for(const [k,n] of Object.entries(lot))give(p,k,n)
  tell(Object.entries(lot).map(([k,n])=>'+'+n+' '+labels[k]).join('  ·  '),'loot',o)
 }
 phase(p,r,num){
  if(num===r.phase)return
  const prev=fold(r,p.b);r.phase=num;r.hazards=[]
  const next=fold(r,p.b)
  for(const q of this.players(p.b)){
   if(next)q.z=0
   q.inv=1.3
   this.emit(q,'Evre '+num+(prev!==next?'  ·  '+(next?'Dünya katlandı!':'Dünya açıldı!'):''),'phase')
  }
 }
 hurt(p,n){
  if(p.inv>0||p.life<=0)return
  p.inv=.78;p.life-=n*(p.gear.vest?.65:1);this.emit(p,'','hurt')
  if(p.life<=0){
   const home=this.w.realms[p.b].built.find(o=>o.k==='tent')
   p.x=home?.x||0;p.z=home?.z||0;p.food=65;p.life=maxHP(p);p.inv=4
   for(const k in p.bag)if(k!=='heart')p.bag[k]-=Math.floor(p.bag[k]*.25)
   this.emit(p,'Yeniden doğdun. Hammaddelerin dörtte birini kaybettin.','warp')
  }
 }
 tick(dt){
  const w=this.w;w.t+=dt;w.day=1+Math.floor(w.t/300)
  w.realms.forEach((r,b)=>{
   const team=this.players(b),side=fold(r,b)
   if(!team.length)return
   for(const id in r.gone)if(r.gone[id]<=w.t)delete r.gone[id]
   for(const p of team){
    const i=this.input.get(p.name),x=i.x||0,z=side?0:i.z||0,mag=Math.max(1,Math.hypot(x,z))
    let sp=(p.gear.boots?5.65:4.35)*(p.jump>0?1.45:1)*dt/mag
    p.x+=x*sp;p.z+=z*sp;limit(p,side);if(Math.abs(x)>.1)p.dir=Math.sign(x)
    for(const k of ['jump','cool','inv'])p[k]=Math.max(0,p[k]-dt)
    p.food=Math.max(0,p.food-dt*(.29+.08*(Math.abs(x)+Math.abs(z))))
    p.st=Math.min(100,p.st+dt*(p.cool>0?6:18))
    if(!p.food)this.hurt(p,3)
    else if(r.built.some(o=>['fire','tent'].includes(o.k)&&range(o,p,side)<3))p.life=Math.min(maxHP(p),p.life+dt*5)
    else if(p.food>70)p.life=Math.min(maxHP(p),p.life+dt*.65)
    if(i.attack)this.act(p.name,'attack')
   }
   if(w.t>r.spawn&&r.mobs.length<(isNight(w)?6:3)){
    r.spawn=w.t+(isNight(w)?6:15)
    const x=(w.seq%2?-1:1)*(9+(w.seq*7%10))
    r.mobs.push({id:'m'+w.seq++,k:'mob',x,z:side?0:Math.cos(w.seq)*4,hp:26+b*8,hurt:0})
   }
   for(const m of r.mobs){
    m.hurt=Math.max(0,m.hurt-dt)
    const target=[...team].sort((a,c)=>range(a,m,side)-range(c,m,side))[0],d=range(target,m,side)
    if(side)m.z=0
    if(d<1.1)this.hurt(target,8+3*b)
    else if((d<7||isNight(w))&&!r.built.some(o=>o.k==='wall'&&range(m,o,side)<.8)){
     const v=dt*(isNight(w)?1.85:1.3)/d
     m.x+=v*(target.x-m.x);m.z+=v*(target.z-m.z)
    }
   }
   r.flash=Math.max(0,(r.flash||0)-dt)
   if(!r.awake)return
   const boss={x:15,z:0,k:'boss'}
   if(w.t>r.next){
    r.next=w.t+2.7-.36*r.phase
    for(const p of team.filter(p=>range(p,boss,side)<12)){
     const warn=(x,z,rad,t)=>r.hazards.push({x,z,rad,t,max:t,id:w.seq++})
     if(b===0)warn(15,0,4+r.phase*.45,1.25)
     if(b===1)for(let i=-1;i<=1;i++)warn(p.x+3*i,p.z,1.32,.8+.28*(i+1))
     if(b===2)warn(p.x,p.z,2.45,1.55)
    }
   }
   if(b===0&&w.t-r.last>2){
    r.last=w.t
    const morsel=objects(w,b).filter(o=>['tree','rock'].includes(o.k)).sort((a,c)=>xy(a,boss)-xy(c,boss))[0]
    if(morsel){r.gone[morsel.id]=w.t+135;r.absorbed++;this.emit(team[0],'','pull',morsel);this.phase(team[0],r,Math.max(r.phase,Math.min(3,1+Math.floor(r.absorbed/3))))}
   }
   for(const h of r.hazards){
    h.t-=dt
    if(b===2&&h.t>.6){
     h.x+=(team[0].x-h.x)*dt*3;h.z+=(team[0].z-h.z)*dt*3
    }
    if(h.t<=0){
     for(const p of team)if(range(p,h,side)<h.rad)this.hurt(p,15+4*r.phase)
     this.emit(team[0],'','blast',h)
    }
   }
   r.hazards=r.hazards.filter(h=>h.t>0)
  })
 }
}

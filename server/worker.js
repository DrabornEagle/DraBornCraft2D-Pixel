import { DurableObject } from 'cloudflare:workers'
import {Simulation,createWorld,clamp} from '../src/world.js'

const allowed = ['https://www.draborneagle.com','https://draborneagle.com','https://appassets.androidplatform.net']
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
const fail=(error,status=400)=>json({error},status)
const buf=new TextEncoder()
const token=()=>crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','')
const hash=async (password,salt)=>{
 const key=await crypto.subtle.importKey('raw',buf.encode(password),'PBKDF2',false,['deriveBits'])
 const data=await crypto.subtle.deriveBits({name:'PBKDF2',salt:buf.encode(salt),iterations:100000,hash:'SHA-256'},key,256)
 return btoa(String.fromCharCode(...new Uint8Array(data)))
}
const idOK=s=>typeof s==='string'&&/^[a-z][a-z0-9_]{2,17}$/.test(s)&&!['constructor','prototype'].includes(s)
const lookOf=o=>Object.fromEntries(['hair','skin','scarf','style','coat'].map(k=>[k,clamp(o?.[k]|0,0,5)]))

export default {
 async fetch(req,env){
  const origin=req.headers.get('origin')
  if(origin&&!allowed.includes(origin)&&!(env.DEV==='true'&&/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)))return fail('Kaynak reddedildi.',403)
  const headers={'Access-Control-Allow-Origin':origin||allowed[0],'Access-Control-Allow-Methods':'POST, GET, OPTIONS','Access-Control-Allow-Headers':'content-type','Vary':'Origin'}
  if(req.method==='OPTIONS')return new Response(null,{headers})
  if(new URL(req.url).pathname==='/health')return Response.json({game:'DraBornCraft2D-Pixel',version:1},{headers})
  const socket=req.headers.get('Upgrade')?.toLowerCase()==='websocket'
  if(!socket&&req.method!=='POST')return fail('Geçersiz istek.')
  if(!socket&&!(Number(req.headers.get('content-length'))<=4096))return fail('Boyut sınırı.')
  const target=env.LOBBY.getByName('eagle-v1')
  const res=await target.fetch(req)
  if(socket)return res
  return new Response(res.body,{status:res.status,headers:{...Object.fromEntries(res.headers),...headers}})
 }
}

// One small lobby owns presence and active rooms. No per-frame storage writes.
export class EagleLobby extends DurableObject{
 constructor(ctx,env){
  super(ctx,env);this.db=ctx.storage.kv;this.rooms=new Map();this.peers=new Map();this.limits=new Map()
 }
 getUser(name){return this.db.get('u:'+name)}
 saveUser(u){this.db.put('u:'+u.name,u)}
 auth(key){
  if(typeof key!=='string'||key.length!==64)return
  const name=this.db.get('s:'+key)
  if(!name)return
  const u=this.getUser(name)
  if(u&&u.session===key&&u.expires>Date.now())return u
 }
 info(u){return {name:u.name,friends:u.friends.map(name=>({name,playing:this.peers.has(name)})),pending:u.pending}}
 async fetch(req){
  const ip=req.headers.get('CF-Connecting-IP')||'local'
  const now=Date.now()
  if(this.limits.size>5000)this.limits.clear()
  const stat=this.limits.get(ip)||{n:0,t:now}
  if(now-stat.t>60000){stat.n=0;stat.t=now}
  this.limits.set(ip,stat)
  if(++stat.n>100)return fail('Bir dakika sonra tekrar dene.',429)
  if(req.headers.get('Upgrade')?.toLowerCase()==='websocket'){
   const [client,socket]=Object.values(new WebSocketPair())
   socket.accept()
   let peer
   const timer=setTimeout(()=>{if(!peer)socket.close(4001,'Zaman aşımı')},10000)
   socket.addEventListener('message',e=>{
    try{
     if(typeof e.data!=='string'||e.data.length>2048)throw Error()
     const m=JSON.parse(e.data)
     if(!peer){
      const u=this.auth(m.key)
      if(!u)return socket.close(4001,'Tekrar giriş yap.')
      const host=m.friend?this.peers.get(m.friend):null
      if(m.friend&&(!host||!u.friends.includes(m.friend)||m.friend===u.name))return socket.close(4002,'Arkadaşın oyunda değil.')
      const owner=host?.owner||u.name
      if(!this.rooms.has(owner)){
       const w=this.db.get('w:'+owner)||createWorld(crypto.getRandomValues(new Uint32Array(1))[0])
       this.rooms.set(owner,new Simulation(w))
      }
      const sim=this.rooms.get(owner)
      if(sim.input.size>=5&&!sim.input.has(u.name))return socket.close(4003,'Dünya dolu.')
      this.evict(u.name)
      this.rooms.set(owner,sim)
      if(Object.keys(sim.w.people).length>80&&!sim.w.people[u.name])return socket.close(4003,'Dünya kayıt sınırı.')
      const prior=sim.w.people[u.name]
      if(!u.profile){u.profile=crypto.randomUUID();this.saveUser(u)}
      if(prior?.profile&&prior.profile!==u.profile)delete sim.w.people[u.name]
      const p=sim.connect(u.name,lookOf(m.look))
      p.profile=u.profile
      if(host){const leader=sim.w.people[m.friend];p.x=leader.x;p.z=leader.z;p.b=leader.b;p.inv=2}
      peer={socket,name:u.name,owner,sim,last:Date.now(),start:Date.now(),count:0,expires:u.expires}
      this.peers.set(u.name,peer);clearTimeout(timer)
      socket.send(JSON.stringify({owner,name:u.name}))
      if(!this.timer)this.timer=setInterval(()=>this.loop(),100)
      return
     }
     if(this.peers.get(peer.name)!==peer)return
     const t=Date.now()
     if(t-peer.start>1000){peer.count=0;peer.start=t}
     if(++peer.count>35)return
     peer.last=t
     if(m.a==='move')peer.sim.input.set(peer.name,{x:clamp(+m.x||0,-1,1),z:clamp(+m.z||0,-1,1),attack:!!m.attack})
     else if(typeof m.a==='string')peer.sim.act(peer.name,m.a,m.id)
    }catch{socket.close(4000,'Paket hatası')}
   })
   const leave=()=>{clearTimeout(timer);if(peer&&this.peers.get(peer.name)===peer)this.evict(peer.name)}
   socket.addEventListener('close',leave);socket.addEventListener('error',leave)
   return new Response(null,{status:101,webSocket:client})
  }
  const raw=await req.text();if(raw.length>4096)return fail('İstek çok uzun.')
  let m;try{m=JSON.parse(raw)}catch{return fail('Biçim hatası')}
  const action=m?.action,name=m?.name
  if(action==='login'||action==='register'){
   if(!idOK(name))return fail('3–18 karakter kullan. İngilizce harfle başla, rakam veya _ ekleyebilirsin.')
   if(typeof m.password!=='string'||m.password.length<8||m.password.length>96)return fail('Parola 8–96 karakter olmalı.')
   if(stat.n>30)return fail('Çok fazla deneme. Bir dakika bekle.',429)
   const salt=this.getUser(name)?.salt||token()
   const proof=await hash(m.password,salt)
   let u=this.getUser(name)
   if(action==='register'){
    if(u)return fail('Bu kullanıcı adı alınmış.')
    u={name,salt,proof,friends:[],pending:[]}
   }else if(!u||!crypto.subtle.timingSafeEqual(buf.encode(proof),buf.encode(u.proof)))return fail('Ad veya parola hatalı.',401)
   if(u.session)this.db.delete('s:'+u.session)
   this.evict(name)
   u.session=token();u.expires=now+30*86400000;this.db.put('s:'+u.session,name);this.saveUser(u)
   return json({...this.info(u),key:u.session})
  }
  const u=this.auth(m?.key)
  if(!u)return fail('Oturum açman gerekiyor.',401)
  if(action==='logout'){this.db.delete('s:'+m.key);this.evict(u.name);return json({})}
  if(action==='me')return json(this.info(u))
  if(action==='deleteSelf'){
   if(typeof m.password!=='string'||m.password.length>96||stat.n>75)return fail('Parola gerekli.',403)
   const proof=await hash(m.password,u.salt)
   if(!crypto.subtle.timingSafeEqual(buf.encode(proof),buf.encode(u.proof))||!this.auth(m.key))return fail('Parola geçersiz.',403)
   const self=this.auth(m.key)
   if(self.friends.length||self.pending.length||self.sent?.length||this.rooms.has(self.name)||this.peers.has(self.name))return fail('Dünyayı ve arkadaşlıkları kapat.')
   this.db.delete('w:'+u.name);this.db.delete('u:'+u.name);this.db.delete('s:'+m.key)
   return json({deleted:true})
  }
  const v=idOK(name)&&this.getUser(name)
  if(!v||name===u.name)return fail('Bu gezgin bulunamadı.')
  if(action==='add'){
   u.sent??=[];if(v.pending.length>=50||v.friends.length>=50||u.friends.length>=50||u.sent.length>=50)return fail('Arkadaş sınırı dolu.')
   if(!u.friends.includes(name)&&!v.pending.includes(u.name)){v.pending.push(u.name);u.sent.push(name)}
  }else if(action==='accept'&&u.pending.includes(name)){
   if(u.friends.length>=50||v.friends.length>=50)return fail('Arkadaş sınırı dolu.')
   u.pending=u.pending.filter(n=>n!==name);v.pending=v.pending.filter(n=>n!==u.name)
   u.sent=(u.sent||[]).filter(n=>n!==name);v.sent=(v.sent||[]).filter(n=>n!==u.name)
   u.friends.push(name);v.friends.push(u.name)
  }else if(action==='remove'){
   for(const f of ['pending','friends','sent']){u[f]=(u[f]||[]).filter(n=>n!==name);v[f]=(v[f]||[]).filter(n=>n!==u.name)}
  }else return fail('Geçersiz işlem.')
  this.saveUser(u);this.saveUser(v);return json(this.info(u))
 }
 evict(name){
  const p=this.peers.get(name);if(!p)return
  this.peers.delete(name);p.sim.input.delete(name);this.db.put('w:'+p.owner,p.sim.w)
  if(!p.sim.input.size)this.rooms.delete(p.owner)
  try{p.socket.close(1000,'Oturum kapandı')}catch{}
  if(!this.peers.size){clearInterval(this.timer);this.timer=null}
 }
 loop(){
  for(const [owner,sim] of this.rooms){
   sim.tick(.1)
   if(Math.round(sim.w.t*10)%200===0)this.db.put('w:'+owner,sim.w)
   const snapshot={...sim.w,people:Object.fromEntries([...sim.input.keys()].map(name=>[name,(({profile,...p})=>p)(sim.w.people[name])]))}
   const data=JSON.stringify({w:snapshot,events:sim.events.splice(0)},(_,v)=>typeof v==='number'?Math.round(v*1000)/1000:v)
   for(const name of sim.input.keys()){
    const p=this.peers.get(name)
    if(Date.now()-p.last>16000||Date.now()>p.expires){this.evict(name);continue}
    if(Date.now()-p.last>1000)sim.input.set(name,{})
    try{p.socket.send(data)}catch{this.evict(name)}
   }
  }
 }
}

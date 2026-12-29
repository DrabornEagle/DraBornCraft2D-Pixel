import test from 'node:test'
import assert from 'node:assert/strict'
import {start} from '../server/local.mjs'
import {randomUUID} from 'node:crypto'

test('accounts, consent, 5 players, shared harvest, slot cap and persistent reconnect',async t=>{
 const mf=await start(0)
 const url=(await mf.ready).href
 const clients=[]
 t.after(async()=>{clients.forEach(c=>c.close());await mf.dispose()})
 const api=async m=>(await fetch(url,{method:'POST',body:JSON.stringify(m)})).json()
 const send=(action,key,name)=>api({action,key,name})
 const password=randomUUID()
 const users=await Promise.all(Array.from({length:6},(_,i)=>api({action:'register',name:'player'+i,password})))
 assert.ok(users.every(u=>u.key))
 assert.ok((await api({action:'login',name:'player1',password:'wrong-password'})).error)
 users[0]=await api({action:'login',name:'player0',password})
 assert.ok(users[0].key)
 function enter(i,friend,refused=false){
  return new Promise((resolve,reject)=>{
   const ws=new WebSocket(url.replace('http','ws'))
   clients.push(ws)
   ws.onopen=()=>ws.send(JSON.stringify({key:users[i].key,friend}))
   ws.onmessage=e=>{const data=JSON.parse(e.data);if(data.w){ws.w=data.w;resolve(ws)}}
   ws.onclose=e=>refused?resolve(e.code):reject(new Error(e.reason))
   ws.onerror=reject
  })
 }
 const host=await enter(0)
 assert.equal(await enter(1,'player0',true),4002)
 for(let i=1;i<6;i++){
  const a=await send('add',users[i].key,'player0')
  assert.equal(a.friends.length,0)
  const b=await send('accept',users[0].key,'player'+i)
  assert.equal(b.friends.length,i)
 }
 const guests=await Promise.all([1,2,3,4].map(i=>enter(i,'player0')))
 assert.equal(await enter(5,'player0',true),4003)
 const wait=ms=>new Promise(y=>setTimeout(y,ms))
 for(const socket of [host,...guests])socket.send(JSON.stringify({a:'use',id:3}))
 await wait(320)
 for(const sock of guests){
  assert.equal(Object.keys(sock.w.people).length,5)
  assert.equal(sock.w.realms[0].gone[3]>0,true)
  assert.equal(Object.values(sock.w.people).reduce((s,p)=>s+(p.bag.wood||0),0),3)
 }
 host.send(JSON.stringify({a:'move',x:1}))
 for(let i=0;i<4;i++){await wait(800);host.send(JSON.stringify({a:'move',x:1}))}
 host.send(JSON.stringify({a:'move',x:0}))
 await wait(160);host.send(JSON.stringify({a:'use',id:2}))
 await wait(260)
 assert.ok(guests.every(s=>s.w.realms[0].awake))
 for(const sock of [host,...guests])sock.close()
 await wait(300)
 const restored=await enter(0)
 assert.ok(restored.w.realms[0].awake&&restored.w.realms[0].gone[3])
})

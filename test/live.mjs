// Explicit opt-in smoke test. Creates only its own random accounts and removes them on exit.
import {WebSocket, EnvHttpProxyAgent,fetch} from 'undici'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
if(!process.env.TEST_ORIGIN)throw Error('TEST_ORIGIN required')
const url=process.env.TEST_ORIGIN,dispatcher=new EnvHttpProxyAgent(),headers={Origin:'https://www.draborneagle.com','Content-Type':'application/json'}
const password=randomUUID(),prefix='qa'+randomUUID().slice(0,8)
const users=[],peers=[]
const pause=ms=>new Promise(y=>setTimeout(y,ms))
async function api(action,key,name){
 const r=await fetch(url,{method:'POST',dispatcher,headers,body:JSON.stringify({action,name,key,password})})
 if(!r.ok)throw Error(action+' '+r.status+' '+(await r.text()).slice(0,140))
 return await r.json()
}
function enter(i,friend){
 return new Promise((resolve,reject)=>{
  const ws=new WebSocket(url.replace('https','wss'),{dispatcher,headers:{Origin:headers.Origin}})
  peers.push(ws)
  const to=setTimeout(()=>reject(Error('socket timed out')),12000)
  ws.onopen=()=>ws.send(JSON.stringify({key:users[i].key,friend}))
  ws.onmessage=e=>{const data=JSON.parse(e.data);if(data.w){ws.w=data.w;clearTimeout(to);resolve(ws)}}
  ws.onerror=e=>reject(Error(e.message));ws.onclose=e=>reject(Error(e.reason))
 })
}
let pulse
try{
 for(let i=0;i<5;i++)users.push(await api('register',undefined,prefix+i))
 console.log('5 registered')
 users[0]=await api('login',undefined,users[0].name)
 for(let i=1;i<5;i++){
  await api('add',users[i].key,users[0].name)
  await api('accept',users[0].key,users[i].name)
 }
 const host=await enter(0)
 pulse=setInterval(()=>{for(const ws of peers)if(ws.readyState===1)ws.send('{"a":"move"}')},3500)
 const guests=await Promise.all([1,2,3,4].map(i=>enter(i,users[0].name)))
 await pause(950)
 assert.ok(peers.every(ws=>Object.keys(ws.w.people).length===5))
 console.log('5 authenticated players joined')
 host.send('{"a":"use","id":3}')
 await pause(1250)
 assert.ok(guests.every(ws=>ws.w.realms[0].gone[3]>0))
 console.log('shared harvest OK')
}finally{
 clearInterval(pulse)
 for(const ws of peers)ws.close()
 await pause(950)
 for(const u of users.slice(1))await api('remove',users[0].key,u.name)
 for(const u of users)assert.equal((await api('deleteSelf',u.key)).deleted,true)
 console.log(users.length,'temporary accounts removed')
 await dispatcher.close()
}

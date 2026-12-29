import {Volume2,VolumeX,Maximize,Minimize,UserRound,Download,ChevronRight,Check,X,Settings,Users,Map as MapIcon,Backpack,Hammer,Swords,Hand,ArrowUp,Menu,Heart,Apple,Zap,Sun,Moon,Info,LogOut,Globe,Play,RotateCcw,Plus,Minus,Compass,Crown,Shield,Flag,Clock,Wifi,ArrowLeft,Trash2,RefreshCw} from 'lucide'
import {loadArt,Stage} from './scene.js'
import {portrait,defaultLook,palette,styles} from './hero.js'
import {Simulation,createWorld,recipes,labels,realms,canCraft,clamp,fold,maxHP,isNight,options,range} from './world.js'
const $=s=>document.querySelector(s),el=id=>$('#'+id),set=(id,html)=>{if(el(id).innerHTML!==html)el(id).innerHTML=html}
const glyph=data=>'<svg width="24" height="24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">'+data.map(([tag,o])=>'<'+tag+' '+Object.entries(o).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>'
const px=n=>'<i class="pixel i'+n+'"></i>'
const button=(a,txt,icon,cls='btn',title=txt)=>`<button class="${cls}" data-do="${a}" aria-label="${title}" title="${title}">${icon?glyph(icon):''}${txt}</button>`
const read=(k,def=null)=>{try{return JSON.parse(localStorage.getItem('dbc1.'+k))??def}catch{return def}}
const save=(k,v)=>{try{localStorage.setItem('dbc1.'+k,JSON.stringify(v))}catch{toast('Cihaz depolaması dolu.')}}
const server=location.hostname==='localhost'||location.hostname==='127.0.0.1'?'http://'+location.hostname+':8790':'https://dbcraft-pixel-v1.draborneagle.workers.dev'
const repo='https://github.com/DrabornEagle/DraBornCraft2D-Pixel'

const native=location.hostname==='appassets.androidplatform.net'
let look=read('hero',defaultLook),draft,full=read('full',false),atlas,stage,toastTimer,screen='',volume=read('volume',.48),muted=read('mute',false),track=-1,music,effects=read('effects',true),audioCtx
let world,player,sim,socket,user,token=read('session',''),me,owner,connecting=false,mode='home',mapBiome=0,mark,selected,goTo,selectedId,worldTime=0,lastSent=0,lastMove='',lastSave=0,autoSave=true
let stick={x:0,y:0},down=new Set(),held=false,touchAttack=null,frameTime=0,activeAudio=false,keysVisible=read('keys',true),latest,net=false
const em=el('embers'),brush=em.getContext('2d')
const fireflies=Array.from({length:108},(_,i)=>({x:Math.random(),y:Math.random(),r:Math.random(),c:i%4===0?'#7ffff2':'#ffd66a'}))
function embers(t){
 const W=em.width,H=em.height*(em.width/em.height<=.6?.72:1)
 brush.clearRect(0,0,W,H)
 for(const [i,f] of fireflies.entries()){
  const v=t*(.018+f.r*.03)+f.y,u=v%1,k=i<41&&W>H*1.36
  const x=k?W*(.879+(.5-f.x)*(.006+.1*u)+.009*Math.sin(t+f.x*10)):W*f.x+Math.cos(v*7)*18
  const y=k?H*(.735-u*.25):H*(1-u)
  brush.globalAlpha=(.55+.43*Math.sin(v*13+i))*(k?1-u:.84)
  brush.fillStyle=f.c;brush.fillRect(x|0,y|0,2+f.r*2,2+f.r*2)
 }
 brush.globalAlpha=1
}
function resize(){em.width=innerWidth;em.height=innerHeight;stage?.size()}
resize();addEventListener('resize',resize)
function toast(msg){
 if(!msg)return
 el('toast').textContent=msg;el('toast').classList.add('show');clearTimeout(toastTimer)
 toastTimer=setTimeout(()=>el('toast').classList.remove('show'),2850)
}
function playTheme(n){
 if(n!==track){
  const prev=music
  if(prev){const fade=setInterval(()=>{prev.volume=Math.max(0,prev.volume-.04);if(prev.volume<=0){clearInterval(fade);prev.pause()}},48)}
  track=n;music=new Audio('./music/'+n+'.mp3');music.loop=true
 }
 music.volume=volume
 if(muted||document.hidden)music.pause()
 else if(activeAudio&&music.paused)music.play().catch(()=>{})
}
function beep(n=570,d=.085){
 if(!effects||!activeAudio)return
 try{
  audioCtx??=new AudioContext()
  const osc=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime
  osc.type=n<240?'triangle':'sine';osc.frequency.setValueAtTime(n,t);osc.frequency.exponentialRampToValueAtTime(n*.48,t+d)
  g.gain.setValueAtTime(.042,t);g.gain.exponentialRampToValueAtTime(.001,t+d)
  osc.connect(g).connect(audioCtx.destination);osc.start();osc.stop(t+d)
 }catch{}
}
function awaken(){activeAudio=true;playTheme(Math.max(0,track))}
addEventListener('pointerdown',awaken,{once:true});addEventListener('keydown',awaken,{once:true})
function header(){
 $('[data-do="sound"]').innerHTML=glyph(muted?VolumeX:Volume2)
 $('[data-do="fullscreen"]').innerHTML=glyph(document.fullscreenElement?Minimize:Maximize)
 set('login',glyph(UserRound)+(user?.name||'Giriş Yap'))
 set('dl',glyph(full?Check:Download))
}
header()
async function ping(){
 try{const res=await fetch(server+'/health',{cache:'no-store',signal:AbortSignal.timeout(6000)});net=(await res.json()).version===1}catch{net=false}
 el('version').classList.toggle('off',!net);set('status',latest?'Yeni sürüm mevcut':net?'Sunucu çevrimiçi':'Çevrimdışı')
}
ping()
addEventListener('online',ping);addEventListener('offline',ping)
async function updates(){
 if(server.startsWith('http:'))return
 try{
  const res=await fetch('https://api.github.com/repos/DrabornEagle/DraBornCraft2D-Pixel/releases/latest',{cache:'no-store'})
  if(res.ok){
   const v=await res.json()
   if(Number(v.tag_name?.replace(/^v/,''))>.1){latest=v.tag_name;set('status','Yeni sürüm mevcut');if(native)toast('Yeni APK güncellemesi hazırlanıyor.')}
  }
 }catch{}
}
if(!native&&'serviceWorker' in navigator&&server.startsWith('https:')){
 const prev=!!navigator.serviceWorker.controller
 navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(r=>r.update()).catch(()=>{})
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(prev&&mode==='home')location.reload()})
}
updates()
function open(id,title,icon,content,wide=false){
 screen=id;resetControls()
 el('panel').className=wide?'wide':''
 el('panel').innerHTML=`<h2 id="title">${glyph(icon)}${title}${button('close','',X,'','Kapat')}</h2>`+content
 el('veil').hidden=false
}
function close(){screen='';el('veil').hidden=true;el('panel').replaceChildren()}
function textures(){
 open('textures','Doku paketleri',Download,`<div class="row"><div>HD <small>1024 × 1024 atlas · 720p hedefi</small></div>${button('hd',full?'Seç':'Etkin',!full&&Check,full?'btn':'btn active')}</div>
 <div class="row"><div>Full HD <small>2048 × 2048 atlas · 1080p hedefi</small></div>${button('full',full?'Etkin':'İndir',full?Check:Download,full?'btn active':'cta')}</div>
 <p>Yüksek ayrıntılı 64 doku hücresi yaklaşık 1,2 MB yer tutar. Görüntü çözünürlüğü cihazına uyarlanır.</p><small id="progress"></small>`)
}
async function quality(next){
 try{
  let image
  if(next){
   set('progress','Doku paketi hazırlanıyor…')
   const key='dbc.fullhd.1'
   const cached='caches' in window?await caches.open(key):null
   const src='./art/full-hd.png'
   let res=await cached?.match(src)
   if(!res){
    res=await fetch(src)
    if(!res.ok)throw Error()
    if(cached)await cached.put(src,res.clone())
   }
   const blob=URL.createObjectURL(await res.blob())
   image=new Image();image.src=blob;await image.decode();URL.revokeObjectURL(blob)
   if(image.width!==2048)throw Error()
  }else image=await loadArt(false)
  full=next;save('full',next);atlas=image;stage?.upgrade(atlas,full);header()
  if(screen==='textures')textures()
  toast(full?'Full HD etkinleştirildi.':'HD etkinleştirildi.')
 }catch{if(el('progress'))set('progress','İndirme başarısız. Bağlantını kontrol et.');toast('HD paketi kullanılacak.');if(!atlas){full=false;save('full',false)}}
}
function settings(){
 open('settings','Ayarlar',Settings,`<div class="row"><span>Müzik</span><input aria-label="Müzik düzeyi" id="volume" type="range" min="0" max="100" value="${volume*100}">${button('sound','',muted?VolumeX:Volume2,'btn','Müziği aç veya kapat')}</div>
 <div class="row">Ses efektleri${button('effects',effects?'Açık':'Kapalı')}</div>
 <div class="row">Kontrol ipuçları${button('hints',keysVisible?'Açık':'Kapalı')}</div>
 <div class="row">Görüntü kalitesi${button('textures',full?'Full HD':'HD',Download)}</div>
 <div class="row">Ekran${button('fullscreen','Tam ekran',Maximize)}</div>
 ${button('guide','Nasıl oynanır?',Info,'btn fill')}`)
 el('volume').oninput=e=>{volume=e.target.value/100;muted=false;save('volume',volume);save('mute',false);header();playTheme(track)}
}
function guide(){
 open('guide','Gezgin rehberi',Compass,`<h3>İlk kamp</h3><p>Sol kumanda ya da WASD ile yürü. Ağaca yaklaş ve el simgesine (E) bas. Taş ve lif de toplayıp çekiçten (C) kılıç, kamp ateşi ve tezgâh üret. Kaynakları dokunarak da seçebilirsin.</p>
 <h3>Hayatta kal</h3><p>Kılıcı (F) basılı tutarak savaş. Kırmızı saldırı alanından sıçrayarak (Boşluk) kaç. Elma (Q) ile yemek ye. Gece gölgeler hızlanır. Çadır yeniden doğuş, ateş iyileşme sağlar.</p>
 <h3>Boyut kapıları</h3><p>Haritadan (M) bir geçit seç. Yakınında E ile diğer biyoma git. 2D dünyada sağa ve sola ilerle. Muhafıza yaklaş ve E ile uyandır. Üç özü birleştirerek Gökyüzü tacını döv.</p>
 <h3>Birlikte</h3><p>Çok Oyunculu bölümünden bir arkadaş ekle. İstek kabul edilince biriniz çevrimiçi dünyasını açsın, diğeri Katıl’ı seçsin. Her dünyanın envanteri ayrı kaydedilir.</p>`)
}
function hero(change=false){
 if(!change)draft={...look}
 const fields={hair:'Saç',skin:'Ten',coat:'Tunik',scarf:'Atkı'}
 open('hero','Karakterim',UserRound,`<div class="pair adapt"><div class="doll"></div><div><div class="row">Tarz<div class="pair">${button('style:-1','',ArrowLeft,'btn','Önceki')}<span style="min-width:80px;text-align:center;align-content:center">${styles[draft.style]} </span>${button('style:1','',ChevronRight,'btn','Sonraki')}</div></div>
 ${Object.entries(fields).map(([k,l])=>`<div class="row">${l}<div class="cluster">${palette[k].map((col,i)=>`<button data-do="color:${k}:${i}" aria-label="${l} ${i+1}" class="swatch ${draft[k]===i?'active':''}" style="background:${col}"></button>`).join('')}</div></div>`).join('')}
 </div></div>${button('heroSave','Görünümü kaydet',Check,'cta fill')}`,true)
 $('.doll').append(portrait(draft))
}
async function api(action,data={}){
 const r=await fetch(server+'/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,key:token,...data})})
 const res=await r.json()
 if(res.error){if(r.status===401){user=null;token='';save('session','');header()}throw Error(res.error)}
 if(res.key){token=res.key;save('session',token)}
 user=action==='logout'?null:res;header();return res
}
function login(register=false){
 if(user)return social()
 open('login',register?'Kayıt ol':'Giriş yap',UserRound,`<div class="tabs">${button('login','Giriş yap',null,!register?'active':'')}${button('register','Kayıt ol',null,register?'active':'')}</div>
 <form id="auth" class="grid"><label>Gezgin adı<input required id="username" autocapitalize="off" autocomplete="username" type="text" maxlength="18" minlength="3" placeholder="gezgin_01"></label>
 <label>Parola<input required id="password" autocomplete="${register?'new-password':'current-password'}" type="password" minlength="8" maxlength="96" placeholder="En az 8 karakter"></label>
 <small>${register?'Harf, rakam ve alt çizgi kullan. Parolanı güvenli sakla. Bu sürümde parola sıfırlama yok.':'Dünyanı aç, arkadaşlarını davet et ve birlikte hayatta kal.'}</small><button class="cta" type="submit">${register?'Hesap oluştur':'Giriş yap'}${glyph(ChevronRight)}</button></form>`)
 el('auth').onsubmit=async e=>{
  e.preventDefault();const b=e.target.querySelector('button');b.disabled=true
  try{await api(register?'register':'login',{name:el('username').value.trim().toLowerCase(),password:el('password').value});social()}catch(err){toast(err.message)}finally{b.disabled=false}
 }
}
function social(){
 if(!user)return login()
 open('social','Çok oyunculu',Users,`<div class="row"><span class="mint">${user.name}</span>${button('logout','Çıkış',LogOut)}</div>
 ${button('host','Dünyamı aç',Globe,'cta fill')}<p>5 kişilik dünya · Arkadaşların oynarken sana katılabilir.</p>
 <form class="pair" id="invite"><input type="text" id="friend" placeholder="Gezgin adı" aria-label="Arkadaş adı" autocapitalize="off" maxlength="18" required><button class="btn" style="flex:0">Ekle</button></form>
 ${user.pending.length?'<h3>İstekler</h3>':''}
 ${user.pending.map(n=>`<div class="row">${n}<div>${button('accept:'+n,'Kabul et',Check)} ${button('remove:'+n,'',X,'btn','Reddet')}</div></div>`).join('')}
 <div class="row"><strong>Arkadaşlar · ${user.friends.length}</strong>${button('online','Yenile',RefreshCw)}</div>
 ${user.friends.map(({name:n,playing})=>`<div class="row"><span>${n}</span><div class="cluster">${playing?button('join:'+n,'Katıl',Play,'cta'):'<small>Çevrimdışı</small>'}${button('remove:'+n,'',X,'btn','Arkadaşı kaldır')}</div></div>`).join('')||'<p>Arkadaşının kullanıcı adını yaz ve Ekle’ye dokun.</p>'}`)
 el('invite').onsubmit=async e=>{e.preventDefault();try{await api('add',{name:el('friend').value.trim().toLowerCase()});social();toast('Arkadaşlık isteği gönderildi.')}catch(e){toast(e.message)}}
}
if(token)api('me').catch(()=>{})
setInterval(()=>{if(screen==='social'&&user&&document.activeElement!==el('friend'))api('me').then(()=>{if(screen==='social'&&document.activeElement!==el('friend'))social()}).catch(()=>{})},15000)

function pause(){
 const names=Object.keys(world.people)
 open('pause',socket?'Çevrimiçi dünya':'Oyun duraklatıldı',Menu,`<p>${owner?owner+' · '+names.length+'/5 gezgin · '+names.join(', '):'Bu dünyadaki ilerlemen bu cihazda saklanır.'}</p>
 <div class="grid">${button('close','Devam et',Play,'cta')}${button('guide','Gezgin rehberi',Compass)}${button('settings','Ayarlar',Settings)}${button('quit','Kaydet ve ana menüye dön',LogOut)}</div>`)
}
function iconItem(id){
 const i={wood:3,stone:6,berry:9,fiber:12,ore:15,coal:16,ice:17,heart:18,soup:27,tonic:20}[id]
 const c=document.createElement('canvas');c.width=c.height=80
 let size=atlas.width/8
 c.getContext('2d').drawImage(atlas,(i%8)*size,Math.floor(i/8)*size,size,size,0,0,80,80)
 return c
}
function bag(craft=false){
 const p=player,r=world.realms[p.b]
 const things=Object.keys(p.bag).filter(k=>p.bag[k])
 const content=craft?recipes.map(rec=>{
  const [id,title,cost,desc]=rec,why=canCraft(r,p,rec)
  return `<div class="row"><div><b>${title}</b> <small>${desc}</small><small>${Object.entries(cost).map(([k,n])=>`<span class="${p.bag[k]>=n?'mint':'bad'}">${labels[k]} ${p.bag[k]||0}/${n}</span>`).join(' · ')}</small></div><button class="${why?'btn':'cta'}" data-do="make:${id}" ${why?'disabled':''}>${why||'Üret'}</button></div>`
 }).join(''):`<div class="inventory">${things.map(k=>`<div id="item-${k}">${labels[k]}<strong>${p.bag[k]}</strong></div>`).join('')||'<p>Çantan boş. Kaynak topla.</p>'}</div>
 <h3>Kuşanılanlar</h3>${recipes.filter(([k])=>p.gear[k]).map(([,t])=>t).join(' · ')||'Gezgin hançeri'}
 <h3>Muhafızlar</h3>${realms.map((r,i)=>`<div class="row"><span>${r.name} · ${r.boss}</span><span class="${p.trophies.includes(i)?'gold':'mute'}">${p.trophies.includes(i)?'Yenildi':'Bekliyor'}</span></div>`).join('')}
 ${button('eat','Yemek / İksir',Apple,'cta fill')}`
 const scroll=el('panel').scrollTop,same=screen===(craft?'craft':'bag')
 open(craft?'craft':'bag',craft?'Üretim':'Envanter',craft?Hammer:Backpack,`<div class="tabs">${button('bag','Çanta',Backpack,craft?'':'active')}${button('craft','Üretim',Hammer,craft?'active':'')}</div>${content}`,true)
 if(!craft)things.forEach(k=>el('item-'+k).prepend(iconItem(k)))
 el('panel').scrollTop=same?scroll:0
}
function saveWorld(){if(autoSave&&sim&&world)save('world',world)}
function leave(msg){
 saveWorld();close()
 const ws=socket;socket=null;ws?.close()
 mode='home';connecting=false;world=null;sim=null;player=null;owner=null;me=null;mark=null;goTo=null
 el('game').hidden=true;el('launcher').hidden=false;el('hud').hidden=el('map').hidden=true
 resetControls();playTheme(0);ping();header();toast(msg)
}
function flash(){
 const c=el('curtain');c.className='';void c.offsetWidth;c.className='flash'
}
async function start(online=false,friend){
 if(connecting||world)return
 connecting=true;close();resetControls()
 try{
  if(!atlas&&full)await quality(true)
  atlas??=await loadArt(false)
  stage??=new Stage(el('view'),el('layer'),atlas,full)
  stage.size()
  if(!online){
   me='Gezgin';world=read('world')||createWorld(Math.floor(Math.random()*4294967295))
   sim=new Simulation(world);player=sim.connect(me,look);enter()
  }else{
   if(!token){connecting=false;return login()}
   toast('Dünyaya bağlanılıyor…')
   const ws=socket=new WebSocket(server.replace(/^http/,'ws')+'/')
   const timer=setTimeout(()=>{if(!world&&socket===ws)leave('Sunucu yanıt vermedi.')},14000)
   ws.onopen=()=>ws.send(JSON.stringify({key:token,friend,look}))
   ws.onmessage=e=>{
    if(socket!==ws)return
    const msg=JSON.parse(e.data)
    if(msg.owner){me=msg.name;owner=msg.owner;return}
    if(msg.w?.people[me]){
     const first=!world
     world=msg.w;player=world.people[me]
     if(first){clearTimeout(timer);enter()}
     for(const event of msg.events)respond(event)
     if(refreshBag&&['craft','bag'].includes(screen)){refreshBag=false;bag(screen==='craft')}
    }
   }
   ws.onclose=e=>{clearTimeout(timer);if(socket===ws)leave(e.reason||'Sunucu bağlantısı kesildi.')}
  }
 }catch(err){console.error(err);leave('WebGL 2 başlatılamadı. Tarayıcıyı ve WebView’i güncelle.')}
}
function enter(){
 connecting=false;mode='game';selectedId=undefined;worldTime=0;lastMove='';close();flash()
 el('game').hidden=false;el('launcher').hidden=true;el('hud').hidden=false;el('map').hidden=true
 el('face').replaceChildren(portrait(player.look,0,false,player.gear))
 set('hudbuttons',button('map','',MapIcon,'','Harita (M)')+button('bag','',Backpack,'','Çanta (B)')+button('craft','',Hammer,'','Üretim (C)')+button('pause','',Menu,'','Menü'))
 set('action',button('jump','',ArrowUp,'jump','Sıçra')+button('attack','',Swords,'attack','Saldır')+button('use','',Hand,'use','Etkileşim'))
 set('tools',button('eat','',Apple,'','Yemek (Q)')+'<span id="useText"></span>')
 set('keys','WASD &nbsp; Yürü　 E &nbsp; Etkileş　 F &nbsp; Saldır　 Boşluk &nbsp; Sıçra　 M &nbsp; Harita')
 toast(owner?owner+' dünyasına katıldın.':'Şafak yolculuğu · '+realms[player.b].name)
}
function respond(e){
 if(e.user===me){
  toast(e.msg)
  if(e.fx==='warp'||e.fx==='phase'){flash();goTo=null;selectedId=undefined}
  if(e.fx==='warp')mark=null
  if(e.fx==='hurt')beep(125,.22)
  if(e.fx==='loot'||e.fx==='win'||e.fx==='craft')beep(1090,.16)
  if(e.fx==='hit')beep(182,.13)
  if(e.fx==='craft')el('face').replaceChildren(portrait(player.look,0,false,player.gear))
 }
 stage.event(e)
}
let refreshBag=false
function send(a,id){
 if(sim){
  sim.act(me,a,id);for(const e of sim.events.splice(0))respond(e)
  if(['bag','craft'].includes(screen))bag(screen==='craft')
 }else if(socket?.readyState===1){
  socket.send(JSON.stringify({a,id}));if(['bag','craft'].includes(screen))refreshBag=true
 }
}
function mapView(on){
 if(!player)return
 close();resetControls();mode=on?'map':'game';el('map').hidden=!on;el('hud').hidden=on
 mapBiome=player.b;selected=null;stage.panX=stage.panZ=0;stage.zoom=1;stage.filter='all'
 if(on)mapUi()
}
function mapUi(){
 set('mapnav',realms.map((r,i)=>button('biome:'+i,r.name,i===player.b?Compass:null,mapBiome===i?'active':'')).join('')+button('back','',X,'','Kapat'))
 set('maptools',button('zoom:1','',Plus,'','Yaklaş')+button('zoom:-1','',Minus,'','Uzaklaş')+button('rotate','',RotateCcw,'','Döndür')+button('center','',Compass,'','Ortala')+
 '<select id="layers" aria-label="Katman">'+['Tümü','Geçit ve görevler','Kaynaklar','Yapılar ve canlılar'].map((k,i)=>'<option value="'+['all','gates','wild','built'][i]+'">'+k+'</option>').join('')+'</select>')
 el('layers').value=stage.filter
 el('layers').onchange=e=>{stage.filter=e.target.value}
 set('mapinfo',selected?`<span>${selected.label} · ${Math.round(selected.x)}, ${Math.round(selected.z)}</span>${button('mark','İşaretle',Flag)}`:'<span>Haritayı döndürmek için sürükle · Hedef seçmek için dokun</span>'+(mark?button('unmark','',X,'','İşareti kaldır'):''))
}
function currentTarget(){
 const list=options(world,player)
 return list.find(o=>o.id===selectedId)||list[0]
}
function hud(){
 const p=player,b=p.b,r=world.realms[b],f=fold(r,b)
 const bar=(icon,value,max,c)=>`<div class="bar">${glyph(icon)}<div><i style="width:${Math.round(value*100/max)}%;background:${c}"></i></div><span>${Math.ceil(value)}</span></div>`
 set('bars',bar(Heart,p.life,maxHP(p),'#f46155')+bar(Apple,p.food,100,'#ffb74c')+bar(Zap,p.st,100,'#46e5c0'))
 set('place',`<b>${realms[b].name} · ${f?'2D':'2.5D'}</b><small>${glyph(isNight(world)?Moon:Sun)} ${world.day}. gün ${socket?' · '+Object.keys(world.people).length+'/5':''}</small>`)
 el('boss').hidden=!r.awake
 if(r.awake)set('boss',`<div>${realms[b].boss} · Evre ${r.phase} <small>${Math.ceil(r.hp)} / ${Math.ceil(r.max)}</small></div><div class="bossline"><i style="width:${r.hp*100/r.max}%"></i></div>`)
 const o=currentTarget()
 el('keys').hidden=!keysVisible||worldTime>14
 el('quest').hidden=!keysVisible||r.awake
 set('quest',p.food<30?'Yemek ye · Q':p.gear.star?'Gökyüzünün hâkimi':p.bag.heart>=3?'Gökyüzü tacını üret':!p.bag.wood&&!p.gear.blade?'Ağaca yaklaş ve odun topla':!p.gear.blade?'Kılıç üret · C':'Muhafızları yen · '+p.trophies.length+'/3')
 const text=o?(o.k==='gate'?realms[o.to].name+' geçidi':o.k==='boss'?r.awake?'Saldır · F':'Muhafızı uyandır':labels[o.k]+' topla'):'Yaklaş ve topla'
 set('useText',text+' <kbd>E</kbd>')
 el('tools').classList.toggle('ready',!!o);$('.use').classList.toggle('ready',!!o)
}
function control(t){
 const key=k=>Number(down.has(k))
 let u=stick.x+key('KeyD')+key('ArrowRight')-key('KeyA')-key('ArrowLeft')
 let v=stick.y+key('KeyS')+key('ArrowDown')-key('KeyW')-key('ArrowUp')
 const yaw=stage.yaw
 let x=u*Math.cos(yaw)+v*Math.sin(yaw),z=v*Math.cos(yaw)-u*Math.sin(yaw)
 const side=fold(world.realms[player.b],player.b)
 if(u||v)goTo=null
 if(goTo){
  let d=range(goTo,player,side)
  if(d<.46){goTo=null;x=z=0}
  else{x=(goTo.x-player.x)/d;z=side?0:(goTo.z-player.z)/d}
 }
 if(screen||mode!=='game'||document.hidden)x=z=0
 const move={a:'move',x:Math.round(x*100)/100,z:Math.round(z*100)/100,attack:mode==='game'&&!screen&&(held||down.has('KeyF'))}
 if(sim)sim.input.set(me,move)
 else if(socket?.readyState===1){
  const data=JSON.stringify(move)
  if(t-lastSent>.07&&(lastMove!==data||t-lastSent>.55)){socket.send(data);lastMove=data;lastSent=t}
 }
}
function loop(time){
 requestAnimationFrame(loop)
 time/=1000;const dt=clamp(time-frameTime,0,.1);frameTime=time
 if(mode==='home'){if(!screen)embers(time);return}
 if(!world)return
 control(time)
 if(!screen&&mode==='game'&&sim){
  sim.tick(dt);for(const e of sim.events.splice(0))respond(e)
  if(time-lastSave>5){saveWorld();lastSave=time}
 }
 worldTime+=dt
 if(!screen||socket)stage.render(world,me,time,dt,mode==='map',mapBiome,mark)
 if(mode==='game'&&!screen)hud()
 const theme=world.realms[player.b].awake?2+player.b:1
 if(theme!==track)playTheme(theme)
}
function resetControls(){stick.x=stick.y=0;held=false;joyId=null;drag=null;down.clear();goTo=null;touchAttack=null;$('#stick div').style.transform=''}
document.addEventListener('visibilitychange',()=>{saveWorld();resetControls();if(track>=0)playTheme(track)})
addEventListener('pagehide',saveWorld)
addEventListener('blur',resetControls)
addEventListener('fullscreenchange',header)
addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(screen)close();else if(mode==='map')mapView(false);else if(mode==='game')pause();return}
 if(screen||!world||e.repeat)return
 down.add(e.code)
 if(e.code==='KeyM')return mapView(mode!=='map')
 if(mode!=='game')return
 if(e.code==='KeyE')send('use',currentTarget()?.id)
 if(e.code==='KeyQ')send('eat')
 if(e.code==='Space'){e.preventDefault();send('jump')}
 if(e.code==='KeyB'||e.code==='KeyC')bag(e.code==='KeyC')
})
addEventListener('keyup',e=>down.delete(e.code))
let joyId=null,drag=null
el('game').addEventListener('pointerdown',e=>{
 const a=e.target.closest('button')?.dataset.do
 if(a==='attack'){held=true;touchAttack=e.pointerId;send('attack');return}
 if(a||e.target.closest('select'))return
 if(mode==='map')drag={x:e.clientX,y:e.clientY,id:e.pointerId,yaw:stage.mapYaw,el:stage.mapEl}
 else if(e.target.closest('#stick')){joyId=e.pointerId;joystick(e)}
 else{
  const o=stage.click(e.clientX,e.clientY)
  if(o&&o.k!=='mob'){
   selectedId=o.id
   if(options(world,player).some(v=>v.id===o.id))send('use',o.id)
   else goTo=o
  }else goTo=stage.navigate(e.clientX,e.clientY)
 }
})
function joystick(e){
 const r=el('stick').getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
 const m=Math.max(r.width*.32,Math.hypot(x,y))
 stick.x=x/m;stick.y=y/m
 $('#stick div').style.transform=`translate(${x/m*83}%,${y/m*83}%)`
}
addEventListener('pointermove',e=>{
 if(e.pointerId===joyId&&mode==='game'&&!screen)joystick(e)
 if(e.pointerId===drag?.id){
  stage.mapYaw=drag.yaw+(drag.x-e.clientX)*.009;stage.mapEl=clamp(drag.el+(e.clientY-drag.y)*.006,.32,1.46)
 }
})
function up(e){
 if(e.pointerId===touchAttack){held=false;touchAttack=null}
 if(e.pointerId===joyId){joyId=null;stick.x=stick.y=0;$('#stick div').style.transform=''}
 if(e.pointerId===drag?.id){
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7&&mode==='map'){
   selected=stage.click(e.clientX,e.clientY)||{...stage.navigate(e.clientX,e.clientY),label:'Hedef'}
   mapUi()
  }
  drag=null
 }
}
addEventListener('pointerup',up);addEventListener('pointercancel',up)
el('map').addEventListener('wheel',e=>{stage.zoom=clamp(stage.zoom-e.deltaY*.001,.65,4)})

document.addEventListener('click',async e=>{
 if(e.target===el('veil'))return close()
 const key=e.target.closest('[data-do]')?.dataset.do
 if(!key)return
 const [a,id,num]=key.split(':')
 if(a!=='attack')beep()
 try{
  switch(a){
   case 'play':return start()
   case 'sound':muted=!muted;save('mute',muted);header();playTheme(track);if(screen==='settings')settings();return
   case 'fullscreen':if(native)return toast('Oyun tam ekran modunda.');return await(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
   case 'effects':effects=!effects;save('effects',effects);return settings()
   case 'hints':keysVisible=!keysVisible;save('keys',keysVisible);return settings()
   case 'settings':return settings()
   case 'guide':return guide()
   case 'textures':return textures()
   case 'full':case 'hd':return quality(a==='full')
   case 'hero':return hero()
   case 'color':draft[id]=+num;return hero(true)
   case 'style':draft.style=(draft.style+styles.length+(+id))%styles.length;return hero(true)
   case 'heroSave':look={...draft};save('hero',look);close();return toast('Görünüm kaydedildi.')
   case 'login':return login()
   case 'register':return login(true)
   case 'online':if(token)await api('me');return social()
   case 'accept':case 'remove':await api(a,{name:id});return social()
   case 'logout':await api('logout');token='';save('session','');return close()
   case 'host':case 'join':return start(true,id)
   case 'version':return open('version','DraBornCraft 2D Pixel',Info,`<h3>v0.1 · İlk Şafak</h3><p>Üç diyar, üç muhafız ve tek bir gökyüzü. Çevrimiçi odalarda beş gezgine kadar birlikte oynayabilirsin.</p><p>${latest?'Yeni sürüm mevcut.':'Android · Kod 1'} · <a href="${repo}/releases/latest" target="_blank" rel="noopener">GitHub sürümleri</a></p><a class="cta fill" style="display:flex;align-items:center;justify-content:center;text-decoration:none" href="${repo}/releases/latest/download/DraBornCraft2D-Pixel.apk">Android APK indir</a>${button('guide','Nasıl oynanır?',Compass,'btn fill')}`)
   case 'close':return close()
   case 'quit':return leave('Dünya kaydedildi.')
   case 'bag':case 'craft':return bag(a==='craft')
   case 'make':return send('make',id)
   case 'pause':return pause()
   case 'map':return mapView(true)
   case 'back':return mapView(false)
   case 'biome':mapBiome=+id;selected=null;return mapUi()
   case 'zoom':stage.zoom=clamp(stage.zoom+.34*Number(id),.65,4);if(selected){stage.panX=selected.x;stage.panZ=selected.z}return
   case 'rotate':stage.mapYaw+=.785;return
   case 'center':stage.zoom=1;stage.panX=stage.panZ=0;stage.mapEl=.84;stage.mapYaw=.68;selected=null;return mapUi()
   case 'mark':mark={...selected,b:mapBiome};mapView(false);return toast('Hedef işaretlendi.')
   case 'unmark':mark=null;return mapUi()
   case 'use':return send('use',currentTarget()?.id)
   case 'eat':case 'jump':return send(a)
  }
 }catch(err){toast(a==='fullscreen'?'Cihaz tam ekranı desteklemiyor.':err.message)}
})
requestAnimationFrame(loop)

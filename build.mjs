import {build} from 'esbuild'
import {mkdir,cp,writeFile,readdir,readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {createServer} from 'node:http'
import {extname,resolve} from 'node:path'

await mkdir('dist/fonts',{recursive:true})
await cp('web','dist',{recursive:true})
for(const [font,num] of [['normal',600],['bold',700]])for(const subset of ['','-ext'])
 await cp('node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin'+subset+'-'+num+'-normal.woff2','dist/fonts/'+font+subset+'.woff2')
await cp('node_modules/@fontsource/barlow-condensed/LICENSE','dist/fonts/LICENSE.txt')
await build({entryPoints:['src/app.js'],bundle:true,minify:true,format:'esm',target:'es2020',outfile:'dist/app.js',legalComments:'eof'})
const files=(await readdir('dist',{recursive:true,withFileTypes:true})).filter(e=>e.isFile()&&!['sw.js','build.json'].includes(e.name)).map(e=>e.parentPath.replace(/^dist/,'')+'/'+e.name).sort()
const hash=createHash('sha256')
for(const file of files)hash.update(await readFile('dist'+file))
const id=hash.digest('hex').slice(0,12)
await writeFile('dist/build.json',JSON.stringify({id,version:'0.1',android:1}))
await writeFile('dist/sw.js',`const CACHE="draborn-pixel-${id}"
const files=${JSON.stringify(files.filter(s=>!s.includes('full-hd')).map(f=>'.'+f))}
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener("activate",e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith("draborn-pixel-")&&k!==CACHE)await caches.delete(k)
 await clients.claim()
})()))
self.addEventListener("fetch",e=>{
 const url=new URL(e.request.url)
 if(e.request.method!=='GET'||!url.href.startsWith(self.registration.scope)||url.pathname.endsWith('build.json'))return
 const key=e.request.mode==='navigate'?new URL('index.html',self.registration.scope).href:e.request
 e.respondWith(caches.open(CACHE).then(async c=>(await c.match(key,{ignoreSearch:true}))||fetch(e.request)))
})`)
console.log('DraBornCraft 0.1 · '+id)
if(process.argv.includes('dev')){
 const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2'}
 createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost')
  const path=resolve('dist','.'+(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname))
  try{
   if(!path.startsWith(resolve('dist')+'/'))throw Error()
   const data=await readFile(path)
   res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','Cache-Control':'no-store'})
   res.end(data)
  }catch{res.writeHead(404);res.end()}
 }).listen(3000,'127.0.0.1')
}

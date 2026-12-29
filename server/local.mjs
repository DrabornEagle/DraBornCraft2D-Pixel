import {Miniflare} from 'miniflare'
import {build} from 'esbuild'
export async function worker(){
 const {outputFiles}=await build({entryPoints:['server/worker.js'],bundle:true,format:'esm',external:['cloudflare:workers'],write:false,minify:true})
 return outputFiles[0].text
}
export async function start(port=8790){
 const mf=new Miniflare({workers:[{name:'local',modules:true,compatibilityDate:'2026-06-01',script:await worker(),durableObjects:{LOBBY:{className:'EagleLobby',useSQLite:true}},bindings:{DEV:'true'}}],port})
 await mf.ready
 return mf
}
if(process.argv[1]?.endsWith('local.mjs'))await start()

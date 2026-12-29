// Capture real game frames at simulated time intervals for the repository guide.
import {chromium} from 'playwright'
import {createWorld,spawn} from '../src/world.js'
import {mkdir} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const p=await browser.newPage({viewport:{width:800,height:450}})
await mkdir('.playwright/frames',{recursive:true})
try{
 const w=createWorld(18644),player=spawn(w,'Gezgin')
 player.x=12.45;player.gear.blade=true;player.gear.vest=true
 await p.addInitScript(world=>{
  localStorage.setItem('dbc1.world',JSON.stringify(world))
  localStorage.setItem('dbc1.mute','true')
  localStorage.setItem('dbc1.keys','false')
  const raf=window.requestAnimationFrame.bind(window)
  let frames=[],time=0
  window.requestAnimationFrame=fn=>frames.push(fn)
  window.step=(n=1)=>{for(let i=0;i<n;i++){time+=83.333;frames.splice(0).forEach(fn=>fn(time))}}
  window.waitCanvas=()=>new Promise(resolve=>raf(()=>raf(()=>resolve())))
 },w)
 await p.goto('http://127.0.0.1:3000/',{waitUntil:'domcontentloaded'})
 await p.evaluate(()=>document.querySelector('[data-do="play"]').click())
 await p.waitForFunction(()=>!document.getElementById('game').hidden,{},{polling:250})
 await p.evaluate(async()=>{await document.fonts.ready;window.step(18)})
 await p.keyboard.press('e')
 await p.evaluate(()=>window.step(40))
 await p.keyboard.down('f')
 for(let i=0;i<55;i++){
  if(i===6)await p.keyboard.press('Space')
  if(i===28)await p.keyboard.up('f')
  if(i===39)await p.keyboard.press('Space')
  await p.evaluate(async()=>{window.step();await window.waitCanvas()})
  await p.screenshot({path:'.playwright/frames/'+String(i).padStart(3,'0')+'.png',timeout:60000})
  if(i%10===0)console.log('frame',i)
 }
}finally{await browser.close()}
execFileSync('ffmpeg',['-v','error','-y','-framerate','12','-i','.playwright/frames/%03d.png','-filter_complex','[0:v]split[v][s];[s]palettegen=stats_mode=diff[p];[v][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle','-loop','0','docs/fold.gif'])

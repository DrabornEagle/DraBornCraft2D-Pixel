import {chromium} from 'playwright'
import {createWorld,spawn} from '../src/world.js'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const launchUrl=process.env.URL||'http://127.0.0.1:3000/'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const errors=[]
try{
 const p=await browser.newPage({viewport:{width:1200,height:675}})
 p.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error')console.warn(m.text().slice(0,300))})
 await mkdir('.playwright',{recursive:true})
 const cap=async (n,t=650)=>{await p.waitForTimeout(t);await p.screenshot({path:'.playwright/'+n+'.png',timeout:90000});console.log('captured',n)}
 const tap=async id=>p.locator('[data-do="'+id+'"]').first().click({timeout:45000})
 await p.goto(launchUrl,{waitUntil:'domcontentloaded'})
 await cap('menu',1400)
 await tap('hero');await tap('style:1');await tap('color:scarf:2');await cap('hero',300);await tap('heroSave')
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('dbc1.hero')).style),1)
 await tap('textures');await tap('full')
 await p.waitForFunction(()=>localStorage.getItem('dbc1.full')==='true')
 await tap('hd');await p.waitForFunction(()=>localStorage.getItem('dbc1.full')==='false')
 await tap('close')
 const w=createWorld(18644);let player=spawn(w,'Gezgin')
 player.x=5.8;player.gear.blade=true
 await p.evaluate(w=>{localStorage.setItem('dbc1.world',JSON.stringify(w));localStorage.removeItem('dbc1.hero')},w)
 await p.reload({waitUntil:'domcontentloaded'})
 await tap('play')
 await p.waitForSelector('#useText',{timeout:45000})
 await cap('grove',1500)
 await p.keyboard.press('e')
 await p.waitForFunction(()=>document.querySelector('#place').textContent.includes('Köz'))
 await cap('ash',4500)
 await p.keyboard.press('m');await tap('biome:2');await cap('map',1300)
 await tap('back');await tap('pause');await tap('quit')
 player.x=13;player.z=0
 await p.evaluate(w=>localStorage.setItem('dbc1.world',JSON.stringify(w)),w)
 await tap('play');await p.waitForTimeout(800);await p.keyboard.press('e')
 await p.waitForSelector('#boss:not([hidden])')
 await cap('boss',1400)
 await p.keyboard.down('f')
 await p.waitForFunction(()=>document.querySelector('#boss').textContent.includes('Evre 2'),{},{timeout:65000})
 await p.keyboard.up('f')
 await cap('phase',2500)
 await tap('pause');await tap('quit')
 await p.setViewportSize({width:390,height:844})
 await cap('phone')
 assert.deepEqual(errors,[])
}finally{await browser.close()}

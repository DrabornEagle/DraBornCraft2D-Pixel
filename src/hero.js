export const palette={
 hair:['#332734','#7b4235','#d99c45','#dde2ec','#ab3c20','#26878b'],
 skin:['#f4b278','#ffe0b1','#b97850','#7d4638','#ed9563','#493640'],
 scarf:['#ec3c27','#ffbd31','#27f5d7','#75c6ff','#98e048','#ff76a1'],
 coat:['#156174','#393f68','#9a3433','#3a813d','#c49151','#586e8b']
}
export const styles=['Rüzgâr','Örgü','Kapüşon','Kıvılcım','Taç','Miğfer']
export const defaultLook={hair:0,skin:0,scarf:0,coat:0,style:0}
function tone(hex,s){
 return '#'+[1,3,5].map(i=>Math.min(255,Math.floor(parseInt(hex.slice(i,i+2),16)*s)).toString(16).padStart(2,'0')).join('')
}
export function portrait(look={},frame=0,hit=false,gear={}){
 const c=document.createElement('canvas');c.width=48;c.height=48
 const g=c.getContext('2d')
 const box=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 const edge='#091626',metal='#abbcca',tan='#864d37',gold='#ffca57'
 const hair=palette.hair[look.hair||0],skin=palette.skin[look.skin||0],red=palette.scarf[look.scarf||0],coat=palette.coat[look.coat||0]
 const y=frame%2
 for(let i of [-1,1]){
  let x=(i<0?17:25)+(frame===2?2:frame===1?-2:0)*i
  box(x,34,7,12,edge);box(x+1,35,5,5,'#33465b');box(x+1,40,5,4,tan);box(x+1,42,5,1,gold);box(x,44,8,2,edge)
 }
 g.translate(0,-y)
 for(let i=0;i<18;i++){
  let k=24+Math.round(Math.sin(i*.4+frame)*2)+Math.floor(i*.35)
  box(19-i,k,1,6,edge);box(19-i,k+1,1,i<13?4:3,red);box(19-i,k+4,1,1,tone(red,.62))
 }
 box(14,23,19,16,edge);box(16,25,15,12,coat);box(17,27,6,9,tone(coat,1.45))
 box(25,26,2,10,tone(coat,.6));box(15,32,18,3,tan);box(24,32,4,3,gold);box(25,33,2,1,edge)
 box(12,25,6,10,edge);box(13,27,4,6,tan);box(14,29,4,2,gold)
 box(16,25,6,9,edge);box(17,26,4,5,gear.vest?metal:coat);box(17,32,4,3,skin)
 box(29,26,6,8,edge);box(30,28,4,5,coat);box(31,32,4,3,skin)
 if(gear.vest){box(21,27,10,4,metal);box(22,28,8,1,'#eefafa')}
 g.save();g.translate(34,32);g.rotate(hit?1.25:.26)
 box(-1,-5,3,9,tan);box(-5,-6,11,3,gold);box(-2,-19,5,13,edge)
 box(-1,-20,3,14,gear.storm?'#44f7ef':metal);box(-1,-20,1,14,'#ffffff');box(0,-22,1,3,'#def9ff')
 g.restore()
 box(15,8,20,15,edge);box(18,20,15,5,edge)
 box(17,13,17,8,skin);box(22,18,10,5,skin);box(17,17,4,4,tone(skin,.8))
 box(24,16,2,4,edge);box(31,16,2,4,edge);box(24,16,1,1,'white');box(31,16,1,1,'white')
 box(27,21,3,1,tone(skin,.65))
 const style=look.style||0
 if(style===1){box(11,8,8,15,edge);box(12,9,6,13,hair);box(11,22,5,5,hair);box(11,18,8,2,red)}
 if(style===2||style===5){
  const col=style===2?coat:metal
  box(12,7,24,10,edge);box(16,4,16,4,edge);box(14,8,21,6,col);box(17,5,14,6,col);box(14,13,6,8,col);box(15,10,20,2,tone(col,1.5))
  box(22,6,2,8,gold);if(style===5)box(23,2,4,9,red)
 }else{
  box(12,8,23,6,edge);box(16,4,15,7,edge);box(14,9,20,4,hair);box(17,5,13,7,hair)
  box(14,11,7,6,hair);box(20,12,3,7,hair);box(27,10,3,5,hair);box(17,8,11,2,tone(hair,1.65))
  for(let i=0;i<4;i++){
   const x=10+6*i,h=style===3?1:4+i%3*2
   box(x,h,3,5,hair);box(x+2,h+2,4,5,hair);box(x,h,2,1,tone(hair,1.6))
  }
 }
 if(style===4||gear.star){box(14,10,21,3,gold);for(let x of [14,23,32])box(x,6,3,4,gold);box(23,10,3,2,'#30e6e0')}
 box(15,22,12,4,tone(red,.65));box(17,23,16,3,red);box(19,24,10,1,tone(red,1.38))
 return c
}

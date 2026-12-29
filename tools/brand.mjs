import {ink,rand} from './pixels.mjs'
const letters={
 D:['1111110','0111111','0110011','0110011','0110011','0110011','0110011','0111111','1111110'],
 R:['1111110','1111111','1100011','1100011','1111110','1111100','1101110','1100111','1100011'],
 A:['0011100','0111110','1110111','1100011','1100011','1111111','1111111','1100011','1100011'],
 B:['1111110','1111111','1100011','1100011','1111110','1100011','1100011','1111111','1111110'],
 O:['0111110','1111111','1100011','1100011','1100011','1100011','1100011','1111111','0111110'],
 N:['1100011','1110011','1110011','1111011','1111111','1101111','1100111','1100111','1100011'],
 C:['0111110','1111111','1100011','1100000','1100000','1100000','1100011','1111111','0111110'],
 F:['1111111','1111111','1100000','1100000','1111110','1111110','1100000','1100000','1100000'],
 T:['11111111','11111111','00011000','00011000','00011000','00011000','00011000','00011000','00011000']
}
const logo=ink(239,108)
function word(text,start,y,s,gold){
 const mask=new Set(),key=(x,y)=>x+y*1000
 let left=start
 for(const ch of text){
  let shape=letters[ch]
  shape.forEach((row,j)=>[...row].forEach((b,i)=>{
   if(b==='1')for(let v=0;v<s;v++)for(let u=0;u<s;u++)mask.add(key(left+i*s+u,y+j*s+v))
  }))
  left+=(shape[0].length+1)*s
 }
 const has=(x,y)=>mask.has(key(x,y))
 const layer=ink(239,108)
 const shades=gold?['fffccc','ffeb89','ffcf4a','ffae26','f08819','bd521c','79341e','ffdb66']:['ffffff','fffce4','f3f4e0','d9e4d9','b5cace','8ba5b1','557280','e8f8f2']
 for(let n of mask){
  const x=n%1000,v=Math.floor(n/1000)
  let i=!has(x,v-1)||!has(x-1,v)?0:!has(x,v+1)||!has(x+1,v)?5:!has(x,v+2)||!has(x+2,v)?4:v-y<4?1:v-y<17?2:v-y<28?3:4
  if(i===2&&rand(45)===1)i=1
  if(i===3&&rand(17)===1)i=4
  layer.dot(x,v,shades[i])
 }
 layer.outline(gold?'59251a':'2f4958',1)
 layer.outline(gold?'9c3816':'48677a',1,3)
 layer.outline('081625',2,1)
 layer.outline('081625',1)
 logo.blit(layer.image,0,0)
}
function gem(g,x,y,s){
 const part=(p,c)=>g.poly(p.map((v,i)=>v*s+(i%2?y:x)),c)
 part([0,-7,5,-1,5,1,0,8,-5,1,-5,-1],'092637')
 part([0,-6,4,0,0,6,-4,0],'6bfffb')
 part([0,-5,0,1,-3,0],'eafffd')
 part([0,1,4,0,0,6],'008caa')
 part([0,1,-4,0,0,5],'00d9d3')
 part([0,-3,1,0,0,3,-1,0],'24ebec')
}
for(const dir of [-1,1]){
 const wing=(p,c)=>logo.poly(p.map((v,i)=>i%2?v:119+dir*v),c)
 for(let i=0;i<3;i++){
  let d=3+i*5,l=49-i*9
  wing([2,d+9,l,d-1,l-8,d+5,1,d+11],'061927')
  wing([3,d+7,l-2,d,l-10,d+4,2,d+10],['ffe68a','ffb734','e58123'][i])
  let x=v=>119+dir*v
  logo.line(x(86),64+i*7,x(115-i*7),58+i*8,'061927',3)
  logo.line(x(87),64+i*7,x(114-i*7),58+i*8,i===0?'ffe992':'db872e',2)
 }
}
gem(logo,119,13,2)
word('DRABORN',9,25,4,false)
word('CRAFT',39,64,4,true)
logo.save('web/art/logo.png')

const sheet=ink(24*8,24)
for(let i=0;i<8;i++){
 let g=ink(24,24),{box:b,line:l,oval:o,poly:p,dot:d}=g
 const edge='101e32',w='fbfff4',hi='ffdf6d',gold='f7a22b',shade='a34923',a='48f9e2',c='109dbb'
 if(i===0){
  p([7,14,18,3,21,3,21,6,10,17],'eafff6');l(9,16,20,5,'4e96b4',2);l(9,15,20,4,w);l(7,16,3,20,shade,2)
  l(5,11,12,18,shade,2);l(5,10,13,18,hi,2);b(2,19,3,3,gold);b(7,14,3,3,c);d(8,14,a)
 }else if(i===1){
  for(let j=0;j<2;j++){
   const x=15-7*j,y=7+3*j,h=[hi,a][j],m=[gold,c][j]
   o(x,y+10,6,3,edge);b(x-5,y+6,10,5,m);b(x-3,y+5,6,5,h);b(x-4,y-4,8,9,edge);b(x-3,y-3,6,7,m);b(x-3,y-3,5,5,h);b(x-2,y-3,2,1,w)
  }
 }else if(i===2){
  b(5,8,14,10,'557f96');b(6,5,12,7,'b3d9df');b(8,4,8,6,'d3edeb');b(6,7,4,4,w);b(6,12,12,6,edge);b(7,13,9,1,a);b(10,2,4,9,gold);b(11,2,2,9,hi);b(4,10,16,2,hi);b(4,12,2,6,gold);b(18,12,2,6,gold);p([10,11,13,11,12,20,11,20],gold)
 }else if(i===3){
  for(let j=0;j<8;j++){let t=j*Math.PI/4;b(10+Math.round(Math.cos(t)*8),10+Math.round(Math.sin(t)*8),4,4,'96b7cc')}
  o(12,12,8,8,'87a8bf');o(12,11,7,7,'deeff2');o(12,12,5,5,'61829b');o(12,12,3,3,edge)
 }else if(i===4){
  for(let sign of [-1,1])for(let j=0;j<3;j++){
   p([12,9+j*3,12+sign*(11-2*j),4+j*4,12+sign*(9-2*j),8+j*4,12,13+j*3],[w,a,c][j])
  }
  gem(g,12,12,1)
 }else if(i===5){
  p([3,8,12,3,21,8,21,17,12,22,3,17],'966135');p([3,7,12,2,21,7,12,13],'96ec5e');p([3,7,12,12,12,16,3,11],'57b047');p([12,13,21,7,21,12,12,17],'2c7947');b(5,12,2,3,'cb8944');b(14,16,2,2,'6a4129')
 }else if(i===6)gem(g,12,11,1)
 else{
  b(4,7,16,12,'9b562d');b(6,5,12,12,'d5813e');b(4,9,16,3,'fbba57');b(10,10,4,5,hi);b(11,11,2,2,edge)
 }
 g.outline('0a1b2a',1)
 sheet.blit(g.image,24*i,0)
 if(i===4){
  const icon=ink(192,192);icon.box(0,0,192,192,'091c2c')
  for(let x=0;x<24;x++)for(let y=0;y<24;y++){
   const t=(x+y*24)*4
   if(g.image.data[t+3])icon.box(x*8,y*8,8,8,g.image.data.readUInt32BE(t)>>>8)
  }
  icon.save('web/art/icon.png')
 }
}
sheet.save('web/art/icons.png')

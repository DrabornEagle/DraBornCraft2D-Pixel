// Original indexed pixel art for the two texture tiers. A cell is 128 or 256 px.
import {ink,rand,choose} from './pixels.mjs'
const leaf=[
 ['0b303b','10483f','13634c','228052','379b50','6dba50','a8d75a','e8ee7c'],
 ['421e2a','74212a','9c2f22','bd401d','e05a18','fd861c','ffbb29','ffeb73'],
 ['102c48','155070','13748a','2e92a7','65c4cc','a6e0e7','dcf6fc','ffffff']]
const stone=['142439','30435b','445d74','678799','86a8b5','bbd2db','f4f9f8']
const bark=['22192a','412431','6b3930','905335','b57242','f1ae60','ffe987']
const crystal=['054264','107890','11b9ba','30eadc','81fff0','defffb','ffffff']
for(let s of [1,2]){
 const sheet=ink(1024,1024,s)
 for(let slot=0;slot<64;slot++){
  const g=ink(128,128,s),{line:l,poly:p,oval:o,box:q,dot:d}=g
  const b=slot%3,A=leaf[b],K='0a172a',F=leaf[1],C=crystal
  function jewel(x,y,h,w,T=C){
   p([x-w,y,x,y-h,x+w,y,x,y+h],T[1])
   p([x-w,y,x,y-h,x,y+2],T[5]);p([x,y-h+2,x+w-1,y,x,y+1],T[3])
   p([x-w,y,x,y+h,x,y+1],T[2]);l(x,y-h,x-1,y-2,T[6],1)
  }
  function shard(x,y,X,Y,w,T=C){
   p([x-w,y,x+w,y,X+w,Y+9,X,Y,X-w,Y+8],T[1])
   p([x-w,y,x,y-1,X,Y,X-w,Y+8],T[3])
   p([X-w,Y+8,X,Y,X+w,Y+9,X,Y+13],T[5])
   l(X-w,Y+8,x-w,y,T[6]);l(X,Y+13,x,y-1,T[4])
  }
  function nugget(x,y,w,h,T){
   p([x-w,y-4,x-w+4,y-h+6,x+2,y-h,x+w-3,y-h+5,x+w,y-1,x,y+3],T[1])
   p([x-w,y-4,x-w+4,y-h+6,x+2,y-h,x+4,y-6],T[3])
   p([x-w+4,y-h+6,x,y-h,x+w-3,y-h+5,x+6,y-h+9,x-5,y-h+9],T[5])
   l(x-w+3,y-h+7,x-1,y-h,T[6],1)
   for(let i=0;i<w;i++)q(x+rand(w+4)-w*.6,y-h+6+rand(h-6),1+rand(3),1,T[rand(4)+1])
  }
  function clump(x,y,w,h,v,T=A){
   o(x,y,w,h,T[v])
   for(let i=0;i<45;i++){
    const a=rand(w*2)-w,dy=rand(h*2)-h
    if(a*a/w/w+dy*dy/h/h>1)continue
    let n=Math.min(7,v+Math.floor(1.8-dy/h-a/w*.65+rand(3)*.55))
    o(x+a,y+dy,rand(5)+2,rand(3)+1,T[n])
    q(x+a-2,y+dy-1,rand(4)+1,1,T[Math.min(7,n+1)])
    if(rand(6)===1)d(x+a-3,y+dy-2,T[7])
   }
  }
  if(slot<6){
   for(let i=-1;i<=1;i++)l(62,103,60+i*(14+rand(6)),114,bark[2],6)
   p([51,114,58,102,60,44,67,44,70,99,77,114,64,120],bark[1])
   for(let x=58;x<69;x++)l(x,105+rand(9),65+(x-64)*.5,43,bark[rand(3)+(x<62?2:1)],2)
   for(let i of [-1,1])l(62,89,61+i*25,52,bark[2],4)
   if(slot<3){
    for(let j=3;j>=0;j--){
     let w=17+j*7,y=27+j*16
     p([64-w,y+8,64,y-27,64+w,y+8,64,y+17],A[1])
     for(let i=-w;i<w;i+=5)clump(64+i,y-Math.abs(i)*.08+rand(5),6,5,Math.max(0,2-Math.floor(i/15)-rand(2)))
     for(let i=-w*.7;i<w*.7;i+=8)clump(64+i,y-9+rand(4),8,6,i<0?3:1)
    }
    p([54,20,64,3,72,19,62,25],A[4]);l(64,4,56,18,A[6],2)
   }else{
    for(let j=0;j<23;j++){
     const t=j/22*Math.PI*2,x=64+Math.cos(t)*38,y=54+Math.sin(t)*29
     clump(x,y,16,14,Math.max(0,Math.floor(2-(x-60)/35-(y-50)/24)))
    }
    for(let j=0;j<22;j++)clump(40+rand(48),15+rand(51),14,11,1+rand(3))
    for(let j=0;j<10;j++)l(32+rand(58),70,34+rand(50),86+rand(9),A[1])
   }
   for(let i=0;i<9;i++)l(48+rand(30),116,46+rand(34),108+rand(6),A[3+rand(4)],2)
  }else if(slot<9){
   nugget(58,109,40, 50,stone);nugget(86,113,23,32,stone);nugget(37,117,21,26,stone)
   clump(41,79,13,6,1);clump(91,92,9,4,1)
  }else if(slot<12){
   for(let j=0;j<23;j++)clump(26+rand(73),78+rand(32),14,10,rand(4))
   for(let j=0;j<34;j++){let x=30+rand(72),y=75+rand(35);o(x,y,3,4,'9e1531');o(x,y-1,3,2,'f6373d');q(x-1,y-2,2,2,'ffed9d')}
  }else if(slot<15){
   for(let j=0;j<36;j++){
    let x=60+rand(80)-36,y=39+rand(68)
    l(60+rand(30)-15,117,x,y,A[3+rand(4)],2);if(j%3===0)l(x,y,x+(x<63?-4:4),y-11,bark[4+rand(3)],4)
   }
  }else if(slot<18){
   const T=[C,F,leaf[2]][b]
   nugget(64,114,44,35,stone)
   shard(62,109,69,29,12,T);shard(50,111,32,53,10,T);shard(76,111,98,69,8,T)
   nugget(60,116,19,21,stone)
  }else if(slot<21){
   const T=[C,F,leaf[2]][b]
   for(let a=0;a<6.28;a+=.025){let x=64+Math.cos(a)*39,y=62+Math.sin(a)*44;o(x,y,9,8,K)}
   for(let i=0;i<24;i++){
    const a=Math.PI*i/12,x=60+Math.round(Math.cos(a)*39),y=58+Math.round(Math.sin(a)*44)
    q(x-3,y-4,15,17,stone[1]);q(x-3,y-4,13,13,stone[3]);q(x-2,y-4,11,2,stone[5])
    if(i%3===0)jewel(x+3,y+3,5,3,T)
   }
   for(let a=0;a<6.28;a+=.022){q(63+Math.cos(a)*30,62+Math.sin(a)*34,3,3,T[4]);d(64+Math.cos(a)*28,62+Math.sin(a)*32,T[6])}
   for(let i of [0,1,2,3]){q(36-i*5,98+6*i,56+i*10,6,stone[1]);q(36-i*5,98+6*i,56+i*10,2,stone[4])}
   jewel(64,14,13,8,T);jewel(64,60,16,9,T)
  }else if(slot===21){
   // Yutakök, a vortex nested inside a walking root crown
   for(let sign of [-1,1]){
    for(let i=0;i<15;i++){
     const x=62+sign*(32+rand(27)),y=8+rand(108),v=rand(3)+1
     l(60,55,x-sign*8,y+13,bark[1],6);l(x-sign*8,y+13,x,y,bark[v],4);l(x-sign*8,y+13,x,y,bark[4])
     if(i%2===0)clump(x,y+4,6,4,1)
    }
   }
   o(64,58,39,39,K)
   for(let i=0;i<7;i++)for(let j=0;j<62;j++){
    const t=i*.898+j*.027,x=62+Math.cos(t)*(47-.44*j),y=56+Math.sin(t)*(47-.44*j)
    q(x,y,5,6,j<40?bark[i%3+1]:F[4]);d(x,y,F[5])
   }
   o(64,59,24,21,K);o(64,58,19,13,'b63912');o(64,58,17,9,'ffb71a');o(64,58,11,7,'fff6a0');o(64,58,4,10,K)
   for(let i=0;i<7;i++)p([43+i*6,72,47+i*6,78+rand(6),49+i*6,72],bark[6])
   for(let i of [-1,1])shard(64+i*18,43,64+i*27,7,7,bark)
  }else if(slot===22){
   for(let sign of [-1,1]){
    for(let i=0;i<12;i++){
     let x=64+sign*(61-i*3),y=6+i*6
     p([62,76,64+sign*34,28+i*3,x,y,x-sign*5,y+25,64+sign*22,86],F[1])
     p([64+sign*21,66,x,y,x-sign*9,y+20,64+sign*30,68],F[4]);l(x,y,64+sign*31,y+22,F[6],2)
    }
    for(let j=0;j<4;j++)shard(64+sign*5,89,64+sign*(14+j*4),43+j*6,6,F)
    l(64+sign*7,80,64+sign*22,103,F[5],4)
   }
   for(let j=0;j<7;j++)o(64,101-j*6,6+j*2,11,[F[3],F[5],F[2]][j%3])
   shard(61,55,68,10,12,F);o(64,51,12,16,F[6]);p([48,42,80,42,64,56],K)
   l(55,46,60,48,C[4],2);l(72,46,67,48,C[4],2);jewel(64,59,10,6,F);jewel(64,81,10,6)
  }else if(slot===23){
   for(let v of [-1,1])for(let i=0;i<6;i++)shard(63+v*20,82-i*4,63+v*(54-i*7),80-i*14,7,leaf[2])
   o(64,64,44,29,stone[2]);o(64,70,41,25,leaf[2][5]);o(64,58,39,23,leaf[2][2]);o(64,53,34,17,leaf[2][3])
   for(let i of [-1,1]){
    o(64+23*i,66,10,7,K);o(64+23*i,65,6,4,C[4]);shard(64+24*i,82,64+43*i,101,6,C)
    for(let j=1;j<4;j++)shard(64+i*8*j,46,64+i*(11*j),5+j*6,5,C)
   }
   for(let i=-4;i<5;i++)l(64+i*4,82,64+i*3,90,stone[3])
   jewel(64,53,15,10)
  }else if(slot<27){
   for(let v of [-1,1])shard(64+v*18,74,64+v*27,45,6,stone)
   o(64,90,34,24,K);o(64,81,29,22,stone[1]);o(63,85,27,18,K)
   for(let v of [-1,1]){l(64+17*v,78,64+8*v,82,'ff4925',6);q(64+12*v,81,3,5,'ffdf73');o(64+v*21,111,9,7,stone[1])}
   jewel(64,62,8,4,[C,F,leaf[2]][b])
  }else if(slot===27){
   for(let i=0;i<4;i++)nugget(39+16*i,112,14,15,stone)
   for(let j=0;j<4;j++)l(29,96+j*5,95,92+j*3,bark[j+1],7)
   for(let i=0;i<15;i++){let x=37+rand(49);shard(x,98+rand(8),x+rand(17)-9,44+rand(41),8,F)}
  }else if(slot===28){
   p([10,109,48,29,83,42,118,115,44,118],bark[3])
   p([10,109,48,29,82,114],bark[5]);p([25,110,48,45,65,114],K);l(48,32,82,114,bark[6],3)
   l(48,30,84,42,'da3222',6);l(43,24,88,116,bark[2],3)
  }else if(slot<32){
   if(slot===31){q(25,56,78,59,bark[1]);q(28,58,72,52,bark[3]);q(25,59,78,6,bark[5]);q(25,80,78,5,bark[1]);for(let x of [32,87])q(x,57,8,55,F[5]);q(56,76,16,17,F[6]);q(61,81,6,8,K)}
   if(slot===29){for(let x of [25,88])q(x,80,11,36,bark[2]);q(16,62,96,25,bark[2]);q(16,62,96,12,bark[4]);nugget(74,61,19,23,stone);l(33,56,59,39,bark[4],6);l(52,31,63,46,stone[4],9)}
   if(slot===30)for(let x=21;x<=100;x+=13){p([x,114,x,48,x+6,36,x+11,48,x+11,114],bark[3]);q(x,48,3,66,bark[4]);q(x,37,8,6,bark[5])}
  }else if(slot<36){
   for(let i=0;i<32;i++){const x=22+rand(76),y=100+rand(17);l(x,y,x+rand(13)-7,y-rand(17),A[rand(5)+2],2);if(i%5===0)q(x,y-15,4,4,choose(['ffcf58','fff1d1','fb6261']))}
  }else if(slot<48){
   const T=[['5aa753','63ad52','76b954','97c852','549c56','448d52'],['a95532','ba613a','c67441','ee9754','9d4833','913c32'],['86c7db','a2d9e7','bfebed','d7f7f1','72c0d6','6aaacb']][b]
   q(0,0,128,128,T[1])
   for(let i=0;i<225;i++){let x=rand(128),y=rand(128);q(x,y,rand(12)+2,rand(6)+2,choose([T[0],T[1],T[2]]))}
   for(let i=0;i<240;i++){let x=rand(128),y=rand(128);q(x,y,rand(4)+1,1,choose(T));if(i%6===1)q(x-1,y-2,1,3,T[3])}
  }else if(slot<51){
   for(let i=0;i<11;i++)for(let j=0;j<6;j++){let x=(i%2)*14-25+j*29,y=12*i;q(x,y,30,13,K);q(x+1,y,28,12,[bark,F,stone][b][rand(3)+1]);q(x+2,y,21,2,[bark,F,stone][b][4])}
  }else {
   const x=64,y=64
   for(let i=0;i<23;i++)l(64+rand(9),116,30+rand(65),69+rand(37),A[2+rand(5)],2)
   if(slot<54)for(let j=0;j<10;j++)clump(40+rand(50),88+rand(20),8,6,1)
   if(slot>=54&&slot<57)for(let j=0;j<7;j++)nugget(31+rand(62),82+rand(29),13,14,stone)
   if(slot>=57)for(let j=0;j<12;j++){let x=28+rand(76),y=63+rand(47);o(x,y,4,4,choose([F[6],C[6],A[6]]));q(x-1,y-1,3,3,F[4])}
  }
  if(slot<32)g.outline(K,1)
  // Half-pixel texture flecks in the optional 2x atlas.
  if(s===2){
   for(let i=0;i<4500;i++){
    let j=rand(256*256)*4,amount=rand(35)-16
    if(g.image.data[j+3])for(let c=0;c<3;c++)g.image.data[j+c]=Math.min(255,Math.max(0,g.image.data[j+c]+amount))
   }
  }
  sheet.blit(g.image,128*(slot%8),128*Math.floor(slot/8))
 }
 sheet.save('web/art/'+(s===1?'hd':'full-hd')+'.png')
}


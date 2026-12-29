import {PNG} from 'pngjs'
import {writeFileSync} from 'node:fs'
import {rng} from '../src/world.js'
export const random=rng(71215)
export const rand=n=>Math.floor(random()*n)
export const choose=a=>a[rand(a.length)]
export function ink(width,height,scale=1){
 const image=new PNG({width:width*scale,height:height*scale})
 const color=c=>typeof c==='string'?parseInt(c.replace('#',''),16):c
 function dot(x,y,c,s=scale){
  x=Math.round(x*scale);y=Math.round(y*scale)
  c=color(c)
  for(let u=x;u<x+s;u++)for(let v=y;v<y+s;v++){
   if(u<0||u>=image.width||v<0||v>=image.height)continue
   const i=4*(u+v*image.width)
   image.data[i]=c>>16;image.data[i+1]=c>>8;image.data[i+2]=c;image.data[i+3]=255
  }
 }
 function box(x,y,w,h,c){for(let j=0;j<h;j++)for(let i=0;i<w;i++)dot(x+i,y+j,c)}
 function oval(x,y,w,h,c){
  for(let j=-h;j<=h;j++)for(let i=-w;i<=w;i++)if(i*i/(w*w)+j*j/(h*h)<=1.02)dot(x+i,y+j,c)
 }
 function line(x,y,X,Y,c,w=1){
  const n=Math.max(Math.abs(X-x),Math.abs(Y-y),1)
  for(let i=0;i<=n;i++)box(Math.round(x+(X-x)*i/n),Math.round(y+(Y-y)*i/n),w,w,c)
 }
 function poly(pts,c){
  const ys=pts.filter((_,i)=>i%2)
  for(let y=Math.min(...ys);y<=Math.max(...ys);y++){
   let crosses=[]
   for(let i=0;i<pts.length;i+=2){
    let j=(i+2)%pts.length
    if((pts[i+1]<=y)!==(pts[j+1]<=y))crosses.push(pts[i]+(y-pts[i+1])*(pts[j]-pts[i])/(pts[j+1]-pts[i+1]))
   }
   crosses.sort((a,b)=>a-b)
   for(let i=0;i<crosses.length;i+=2)for(let x=Math.ceil(crosses[i]);x<=Math.floor(crosses[i+1]);x++)dot(x,y,c)
  }
  for(let i=0;i<pts.length;i+=2)line(pts[i],pts[i+1],pts[(i+2)%pts.length],pts[(i+3)%pts.length],c)
 }
 function blit(src,x,y){
  for(let v=0;v<src.height;v++)for(let u=0;u<src.width;u++){
   let i=4*(u+v*src.width)
   if(src.data[i+3])dot(x+u/scale,y+v/scale,(src.data[i]<<16)+(src.data[i+1]<<8)+src.data[i+2],1)
  }
 }
 function outline(c='071826',size=1,dy=0){
  const original=PNG.sync.read(PNG.sync.write(image))
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   if(original.data[4*(x+y*image.width)*scale+3])box(x-size,y+dy-size,size*2+1,size*2+1,c)
  }
  blit(original,0,0)
 }
 return {image,dot,line,poly,oval,box,outline,blit,save:path=>writeFileSync(path,PNG.sync.write(image))}
}

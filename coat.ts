// Subpixel guard hairs vanish when a 1,100 px character is shown at 145 pt.
// Cache an anchored rim at source resolution; NEVER randomise it per frame.
// Coordinates are in the same space as the eye and paw attachment points.
import { ease } from './motion'

// The cheek controls belong to the v1.3 pose, in its local coordinates.
// Start and end the clip out in transparent space, clear of the ear and neck.
export function cheekInset(y:number){
  const fullness=ease((y-305)/120)*ease((610-y)/123)
  const clearance=1-ease((y-272)/58)*ease((642-y)/56)
  return 12*fullness-38*clearance
}
export function makeCoatRim(art:HTMLCanvasElement){
  const width=art.width,height=art.height
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  const c=canvas.getContext('2d',{willReadFrequently:true})!
  c.drawImage(art,0,0)
  const a=c.getImageData(0,0,width,height).data
  c.clearRect(0,0,width,height)
  const alpha=(x:number,y:number)=>a[(x+y*width)*4+3]||0
  // Take the first dense patch of coat. Single whiskers are not silhouette.
  function outer(y:number,dir:number){
    for(let x=dir<0?15:width-15; x>1 && x<width-1;x-=dir)
      if(alpha(x,y)>170 && alpha(x-dir*5,y)>200 && alpha(x-dir*12,y)>230)return x
    return 0
  }
  // Use one shared contour for the live sprite clip and the guard hairs.
  // The underlying pose, eye guides and the under-chin shadow stay in place.
  const contour=new Path2D()
  contour.rect(0,0,width,height)
  const cheeks=new Map<number,Float32Array>()
  for(const dir of [-1,1]){
    const line=new Float32Array(height)
    cheeks.set(dir,line)
    const outside=dir<0?0:width
    const edge=new Path2D()
    for(let y=272;y<=642;y++){
      const x=[-4,-2,0,2,4].map(d=>outer(y+d,dir)).sort((a,b)=>a-b)[2]
      line[y]=x-dir*cheekInset(y)
      if(y===272)edge.moveTo(line[y],y)
      else edge.lineTo(line[y],y)
    }
    // A soft rim carries the original short-coat shading into the cutout.
    c.lineJoin='round'
    for(const weight of [19,10,5,2]){
      c.lineWidth=weight
      c.strokeStyle=weight>5?'rgba(128,90,75,.055)':'rgba(128,90,75,.17)'
      c.stroke(edge)
    }
    edge.lineTo(outside,642)
    edge.lineTo(outside,272)
    edge.closePath()
    contour.addPath(edge)
  }
  function side(y:number,dir:number){
    if(y<272 || y>642)return outer(y,dir)
    return dir<0?Math.max(outer(y,dir),cheeks.get(dir)![y]):Math.min(outer(y,dir),cheeks.get(dir)![y])
  }
  function top(x:number){
    for(let y=2;y<230;y++)if(alpha(x,y)>155&&alpha(x,y+8)>205)return y
    return 0
  }
  c.globalCompositeOperation='destination-in'
  c.drawImage(art,0,0)
  // Preserve only the interior half of the contour stroke.
  c.fill(contour,'evenodd')
  c.globalCompositeOperation='source-over'
  let seed=38769
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const signed=()=>rnd()*2-1
  function flick(x:number,y:number,angle:number,length:number,weight:number){
    c.save();c.translate(x,y);c.rotate(angle)
    const hook=signed()*length*.115
    const w=weight
    c.beginPath()
    c.moveTo(-5,-w*.46)
    c.quadraticCurveTo(length*.48,hook-w*.55,length,hook)
    c.quadraticCurveTo(length*.45,hook+w*.34,-5,w*.54)
    c.closePath()
    c.fillStyle=rnd()>.20?'rgba(255,247,234,.92)':'rgba(226,203,186,.84)'
    c.fill()
    c.beginPath();c.moveTo(-1,w*.41)
    c.quadraticCurveTo(length*.48,hook+w*.26,length,hook)
    c.lineWidth=.8+weight*.13
    c.strokeStyle='rgba(126,83,70,.57)'
    c.stroke();c.restore()
  }
  for(const dir of [-1,1]){
    for(let y=135;y<1000;y+=5+rnd()*11){
      const iy=Math.round(y)
      const x=side(iy,dir)
      if(!x || x>width-35)continue
      const slope=(side(iy+10,dir)-side(iy-10,dir))/20
      if(Math.abs(slope)>1.3)continue
      const cheek=y>290 && y<612,ear=y<290
      const down=ear?-.44:y<480?-.14:y<630?.41:.68
      const turn=down-slope*dir*.28+signed()*.34
      const angle=dir<0?Math.PI-turn:turn
      const len=(ear?8:cheek?20:14)*(.48+rnd()*.88)
      const weight=ear?3:3.4+rnd()*2.6
      flick(x,iy,angle,len,weight)
      if(rnd()<.64)flick(x,iy+3,angle+signed()*.28,len*(.64+rnd()*.46),weight*.55)
    }
  }
  for(let x=201;x<843;x+=4+rnd()*9){
    const ix=Math.round(x),y=top(ix)
    if(!y)continue
    const crown=ix>400&&ix<642
    const len=(crown?19:7)*(.42+rnd()*.86)
    const angle=-Math.PI/2+signed()*.45+(ix<526?-.15:.15)
    flick(ix,y,angle,len,crown?4.6:2.6)
    if(crown)flick(ix+4,y,angle+signed()*.35,len*.68,3)
  }
  return { hairs:canvas, contour }
}

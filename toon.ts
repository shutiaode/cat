import { clamp } from './motion'
import { makeCoatRim } from './coat'
type Pen = CanvasRenderingContext2D

// The sheet has a full seated character and two isolated rounded forepaws.
// All transforms are relative to the painted character, not screen pixels.
const feet:HTMLCanvasElement[]=[]
const shortFeet:HTMLCanvasElement[]=[]
let shortPose:HTMLCanvasElement
let coat:ReturnType<typeof makeCoatRim>
const guides = {
  shorthair:{left:402,right:653,y:341,sx:1.41,sy:1.38,center:524},
  cartoon:  {left:430,right:613,y:251,sx:1,sy:1,center:516}
}
function short(art:HTMLImageElement){return art.id==='shorthair'}
function guide(art:HTMLImageElement){return short(art)?guides.shorthair:guides.cartoon}

// Limit the replacement to two ear slots. The original forehead stripe,
// cheek controls and eye anchors remain on the same pose.
function prepareShortPose(body:HTMLImageElement,ears:HTMLImageElement){
  if(ears.naturalWidth!==1076||ears.naturalHeight!==1462)throw Error('请检查耳朵原画尺寸')
  const pose=document.createElement('canvas')
  pose.width=body.naturalWidth;pose.height=body.naturalHeight
  const c=pose.getContext('2d',{willReadFrequently:true})!
  c.drawImage(body,0,0)
  c.save()
  c.beginPath()
  c.rect(0,0,410,285)
  c.rect(632,0,pose.width-632,285)
  c.clip()
  c.save()
  c.globalCompositeOperation='destination-in'
  c.translate(521,610)
  c.scale(1.04,1)
  const blend=c.createRadialGradient(0,0,435,0,0,462)
  blend.addColorStop(0,'black');blend.addColorStop(1,'rgba(0,0,0,0)')
  c.fillStyle=blend
  c.fillRect(-600,-611,1200,320)
  c.restore()
  c.globalCompositeOperation='destination-over'
  c.translate(521,52)
  c.scale(1.021,1.225)
  c.drawImage(ears,0,0,1076,316,-508.5,-100,1076,316)
  c.restore()
  return pose
}

export function prepareToon(art:HTMLImageElement,shorthair:HTMLImageElement,ears:HTMLImageElement){
  if(shorthair.naturalWidth!==1131 || shorthair.naturalHeight!==1391)throw Error('请检查短毛坐姿尺寸')
  shortPose=prepareShortPose(shorthair,ears)
  coat=makeCoatRim(shortPose)
  // Keep the original short forepaws and their contact points.
  for(const k of [0,1]){
    const tile=document.createElement('canvas')
    tile.width=206;tile.height=273
    const c=tile.getContext('2d')!
    const x=k?622:394
    c.save()
    c.beginPath()
    c.moveTo(12,0);c.lineTo(194,0);c.lineTo(189,155)
    c.bezierCurveTo(198,182,198,224,173,244)
    c.bezierCurveTo(143,269,61,268,30,245)
    c.bezierCurveTo(8,225,8,180,17,155)
    c.closePath();c.clip()
    c.drawImage(shorthair,x-103,1116,206,273,0,0,206,273)
    c.restore()
    const ink=c.createLinearGradient(0,36,0,173)
    ink.addColorStop(0,'rgba(122,80,69,.15)');ink.addColorStop(1,'#845d50')
    c.beginPath();c.moveTo(14,4);c.quadraticCurveTo(21,123,17,161)
    c.moveTo(192,4);c.quadraticCurveTo(185,123,189,161)
    c.strokeStyle=ink;c.lineWidth=4.5;c.stroke()
    const fade=c.createLinearGradient(0,0,0,94)
    fade.addColorStop(0,'rgba(0,0,0,0)');fade.addColorStop(1,'black')
    c.globalCompositeOperation='destination-in'
    c.fillStyle=fade;c.fillRect(0,0,206,273)
    shortFeet.push(tile)
  }
  if(art.naturalWidth!==1536 || art.naturalHeight!==1024)throw Error('请检查卡通图集的尺寸')
  for (const k of [0,1]){
    const tile=document.createElement('canvas')
    tile.width=360;tile.height=458
    const c=tile.getContext('2d')!
    // Draw from the toe to the cuff in one texture, fading into the bib.
    const g=c.createLinearGradient(0,0,0,280)
    g.addColorStop(0,'#fff6ed');g.addColorStop(1,'#fdf3ea')
    c.fillStyle=g
    c.beginPath();c.moveTo(16,5);c.lineTo(342,5)
    c.lineTo(336,295);c.lineTo(24,295);c.closePath();c.fill()
    c.lineJoin='round';c.strokeStyle='#81594e';c.lineWidth=8.2
    for(const dir of [1,-1]){
      c.save();c.translate(180,0);c.scale(dir,1)
      c.beginPath();c.moveTo(165,20);c.quadraticCurveTo(164,120,151,186)
      c.lineTo(164,168);c.quadraticCurveTo(153,213,152,264);c.stroke()
      c.restore()
    }
    c.drawImage(art,1032,k?638:233,360,217,0,240,360,217)
    const feather=c.createLinearGradient(0,5,0,145)
    feather.addColorStop(0,'rgba(0,0,0,0)')
    feather.addColorStop(.4,'rgba(0,0,0,.69)')
    feather.addColorStop(1,'black')
    c.globalCompositeOperation='destination-in';c.fillStyle=feather;c.fillRect(0,0,360,458)
    feet.push(tile)
  }
}
function eye(c:Pen,art:HTMLImageElement,right:boolean,x:number,y:number,closed:number){
  const smooth=short(art)
  const anchors=guide(art)
  const {y:v,sx,sy}=anchors
  const u=right?anchors.right:anchors.left
  const vx=clamp(x,-1,1)*8,vy=clamp(y,-1,1)*6
  if(closed<.01 && Math.abs(vx)+Math.abs(vy)<.75)return
  c.save()
  c.translate(u,v);c.scale(sx,sy)
  if(closed>.01){
    const g=c.createRadialGradient(0,0,44,0,0,61)
    g.addColorStop(0,smooth?'#fbefe8':'#fff5ea');g.addColorStop(1,'rgba(255,245,234,0)')
    c.fillStyle=g;c.fillRect(-62,-62,124,124)
  }
  const top=-48+closed*60,bottom=47-closed*35
  const r=42
  const upper=()=>{
    c.moveTo(-r,2)
    c.bezierCurveTo(-r,top,r,top,r,2)
  }
  if(closed<.965){
    c.save()
    c.beginPath();upper()
    c.bezierCurveTo(r,bottom,-r,bottom,-r,2);c.closePath();c.clip()
    c.fillStyle='#f2f1ee'
    c.fillRect(-46,-46,92,92)
    c.translate(vx,vy)
    c.beginPath();c.ellipse(right?-7:7,1,35,36,0,0,2*Math.PI);c.clip()
    c.drawImage(art,u-47*sx,v-44*sy,94*sx,88*sy,-47,-44,94,88)
    c.restore()
  }
  if(closed>.01){
    c.lineWidth=5.6;c.strokeStyle='#643f39';c.lineCap='round'
    c.beginPath();upper();c.stroke()
    if(closed<.7){
      c.lineWidth=2.8;c.beginPath();c.moveTo(r,2)
      c.bezierCurveTo(r,bottom,-r,bottom,-r,2);c.stroke()
    }
  }
  c.restore()
}
export function drawToonBase(c:Pen,art:HTMLImageElement){
  if(short(art)){
    c.scale(.186,.186)
    c.translate(-guide(art).center,-790)
    c.save()
    c.clip(coat.contour,'evenodd')
    c.drawImage(shortPose,0,0)
    c.restore()
    c.drawImage(coat.hairs,0,0)
  }else{
    c.scale(.252,.252)
    c.translate(-guides.cartoon.center,-582)
    c.drawImage(art,0,0,980,1024,0,0,980,1024)
  }
}
export function drawToonCat(c:Pen,art:HTMLImageElement,gazeX:number,gazeY:number,closed:number,dip:number,pat:number){
  drawToonBase(c,art)
  const y=clamp(gazeY+dip*.022-pat*.22,-1,1)
  eye(c,art,false,gazeX,y,closed)
  eye(c,art,true,gazeX,y,closed)
}
export function drawToonFoot(c:Pen,k:number,art:HTMLImageElement){
  if(short(art))c.drawImage(shortFeet[k],-20.6,-32,41.2,54.6)
  else c.drawImage(feet[k],-21.6,-34,43.2,54.96)
}

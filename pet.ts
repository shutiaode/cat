import { KuroCatEngine } from './upstream/src/catEngine'
import { resolveKeyByVk } from './upstream/src/keyboardLayout'
import { macbookFinishes } from './upstream/src/macbookFinish'
import type { PlazaSprite2DFrameState } from './upstream/src/plazaSprite2dRenderer'

import { clamp, unit, ease, typingPose } from './motion'
import { drawToonBase, drawToonCat, drawToonFoot, prepareToon } from './toon'

type Ctx = CanvasRenderingContext2D
type Pose = PlazaSprite2DFrameState
const ears=document.getElementById('ears') as HTMLImageElement
const shorthair=document.getElementById('shorthair') as HTMLImageElement
const toons=document.getElementById('toons') as HTMLImageElement
const bodyart=document.getElementById('bodyart') as HTMLImageElement
const atlas=document.getElementById('atlas') as HTMLImageElement
const canvas=document.querySelector('canvas')!
const runtime = new KuroCatEngine(canvas)
const stats = {style:"default", ready:false, frames:0, strikes:0, pats:0, moving:false}
// The 2D renderer exposes the input, skin and keyboard API. Access to its
// private pose bridge and art-space transform is pinned to upstream 2905e029.
const toonArt=()=>stats.style==='cartoon'?toons:shorthair
const rig = runtime as any
const sprite = rig.plazaSprite2d
Object.assign(macbookFinishes.white, {
  top:'#f8fcff',side:'#abc0d0',ink:'#384e60',plate:'#8da2b2',
  shell:'#c6dce7',base:'#7a91a3',bezel:'#d9edf6'
})
runtime.setMouseVisible(false)
runtime.setKeyboardConfig('macbook','viewer',true)
runtime.setEyeGazeMode('screen')
runtime.setScreenGazeAnchor({x:.5,y:.5})
runtime.setPurrAllowed(false)
runtime.setTailKeyConfig('off',[])
runtime.setFpsCap(60)
runtime.showKeyBubbles=false
runtime.setCatAppearance('shutiao',{id:'shutiao', name:'薯条', furColor:'#fff9ef',
  eyeColorTop:'#7196a5', accentColor:'#ffb591',accentSideColor:'#ed805b',tailHidden:true})
runtime.setPlazaSprite2D({layers:{base:{assetId:'shutiao-atlas'}},showKuroKeyboard:true,breathAmp:0.011})
rig.kbTiltRad=0
rig.kbHeight=57
rig.kbWidth=232
rig.kbCenterY=358
const resize=runtime.resize.bind(runtime)
runtime.resize=()=>{
  resize()
  const dpr=clamp(window.devicePixelRatio||1,1.75,2)
  canvas.width=Math.round(canvas.clientWidth*dpr)
  canvas.height=Math.round(canvas.clientHeight*dpr)
}
runtime.resize()
rig.getViewportTransform=()=>{
  const u = Math.min(canvas.width,canvas.height)/320
  return {uniformScale:u,offsetX:canvas.width/2-210*u,offsetY:canvas.height/2-255*u}
}

// Apple virtual hardware positions -> KuroCat desktop key IDs.
// No text, storage or network is involved.
const positions:Record<number,number>={
  0:65,1:83,2:68,3:70,4:72,5:71,6:90,7:88,8:67,9:86,11:66,12:81,13:87,14:69,15:82,16:89,17:84,
  18:49,19:50,20:51,21:52,22:54,23:53,24:187,25:57,26:55,27:189,28:56,29:48,30:221,31:79,
  32:85,33:219,34:73,35:80,36:13,37:76,38:74,39:222,40:75,41:186,42:220,43:188,44:191,
  45:78,46:77,47:190,48:9,49:32,50:192,51:8,53:27,54:92,55:91,56:160,57:20,58:164,59:162,
  60:161,61:165,62:163,63:319,65:190,67:56,69:187,75:191,76:13,78:189,81:187,82:48,83:49,
  84:50,85:51,86:52,87:53,88:54,89:55,91:56,92:57,96:116,97:117,98:118,99:114,100:119,
  101:120,103:122,109:121,111:123,117:8,118:115,120:113,122:112,123:37,124:39,125:40,126:38
}
const beats = [68,75,70,74,82,85,69,73,70,75,67,77,86,74,69,78]
let beat=0, nextBeat=0
const active = new Map<number,number>()
const strokes=[{x:153,y:318,t:-10000},{x:267,y:318,t:-10000}]
let patAt=-10000
function press(vk:number){
  if(!resolveKeyByVk(vk,'macbook')) vk=beats[beat++%beats.length]
  const old=active.get(vk)
  if(old!==undefined){window.clearTimeout(old);runtime.onKeyUp(vk)}
  runtime.onKeyDown(vk,false,true)
  const hit=rig.heldKeys.get(vk)
  if (hit) Object.assign(strokes[hit.side==='left'?0:1],{x:hit.x,y:hit.y,t:performance.now()})
  stats.strikes++
  active.set(vk,window.setTimeout(()=>{ runtime.onKeyUp(vk);active.delete(vk) },136))
}
function tap(n=1){
  const count=clamp(Math.floor(n),0,10),now=performance.now()
  for(let i=0;i<count;i++){
    const when=Math.max(now,nextBeat),vk=beats[beat++%beats.length]
    if (when-now>400) break
    nextBeat=when+38
    if(when-now<3) press(vk)
    else window.setTimeout(()=>press(vk),when-now)
  }
}
function look(x:number,y:number) {
  if(rig.asleep) runtime.triggerWakeDemo()
  rig.lastInputAt=performance.now()
  runtime.onGlobalMouseMove(unit((x+1)/2),unit((y+1)/2))
}
function pet(){
  patAt=performance.now()
  stats.pats++
  runtime.applyRemotePet('head')
}
function key(code:number) {
  const vk=positions[code]
  if (vk !== undefined) press(vk)
  else tap()
}

// Each eye has an aperture, a mobile cornea sampled from the original
// painting, and separate occluding lids. Coordinates use the original atlas.
function drawEye(c:Ctx,side:number,s:Pose,closure:number){
  const x=side===0?378:596,y=side===0?311:316
  c.save();c.translate(x,y);c.rotate(side===0?.095:-.095)
  c.scale(.856,.85)
  const r=56,h=44
  const lid=closure, a=-h+lid*58, b=h-lid*30
  function aperture(){
    c.beginPath();c.moveTo(-r,2)
    c.bezierCurveTo(-r*.88,a*1.36,r*.85,a*1.36,r,2)
    c.bezierCurveTo(r*.84,b*1.31,-r*.83,b*1.31,-r,2)
    c.closePath()
  }
  if(lid>.015){
    c.drawImage(lids[side],-91,-79)
  }
  c.save()
  aperture();c.clip()
  c.fillStyle='#bf9e8b';c.fillRect(-60,-48,120,96)
  const dx=clamp(s.lookX,-1,1)*10,dy=clamp(s.lookY,-1,1)*7
  c.translate(dx,dy);c.rotate(side===0?-.095:.095)
  c.drawImage(bodyart,x-60,y-52,120,104,-70,-61,140,122)
  c.restore()
  if(lid>.02){
    c.lineCap='round'
    c.beginPath();c.moveTo(-r,2);c.bezierCurveTo(-r*.88,a*1.36,r*.85,a*1.36,r,2)
    c.strokeStyle='rgba(122,78,64,.18)';c.lineWidth=11;c.stroke()
    c.strokeStyle='#745247';c.lineWidth=5.0;c.stroke()
  }
  c.restore()
}
const legs=[
  {x:970,y:0,w:565,h:502,tx:1308,ty:395,angle:Math.atan2(248,193)},
  {x:990,y:505,w:546,h:518,tx:1152,ty:891,angle:Math.atan2(251,-206)}
]
// Feather the shoulder attachment and the fur above the eyes once, in
// atlas units. The runtime only needs small composited layers for each frame.
const lids:HTMLCanvasElement[]=[]
const footLayers:HTMLCanvasElement[]=[]

function layer(w:number,h:number,paint:(c:Ctx)=>void){
  const b=document.createElement('canvas');b.width=w;b.height=h
  paint(b.getContext('2d')!)
  return b
}
function prepare(){
  for (const leg of legs){
    footLayers.push(layer(leg.w,leg.h,c=>{
      c.drawImage(atlas,leg.x,leg.y,leg.w,leg.h,0,0,leg.w,leg.h)
      const x=leg.tx-leg.x,y=leg.ty-leg.y
      const dx=Math.cos(leg.angle),dy=Math.sin(leg.angle)
      const g=c.createLinearGradient(x-251*dx,y-251*dy,x-162*dx,y-162*dy)
      g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.36,'rgba(0,0,0,.30)')
      g.addColorStop(.78,'rgba(0,0,0,.95)');g.addColorStop(1,'black')
      c.globalCompositeOperation='destination-in'
      c.fillStyle=g;c.fillRect(0,0,leg.w,leg.h)
    }))
  }
  for(const side of [0,1]){
    lids.push(layer(182,158,c=>{
      c.drawImage(atlas,side===0?216:683,306,174,159,0,0,182,158)
      const grade=c.createLinearGradient(0,0,0,158)
      grade.addColorStop(0,'rgba(77,50,42,.26)')
      grade.addColorStop(.56,'rgba(128,80,60,.10)')
      grade.addColorStop(1,'rgba(252,243,231,.15)')
      c.fillStyle=grade;c.fillRect(0,0,182,158)
      c.translate(91,79);c.scale(1,.865)
      const g=c.createRadialGradient(0,0,59,0,0,91)
      g.addColorStop(0,'black');g.addColorStop(1,'rgba(0,0,0,0)')
      c.globalCompositeOperation='destination-in';c.fillStyle=g;c.fillRect(-92,-92,184,184)
    }))
  }
}
let pose=typingPose(strokes,0)
let bodyTransform:DOMMatrix
function portrait(c:Ctx,s:Pose){
  const p=sprite.computeTransform(s)
  const now=performance.now()
  pose=typingPose(strokes,now)
  const patTime=now-patAt
  const blink=1-Math.abs(s.blinkProgress-1)
  const pat=Math.sin(Math.PI*unit(patTime/940))
  const closure=unit(Math.max(ease(blink*1.25),s.sleepAmount, ease(pat*1.8),rig.squintAmount*.85))
  const sw=clamp(rig.typingSway,-1,1)
  const cx=210+pose.shift+clamp(rig.faceTurnX*.31+sw*1.2,-4,4)+s.purrShift
  const bob=(1-p.sy)*73+rig.bodyBob*2+pose.dip+s.sleepAmount*11-pat*5
  const rot=clamp(p.rot*.52+s.headTilt*.11+s.lookX*.032+pat*.075+pose.roll,-.14,.14)
  c.save()
  // Mask the seated hind paws behind the desk, even at maximum forward travel.
  c.beginPath();c.moveTo(50,95);c.lineTo(370,95);c.lineTo(370,322)
  c.quadraticCurveTo(367,353,320,376);c.lineTo(100,376)
  c.quadraticCurveTo(53,353,50,322);c.closePath();c.clip()
  c.translate(cx,259+bob);c.rotate(rot)
  bodyTransform=c.getTransform()
  if(stats.style!=='photo'){
    drawToonCat(c,toonArt(),s.lookX,s.lookY,closure,pose.dip,pat)
  }else{
    c.scale(.187,.187);c.translate(-478,-828)
    c.drawImage(bodyart,0,0)
    drawEye(c,0,s,closure);drawEye(c,1,s,closure)
  }
  c.restore()
  if (patTime<1200){
    const u=patTime/1200
    c.save()
    c.translate(cx+82+8*Math.sin(u*Math.PI),174-42*u)
    c.rotate(.21); c.scale(.86+.35*Math.sin(Math.PI*u),.86+.35*Math.sin(Math.PI*u))
    c.globalAlpha=ease(u*9)*ease((1-u)*3)
    c.beginPath();c.moveTo(0,9);c.bezierCurveTo(-20,-5,-5,-15,0,-6)
    c.bezierCurveTo(5,-15,20,-5,0,9);c.fillStyle='#f48b88';c.strokeStyle='#fff9ee';c.lineWidth=2
    c.stroke();c.fill();c.restore()
  }
  stats.frames++
}
function paws(c:Ctx){
  stats.moving=pose.active
  // At the front row the bib overlaps the keyboard. Both passes use exactly
  // the same transform; the paw never has to grow to cover that distance.
  const cartoon=stats.style!=='photo'
  for(const pad of pose.pads){
    const over=clamp(pad.y-337,0,26)
    if(over<=0)continue
    c.save()
    c.beginPath()
    c.moveTo(pad.x-34,324)
    c.bezierCurveTo(pad.x-23,324+1.3*over,pad.x+23,324+1.3*over,pad.x+34,324)
    c.closePath();c.clip()
    c.setTransform(bodyTransform)
    if(cartoon){
      drawToonBase(c,toonArt())
    }else{
      c.scale(.187,.187);c.translate(-478,-828)
      c.drawImage(bodyart,0,0)
    }
    c.restore()
  }
  for(let k=0;k<2;k++){
    const pad=pose.pads[k],hit=strokes[k],leg=legs[k]
    c.save()
    c.translate(pad.x,pad.y+rig.kbBounce)
    const shade=c.createRadialGradient(0,11,0,0,11,27)
    shade.addColorStop(0,'rgba(52,31,29,.32)');shade.addColorStop(1,'rgba(52,31,29,0)')
    c.save();c.scale(1,.52);c.fillStyle=shade;c.fillRect(-30,-18,60,60);c.restore()
    if(cartoon){
      drawToonFoot(c,k,toonArt())
    }else{
      c.rotate(Math.PI/2-leg.angle+pad.side*.038)
      c.scale(.156,.156)
      c.drawImage(footLayers[k],leg.x-leg.tx,leg.y-leg.ty)
    }
    c.restore()
    if(pad.hit>0 && pad.hit<1){
      const q=pad.hit
      c.save();c.translate(hit.x,hit.y+2)
      c.globalAlpha=.98*(1-q)
      c.lineWidth=2.1;c.lineCap='round';c.strokeStyle='#ffab57'
      for(const sign of [-1,1]){
        c.beginPath();c.moveTo(sign*(18+q*5),-1);c.lineTo(sign*(22+q*8),-5);c.stroke()
        c.beginPath();c.moveTo(sign*(18+q*5),3);c.lineTo(sign*(21+q*8),5);c.stroke()
      }
      c.restore()
    }
  }
}

function style(kind:string){
  if(!['default','cartoon','photo'].includes(kind))return
  stats.style=kind
  Object.assign(macbookFinishes.white,kind!=='photo'?
    {top:'#fff9e9',side:'#b7a38e',ink:'#63473c',plate:'#bca189',shell:'#edcfb1'}:
    {top:'#f8fcff',side:'#abc0d0',ink:'#384e60',plate:'#8da2b2',shell:'#c6dce7'})
  rig.kbCacheKey=''
  runtime.triggerWakeDemo()
}
// Keep KuroCat's sprite-state update, actual key targets, idle scheduler, eye
// springs and keyboard rendering. The two passes straddle the keyboard.
sprite.renderBody=portrait
sprite.renderPaws=paws
function begin(){
  if(stats.ready)return
  if(bodyart.naturalWidth!==1024||bodyart.naturalHeight!==1536)throw Error("坐姿图尺寸不对")
  if(atlas.naturalWidth!==1536||atlas.naturalHeight!==1024)throw Error('图集尺寸不对')
  prepare()
  prepareToon(toons,shorthair,ears)
  style("default")
  stats.ready=true
  ;(window as any).shutiao={tap,look,pet,key,style,status:()=>({...stats})}
  runtime.start()
}
Promise.all([atlas.decode(),bodyart.decode(),toons.decode(),shorthair.decode(),ears.decode()]).then(begin)

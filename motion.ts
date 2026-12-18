// Movement is solved in KuroCat's logical keyboard plane. Both styles share
// the same body advance, weight transfer and fixed-size paw pads.
export type Strike = {x:number,y:number,t:number}
export const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
export const unit=(v:number)=>clamp(v,0,1)
export const ease=(v:number)=>unit(v)**2*(3-2*unit(v))
const mix=(a:number,b:number,k:number)=>a+(b-a)*k
const restY=328
const stance=39

function step(h:Strike,k:number,now:number){
  const side=k===0?-1:1
  const t=now-h.t
  const dx=h.x-(210+side*stance)
  const dy=Math.max(0,h.y-332)
  const distance=Math.hypot(dx,dy)
  const impact=74+Math.min(40,distance*.47)
  const hold=impact+37
  // The shoulder girdle moves before the paw. The paw lifts first, then
  // comes down in a short arc. A relaxed return lasts longer than the strike.
  const support=ease(t/(impact*.86))*(1-ease((t-hold)/198))
  const contact=ease((t-18)/(impact-18))*(1-ease((t-hold)/144))
  const lift=Math.sin(Math.PI*unit((t-8)/(impact-8)))*12+
             Math.sin(Math.PI*unit((t-hold)/144))*6
  const hit=unit((t-impact+9)/122)
  const pulse=Math.sin(Math.PI*unit((t-impact+10)/62))
  const lateral=dx*.36+Math.sign(dx)*Math.max(0,Math.abs(dx)-26)*.49
  const advance=4+dy*.69
  return {t,side,support,contact,lift,hit,pulse,lateral,advance}
}

export function typingPose(strokes:Strike[],now:number){
  const a=step(strokes[0],0,now),b=step(strokes[1],1,now)
  const sum=Math.max(1,a.support+b.support)
  // Blend overlapping strikes so the chest stays put through a fast run.
  const shift=clamp((a.lateral*a.support+b.lateral*b.support)/sum,-48,43)
  const dip=Math.max(a.advance*a.support,b.advance*b.support)
  const roll=clamp(shift*.00125+(b.support-a.support)*.023,-.078,.078)
  const front=210+shift
  const pads=[a,b].map((p,k)=>{
    const h=strokes[k]
    const homeX=front+p.side*stance
    // Clamp only when simultaneous keys on opposite extremes exceed the
    // stance. Key highlighting still uses KuroCat’s exact key location.
    const x=clamp(mix(homeX,h.x,p.contact),homeX-31,homeX+31)
    const y=mix(restY,h.y-12,p.contact)-p.lift+p.pulse*2
    return {x,y,side:p.side,pulse:p.pulse,contact:p.contact,hit:p.hit}
  })
  return {shift,dip,roll,pads,active:a.t<355||b.t<355}
}

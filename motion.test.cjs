const {test} = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const { readFileSync }=require('node:fs')
const esbuild = require('esbuild')
const {code}=esbuild.transformSync(readFileSync(path.join(__dirname,'motion.ts'),'utf8'),{loader:'ts',format:'cjs'})
const out={exports:{}}
new Function('module',code)(out)
const { typingPose }=out.exports
const rest = {t:-10000,x:210,y:328}

test('远键由身体先移动，爪子在限定范围内跟上，然后复位',()=>{
  for(const [side,x] of [[0,106],[1,314]]){
    const strikes=[rest,rest]
    strikes[side]={x,y:374,t:0}
    const first=typingPose(strikes,16)
    assert.ok(Math.abs(first.shift)>1)
    assert.equal(first.pads[side].contact,0)
    const impact=typingPose(strikes,118)
    assert.ok(impact.dip>29)
    assert.ok(Math.abs(impact.shift)>34)
    assert.ok(Math.abs(impact.pads[side].x-x)<2)
    assert.equal(impact.pads[side].contact,1)
    const after=typingPose(strikes,380)
    assert.equal(after.active,false)
    assert.equal(Math.abs(after.shift),0)
    assert.equal(after.dip,0)
  }
})

test('交替连打时两爪保持分开，肩膀不会跟着每次敲击越过键盘',()=>{
  const strikes=[{t:0,x:105,y:370},{t:52,x:314,y:361}]
  for(let t=52;t<=445;t+=2){
    const p=typingPose(strikes,t)
    assert.ok(p.pads[1].x-p.pads[0].x>=16)
    assert.ok(Math.abs(p.shift)<=48 && p.dip<=36)
    assert.ok(p.pads.every(pad=>pad.y<379 && pad.y>=313))
  }
})

import {listen} from '@tauri-apps/api/event'
import {invoke} from '@tauri-apps/api/core'
import {getCurrentWindow} from '@tauri-apps/api/window'

type Status = {ready:boolean, frames:number, strikes:number, style:string}
type Pet = {
  status():Status
  tap(n:number):void
  style(s:string):void
  look(x:number,y:number):void
  pet():void
}
const host = getCurrentWindow()
const styles=['default','cartoon','photo']
async function start(pet:Pet) {
  const saved=localStorage.getItem('appearance')
  if(saved && styles.includes(saved)) pet.style(saved)
  const target={target:'main'}
  await listen('shutiao-tap',()=>pet.tap(1),target)
  await listen<[number,number]>('shutiao-gaze',({payload:[x,y]})=>pet.look(2*x-1,2*y-1),target)
  await listen<string>('shutiao-action',({payload})=>{
    if(styles.includes(payload)){
      pet.style(payload)
      localStorage.setItem('appearance',payload)
    } else if(payload==='demo') pet.tap(5)
    else if(payload==='pet') pet.pet()
  },target)
  let down: [number,number]|undefined
  window.addEventListener('pointerdown',e=>{
    if(e.button===0) down=[e.clientX,e.clientY]
  })
  window.addEventListener('pointermove',e=>{
    if(!down || !(e.buttons & 1)) return
    if(Math.hypot(e.clientX-down[0],e.clientY-down[1])<4) return
    down=undefined
    void host.startDragging()
  })
  window.addEventListener('pointerup',e=>{
    if(e.button===0 && down) pet.pet()
    down=undefined
  })
  window.addEventListener('pointercancel',()=>{down=undefined})
  window.addEventListener('contextmenu',e=>{e.preventDefault();void invoke('show_pet_menu')})
  pet.tap(5)
  // The smoke test uses only the startup animation. It never listens to system input.
  const report=()=> {
    const status=pet.status()
    if(status.frames<3 || status.strikes<1) return requestAnimationFrame(report)
    void invoke('pet_ready',{style:status.style,frames:status.frames,strikes:status.strikes})
  }
  requestAnimationFrame(report)
}
function waitForPet() {
  const pet=(window as Window & {shutiao?:Pet}).shutiao
  if(!pet?.status().ready) return requestAnimationFrame(waitForPet)
  void start(pet)
}
waitForPet()

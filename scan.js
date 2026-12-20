// Reproducible sample summaries shown only after a successful local check.
'use strict';
const sampleSummary = (() => {
  const slides = [
    {
      id:'matched', exhibit:'WITNESS', type:'Counterparts', inspect:'Inspect transfer',
      label:'x402',
      alt:'WITNESS. The recorded transfer matches an authorization for 0.01 test USDC on Base Sepolia.',
      fields:[['network','Base Sepolia',1], ['chain_id',84532], ['block',72176402], ['log_index',2,2], ['asset','test USDC',2], ['amount','0.01'], ['receipts',4], ['matched',true]],
      hash:'0x102a1058bc3316d38a2c0c6e646e06ddcae929321329d3313dfb19c2a636e176',
      hashTag:'transaction', checksum:'778ca26950be208180ae76adde6bdf2e695f9a9788a0619ccf6762f87c3e4d9c'
    },
    {
      id:'gap', exhibit:'ONCE', type:'The overlap', inspect:'Inspect shortfall',
      label:'ONCE/1',
      alt:'ONCE. Three example files have a verified minimum shortfall of 50 euros.',
      fields:[['scope','day-17'], ['asset','EUR',1], ['payments',100], ['invoices',150], ['files',3], ['claims',3,2], ['shortfall',50], ['covered',false]],
      hash:'e6eecaffa1460d152327c671da6da0dd5b90790493f55e01e955698a2612b6b6',
      hashTag:'bundle sha256', checksum:'fb0e0e84163cb2b268debbbf9c7d2f2d93eebfe1cf3d77fd6f8b8e935391517a'
    },
    {
      id:'incomplete', exhibit:'WITNESS', type:'Early cutoff', inspect:'Inspect cutoff',
      label:'x402',
      alt:'WITNESS. The last recorded block leaves 94 seconds until expiry. Settlement remains unresolved.',
      fields:[['network','Base Sepolia',1], ['chain_id',84532], ['from_block',72099604], ['to_block',72099958], ['receipts',4,2], ['matches',0], ['expires_in_s',94], ['settled',null]],
      hash:'db112b6cb041f982662f55fabfdc7e5d4c985c20ce3871d1cd0d0dd3409e2120',
      hashTag:'chain head', checksum:'1e7ee1d0eccc54b64c0b628953a307977f977155103620ca7c29d97caf703d21'
    }
  ]

  return id=>{
    const s=slides.find(item=>item.id===id)
    if(!s)return ''
    return s.exhibit+' / '+s.label+' sample summary\n'+
      JSON.stringify(Object.fromEntries(s.fields),null,2)+'\n\n'
  }
})()

// The plate and the eyelid mask never move. All distances below are CSS pixels.
;(()=>{
  const hero=document.querySelector('.hero')
  const iris=document.getElementById('iris')
  const button=document.getElementById('verify-receipt')
  if(!hero || !iris || !button || !('IntersectionObserver' in window))return

  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const coarse=matchMedia('(pointer: coarse)')
  let previousScroll=window.scrollY
  let visible=false, enabled=false
  let x=0, y=0, frame=0, reaction=0, rest=0
  let last=null, latest=null, onButton=false, scrolling=false

  function position(dx,dy){
    x=dx
    y=dy
    iris.style.transform=x||y ? 'translate3d('+x+'px,'+y+'px,0)' : 'none'
  }

  function jump(dx,dy){
    cancelAnimationFrame(frame)
    if(x===dx && y===dy)return
    const fromX=x, fromY=y, start=performance.now()
    const duration=90+30*Math.random()
    function step(now){
      const t=Math.max(0,(now-start)/duration)
      if(t>=1){
        position(dx,dy)
        frame=0
        return
      }
      const progress=t*t*(3-2*t)
      position(fromX+(dx-fromX)*progress,fromY+(dy-fromY)*progress)
      frame=requestAnimationFrame(step)
    }
    frame=requestAnimationFrame(step)
  }

  function cancelReaction(){
    clearTimeout(reaction)
    reaction=0
  }

  function centerAfter(delay){
    clearTimeout(rest)
    rest=setTimeout(()=>{
      cancelReaction()
      latest=null
      scrolling=false
      jump(0,0)
    },delay)
  }

  function farEnough(){
    return !last || Math.hypot(latest.x-last.x,latest.y-last.y)>=innerWidth*.10
  }

  function consider(e,overButton){
    if(!enabled || scrolling || coarse.matches || e.pointerType!=='mouse')return
    const changed=overButton!==onButton
    onButton=overButton
    if(changed)cancelReaction()
    latest={x:e.clientX,y:e.clientY}
    centerAfter(2500)
    // Keep one reaction timer. Sample the target once, at the end of the delay.
    if(reaction || (onButton ? !changed : !farEnough()))return
    reaction=setTimeout(()=>{
      reaction=0
      if(!onButton && !farEnough())return
      last=latest
      const rect=iris.getBoundingClientRect()
      const target=onButton ? button.getBoundingClientRect() : null
      const tx=target ? target.left+target.width/2 : latest.x
      const ty=target ? target.top+target.height/2 : latest.y
      // Subtract the current displacement to measure from the resting pupil.
      const dx=tx-(rect.left+rect.width*56/98-x)
      const dy=ty-(rect.top+rect.height*55/116-y)
      const scale=2/Math.max(innerWidth*.32,Math.hypot(dx,dy))
      jump(dx*scale,dy*scale)
    },300+300*Math.random())
  }

  button.addEventListener('pointerenter',e=>consider(e,true))
  button.addEventListener('pointerleave',e=>consider(e,false))
  window.addEventListener('pointermove',e=>consider(e,button.contains(e.target)),{passive:true})
  window.addEventListener('scroll',()=>{
    const direction=Math.sign(window.scrollY-previousScroll)
    previousScroll=window.scrollY
    if(!enabled || !direction)return
    // One small shift per gesture, even on high-frequency trackpads.
    if(!scrolling){
      cancelReaction()
      onButton=false
      scrolling=true
      const dy=coarse.matches ? .75 : direction*.55
      const scale=2/Math.max(2,Math.hypot(x,y+dy))
      jump(x*scale,(y+dy)*scale)
    }
    centerAfter(160)
  },{passive:true})

  function reset(){
    previousScroll=window.scrollY
    enabled=visible && !document.hidden && !reduced.matches
    cancelReaction()
    clearTimeout(rest)
    cancelAnimationFrame(frame)
    frame=0
    last=latest=null
    onButton=scrolling=false
    position(0,0)
  }
  new IntersectionObserver(entries=>{
    visible=entries[entries.length-1].isIntersecting
    reset()
  }).observe(hero)
  document.addEventListener('visibilitychange',reset)
  window.addEventListener('pageshow',reset)
  coarse.addEventListener('change',reset)
  reduced.addEventListener('change',reset)
})()

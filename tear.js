// A second print under the sheet. No sampling, rescaling or displacement of the eye.
;(()=>{
  const paper=get('engraving'),canvas=get('underprint'),control=get('inspect-print')
  const g=canvas.getContext('2d')
  if(!g)return
  const still=matchMedia('(prefers-reduced-motion: reduce)')
  const tau=Math.PI*2, clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n))
  const matrix=document.createElement('canvas'),ink=matrix.getContext('2d')
  let width,height,scale,printed=false,pinned=false,frame=0,last=0,level=0
  let idle, target=0,x=915,y=270,tx=x,ty=y
  const missing=get('missing'),reading=get('reading'),plate=get('witness-plate')
  const compact=matchMedia('(max-width:760px)')
  const seen=new Set()
  let marks=[],size,focus=0,near=-1,dwell
  function locations(cssWidth){
    // Coordinates in the cropped print. The mobile crop starts near x=500.
    size=clamp(12.5*1536/cssWidth,15,34)
    marks=compact.matches
      ? [[688,260,'A / P1 / €50'],[875,132,'B / P1 / €50'],[847,389,'C / P1 / €50'],[954,253,'P1 / €100']]
      : [[321,268,'A / P1 / €50'],[653,167,'B / P1 / €50'],[750,376,'C / P1 / €50'],[954,253,'P1 / €100']]
  }
  function record(i){
    if(i===near)return
    clearTimeout(dwell)
    near=i
    if(i<0)return
    dwell=setTimeout(()=>{
      if(!target||document.hidden)return
      seen.add(i)
      reading.textContent=marks[i][2]
      if(seen.size===marks.length&&!plate.classList.contains('found')){
        plate.classList.add('found')
        get('fig-title').textContent='What did the witness miss?'
        missing.setAttribute('aria-label','What did the witness miss?')
        reading.textContent+='. What did the witness miss? Link available below the engraving.'
      }
    },220)
  }
  function inscribe([a,b,text],i){
    ink.save()
    ink.translate(a,b)
    ink.rotate([-.14,-.095,.075,0][i])
    ink.font='500 '+size+'px Code, monospace'
    ink.textAlign='center'
    ink.textBaseline='middle'
    const half=ink.measureText(text).width/2+size*.87
    const rise=size*.19,depth=size*.77
    // Reserve a narrow paper band between two hairlines, following the wave.
    ink.beginPath()
    ink.moveTo(-half,-depth)
    ink.quadraticCurveTo(0,-depth-rise,half,-depth)
    ink.lineTo(half,depth)
    ink.quadraticCurveTo(0,depth+rise,-half,depth)
    ink.closePath()
    ink.fillStyle='#efe9dc'
    ink.fill()
    ink.lineWidth=.85
    ink.strokeStyle='#1d1811'
    ink.stroke()
    ink.fillStyle='#100e0c'
    ink.fillText(text,0,size*.025)
    ink.fillStyle='#9e2a16'
    for(const sign of [-1,1]){
      ink.beginPath()
      ink.arc(sign*(half-size*.41),0,size*.085,0,tau)
      ink.fill()
    }
    ink.restore()
  }
  function measure(){
    const b=paper.getBoundingClientRect()
    scale=Math.min(2,window.devicePixelRatio||1,3072/b.width)
    width=Math.round(b.width*scale);height=Math.round(b.height*scale)
    if(!width||!height)return
    locations(b.width)
    if(pinned){x=tx=marks[focus][0];y=ty=marks[focus][1]}
    printed=false
    if(level)paint()
  }
  function print(){
    canvas.width=matrix.width=width;canvas.height=matrix.height=height
    ink.setTransform(width/1536,0,0,height/540,0,0)
    ink.fillStyle='#efe9dc';ink.fillRect(0,0,1536,540)
    ink.lineWidth=.82;ink.strokeStyle='#191713'
    // Opposed engraved wave families and a fixed lathe rosette.
    for(let i=-38;i<=116;i++){
      ink.beginPath()
      for(let j=0;j<=1536;j+=4){
        const p=j*.009+i*.056
        ink.lineTo(j,i*7+69*Math.sin(p)+20*Math.sin(.014*j-i*.096))
      }
      ink.stroke()
    }
    ink.lineWidth=.6
    for(let i=-35;i<110;i++){
      ink.beginPath()
      for(let j=0;j<=1536;j+=4){
        ink.lineTo(j,i*8-46*Math.cos(j*.014-i*.046)+42*Math.cos(.006*j+i*.052))
      }
      ink.stroke()
    }
    ink.lineWidth=.82
    ink.save()
    ink.translate(954,253)
    ink.beginPath();ink.arc(0,0,189,0,tau)
    ink.fill();ink.stroke()
    for(let i=0;i<32;i++){
      ink.beginPath()
      for(let j=0;j<=1440;j++){
        const a=tau*j/1440,b=6*a+tau*i/32,angle=a+.34*Math.sin(b)
        const r=108+62*Math.cos(b)+10*Math.cos(16*a)
        ink.lineTo(r*Math.cos(angle),r*Math.sin(angle))
      }
      ink.closePath();ink.stroke()
    }
    for(const radius of [5,7,9,11,13,15,17,19,21,23,26,29,184,192,196]){
      ink.beginPath();ink.arc(0,0,radius,0,tau);ink.stroke()
    }
    ink.restore()
    marks.forEach(inscribe)
    printed=true
  }
  function rip(cx,cy,w,h){
    const path=new Path2D()
    for(let side of [-1,1]){
      for(let i=0;i<=224;i++){
        const u=(i/112-1)*-side
        const at=cx+u*w
        const f=at*.025+side*17
        const fibre=8*Math.sin(f)+4*Math.cos(3.21*f)+2.4*Math.sin(10.44*f)+1.9*Math.sin(33.32*f)
        const edge=Math.pow(Math.max(0,1-u*u),.85)
        const v=cy+side*(h+fibre)*edge-u*h*.28
        path.lineTo(at,v)
      }
    }
    path.closePath()
    return path
  }
  function paint(){
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,canvas.width,canvas.height)
    if(!level||!width||!height){record(-1);return}
    if(!printed)print()
    g.save()
    g.setTransform(width/1536,0,0,height/540,0,0)
    const w=level*(pinned?266:186)
    if(w<4){g.restore();record(-1);return}
    const h=Math.min(level*(pinned?105:75),w*.56)
    // Count only a legible line after the tear has actually opened over it.
    const inset=Math.min(w-30,size*4.85)
    record(level>.91&&target?marks.findIndex(([a,b])=>
      Math.abs(a-x)<Math.min(83,w-inset-12)&&
      Math.abs(b-y+(a-x)*h*.28/w)<Math.max(26,Math.min(42,h-size-16))):-1)
    const cut=rip(x,y,w,h)
    g.lineJoin='round'
    g.shadowColor='#160f096e';g.shadowBlur=8*width/1536;g.shadowOffsetY=4*height/540
    g.fillStyle='#fffbf1';g.strokeStyle='#fffbf1';g.lineWidth=7*level
    g.stroke(cut);g.fill(cut)
    g.clip(cut)
    g.shadowColor='transparent'
    g.drawImage(matrix,0,0,1536,540)
    g.strokeStyle='#34281f26';g.lineWidth=10;g.stroke(cut)
    g.strokeStyle='#30201631';g.lineWidth=3;g.stroke(cut)
    g.restore()
  }
  function step(now){
    frame=0
    const dt=last?Math.min(48,now-last):16
    last=now
    const a=still.matches?1:1-Math.exp(-dt/65)
    const ease=still.matches?1:1-Math.exp(-dt/(target?85:63))
    x+=(tx-x)*a;y+=(ty-y)*a;level+=(target-level)*ease
    if(Math.abs(level-target)<.009)level=target
    paint()
    if(level!==target||level&&Math.hypot(tx-x,ty-y)>.3)wake()
    else last=0
  }
  function wake(){if(!frame)frame=requestAnimationFrame(step)}
  function show(a,b){
    tx=a;ty=b
    if(!level){x=a;y=b}
    target=1;wake()
  }
  function close(){
    record(-1);target=0;wake()
  }
  function setOpen(open){
    clearTimeout(idle)
    if(Boolean(target)!==open)control.setAttribute('aria-pressed',String(open))
    if(!open){
      pinned=false
      close()
    }
  }
  function visit(index){
    pinned=true
    focus=index
    setOpen(true)
    show(...marks[focus])
  }
  function inspect(e,delay){
    const b=paper.getBoundingClientRect()
    const a=(e.clientX-b.left)*1536/b.width,v=(e.clientY-b.top)*540/b.height
    const visible=plate.getBoundingClientRect()
    const left=(visible.left-b.left)*1536/b.width
    const right=(visible.right-b.left)*1536/b.width
    const snap=marks.find(([m,n])=>Math.abs(a-m)<(compact.matches?104:62)&&Math.abs(v-n)<(compact.matches?70:48))
    pinned=false
    setOpen(true)
    if(snap)show(...snap)
    else show(clamp(a,left+190,right-190),clamp(v,119,415))
    if(delay)idle=setTimeout(()=>setOpen(false),delay)
  }

  // Scan on entry and movement. When the pointer rests, uncover the eye again.
  // Scrolling can move the plate beneath an idle mouse. Leave the eye visible.
  let lastScroll=-Infinity
  window.addEventListener('scroll',()=>{
    lastScroll=performance.now()
    if(target&&!pinned)setOpen(false)
  },{passive:true})
  function follow(e){
    if(e.type==='pointerenter'&&performance.now()-lastScroll<160)return
    if(e.pointerType!=='mouse'||still.matches||document.hidden)return
    if(e.type==='pointermove'&&!e.movementX&&!e.movementY)return
    inspect(e,1600)
  }
  control.addEventListener('pointerenter',follow,{passive:true})
  control.addEventListener('pointermove',follow,{passive:true})
  // Touch input selects a single location only after a completed tap.
  control.addEventListener('click',e=>{
    if(!e.detail){
      if(target)setOpen(false)
      else visit(3)
      return
    }
    const b=paper.getBoundingClientRect()
    const inside=Math.abs(e.clientX-b.left-tx*b.width/1536)<b.width*.10 &&
                 Math.abs(e.clientY-b.top-ty*b.height/540)<b.height*.12
    if(target&&(inside||(e.pointerType!=='touch'&&!still.matches)))setOpen(false)
    else inspect(e,still.matches?0:e.pointerType==='touch'?2400:1600)
  })
  control.addEventListener('pointerleave',e=>{
    if(target&&e.pointerType==='mouse'&&!pinned)setOpen(false)
  })
  control.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
    e.preventDefault()
    const dir=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1
    visit(target?(focus+dir+marks.length)%marks.length:3)
  })
  control.addEventListener('blur',()=>{if(target)setOpen(false)})
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&target)setOpen(false)})

  function reset(){
    clearTimeout(idle)
    cancelAnimationFrame(frame)
    frame=last=level=target=0
    pinned=false
    record(-1)
    control.setAttribute('aria-pressed','false')
    g.clearRect(0,0,canvas.width,canvas.height)
  }
  still.addEventListener('change',reset)
  document.addEventListener('visibilitychange',reset)
  new ResizeObserver(measure).observe(paper)
  new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)reset()}).observe(plate)
  measure()
  control.hidden=false
  document.fonts.ready.then(()=>{printed=false;if(level)paint()})
})()

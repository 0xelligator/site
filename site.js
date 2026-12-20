'use strict'
const get=id=>document.getElementById(id)
const node=(tag,text='',cls='')=>{
  const e=document.createElement(tag)
  e.textContent=text
  if(cls)e.className=cls
  return e
}
// The catalogue is a disclosure of ordinary page controls, in reading order.
;(()=>{
  const nav=get('nav'),header=nav.closest('header'),menu=header.querySelector('.menu')
  const pilot=header.querySelector('.pilot'),toggle=get('exhibit-toggle'),list=get('exhibit-index')
  const compact=matchMedia('(max-width: 760px)')
  function catalogue(open){
    list.hidden=!open
    toggle.setAttribute('aria-expanded',String(open))
  }
  function navigation(open){
    if(!open)catalogue(false)
    nav.classList.toggle('visible',open)
    menu.setAttribute('aria-expanded',String(open))
    menu.setAttribute('aria-label',open?'Close navigation':'Open navigation')
    if(open)nav.scrollTop=0
  }
  function align(){
    const focused=document.activeElement
    navigation(false)
    if(compact.matches)menu.before(pilot)
    else nav.after(pilot)
    if(focused===pilot)pilot.focus({preventScroll:true})
    if(compact.matches&&nav.contains(focused))menu.focus({preventScroll:true})
    else if(!compact.matches&&(focused===menu||list.contains(focused)))toggle.focus({preventScroll:true})
  }
  align()
  compact.addEventListener('change',align)
  menu.onclick=()=>navigation(!nav.classList.contains('visible'))
  toggle.onclick=()=>catalogue(list.hidden)
  toggle.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'){
      e.preventDefault()
      catalogue(true)
      list.querySelector('button').focus()
    }
  })
  // Focus the persistent control before the demo captures its return target.
  list.addEventListener('click',e=>{
    if(e.target.closest('.sample')){
      (compact.matches?menu:toggle).focus({preventScroll:true})
      navigation(false)
    }
  },true)
  document.addEventListener('click',e=>{
    if(!menu.contains(e.target)&&!toggle.contains(e.target))navigation(false)
  })
  document.addEventListener('focusin',e=>{
    if(!toggle.parentElement.contains(e.target))catalogue(false)
    if(!nav.contains(e.target)&&!menu.contains(e.target))navigation(false)
  })
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return
    if(!list.hidden){catalogue(false);toggle.focus()}
    else if(nav.classList.contains('visible')){navigation(false);menu.focus()}
  })
})()
document.querySelectorAll('dialog').forEach(d=>{
  d.querySelector('.close').onclick=()=>d.close()
  d.addEventListener('click',e=>{
    if(e.target!==d)return
    const box=d.getBoundingClientRect()
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)d.close()
  })
})
const demo=get('demo'),picker=get('cases'),answer=get('answer'),compare=get('compare')
const compareTo={
  double:['single','Remove second claim'],single:['double','Add second claim'],
  incomplete:['matched','Check a matched run'],matched:['incomplete','Check an early cutoff'],
  order:['editedOrder','Change one amount'],editedOrder:['order','Restore original'],
  valid:['changed','Change one amount'],changed:['valid','Restore original'],
  gap:['fixed','Add a €50 payment'],fixed:['gap','Remove the second payment']
}
let ticket=0
let urls=[]
function clearFiles(){
  for(const url of urls)URL.revokeObjectURL(url)
  urls=[]
  get('files').replaceChildren()
}
demo.addEventListener('close',()=>{ticket++;clearFiles()})
async function run(id){
  const n=++ticket
  picker.value=id
  clearFiles()
  get('more').open=false
  get('more').hidden=true
  compare.hidden=true
  get('rerun').disabled=true
  answer.setAttribute('aria-busy','true')
  answer.replaceChildren(node('p','Verifying the public records…'))
  if(!demo.open)demo.showModal()
  demo.scrollTop=0
  try{
    const r=await Assess(id)
    if(n!==ticket)return
    const state=node('div',r.state+' / '+r.scope,'verdict')
    state.dataset.state=r.state
    const list=node('dl')
    for(const [key,value] of r.rows){
      const row=node('div')
      if(key==='Minimum shortfall'&&r.shortfall)row.className='shortfall'
      row.append(node('dt',key),node('dd',value))
      list.append(row)
    }
    answer.replaceChildren(state,node('h3',r.title),node('p',r.body),list,node('p',r.limit,'fine'))
    get('raw').textContent=sampleSummary(id)+r.raw
    for(const [name,content] of r.files){
      const a=node('a',name)
      const url=URL.createObjectURL(new Blob([content],{type:name.endsWith('zip')?'application/zip':'application/octet-stream'}))
      a.download=name
      a.href=url
      urls.push(url)
      get('files').append(a)
    }
    get('more').hidden=false
    const [target,label]=compareTo[id]
    compare.textContent=label
    compare.hidden=false
    compare.onclick=()=>run(target).then(()=>{if(demo.open)compare.focus({preventScroll:true})})
  }catch(e){
    if(n!==ticket)return
    answer.replaceChildren(node('h3','Verification unavailable'),node('p','No verdict was issued. Use a recent browser with Web Crypto, Ed25519 and decompression support. You can also check the source files on GitHub.'),node('code',e.message))
  }finally{
    if(n===ticket){answer.setAttribute('aria-busy','false');get('rerun').disabled=false}
  }
}
document.querySelectorAll('[data-case]').forEach(button=>button.onclick=()=>run(button.dataset.case))
picker.onchange=()=>run(picker.value)
get('rerun').onclick=()=>run(picker.value)
const topic=get('topic'),mail=get('email'),draft=get('draft')
const decision=get('decision'), available=get('available')
const preferences={settlement:0,retry:1,allocation:2,receipt:3,mandate:4,integration:5,other:6}
function suggest(){
  decision.selectedIndex=preferences[topic.value]
  prepare()
}
function scopeCase(){
  const selected=[...available.querySelectorAll('input:checked')]
  const has=name=>selected.some(el=>el.value===name)
  const checks=[
    has('transfer')?'Compare the transfer amount, recipient and status with the order.':'Ask the provider for a transfer reference and settlement status.',
    has('transfer')?'Check the final status of every attempt before considering a retry.':'Request the status of each attempt. A timeout alone cannot justify a retry.',
    has('transfer')&&has('claims')?'Compare invoice totals and allocation rules with available funds.':'An allocation check needs '+(!has('transfer')&&!has('claims')?'transfer records and invoices':has('transfer')?'invoices':'transfer records')+'.',
    has('receipt')?'Check the signature against an independently confirmed key.':'Request the original signed receipt and the issuer’s public key.',
    !has('mandate')?'Request the spending mandate and its validity period.':has('receipt')||has('transfer')?'Compare the amount and recipient with the mandate and check revocations.':'Request the transaction details to compare with the mandate.',
    'Map each available record to one step in a fictional payment flow.',
    selected.length?'Identify the disputed event and compare the available records.':'Start with a fictional timeline to identify missing records.'
  ]
  const suggestion=checks[decision.selectedIndex]
  get('scope').textContent=suggestion
  return ['I would like a written audit.', 'Situation: '+topic.selectedOptions[0].textContent, 'Records: '+(selected.map(el=>el.parentElement.textContent.trim()).join(', ')||'None selected'), 'Decision: '+decision.value, 'Proposed next step: '+suggestion,'Please confirm what can be verified, the scope and the fee before starting.'].join('\n')
}
available.onchange=decision.onchange=prepare
const copy=get('copy'),copyLabel=copy.querySelector('span')
const defaultHint=get('hint').textContent
const recipient=mail.href.split('?')[0]
const subject='Written audit request'
let timer
function resetCopy(){clearTimeout(timer);copyLabel.textContent='Copy request';get('hint').textContent=defaultHint}
function prepare(){
  resetCopy()
  if(!get('pilot').contains(document.activeElement))draft.closest('details').open=false
  const pilot=topic.value==='integration'
  reviewIntro.textContent=pilot?'Describe one payment flow and the question your team needs to answer. We’ll agree on the checks, limitations and fee in writing before work begins.':reviewText
  get('pilot').querySelector('.sample-report').hidden=pilot
  draft.textContent=scopeCase()
  mail.href=recipient+'?subject='+encodeURIComponent(subject+' / '+topic.selectedOptions[0].textContent)+'&body='+encodeURIComponent(draft.textContent)
}
const report=get('report')
get('report-request').onclick=()=>{
  topic.value='settlement'
  suggest()
  report.close()
}
get('pilot-link').onclick=()=>{
  topic.value='integration'
  suggest()
}
get('retry-inquiry').onclick=()=>{
  const filter=get('apf-filter').value
  const visible=[...get('apf-list').children].filter(row=>!row.hidden&&row.open)
  const category=filter||(visible.length===1?visible[0].dataset.category:'')
  topic.value=({'x402':'retry',Allocation:'allocation','Batch channel':'allocation'})[category]||(category?'other':'retry')
  suggest()
}
const reviewHeading=get('pilot-title')
const reviewIntro=reviewHeading.nextElementSibling
const reviewText=reviewIntro.textContent
topic.onchange=suggest
prepare()
get('demo-review').onclick=()=>{
  topic.value=({order:'receipt',editedOrder:'receipt',valid:'receipt',changed:'receipt',matched:'settlement',incomplete:'settlement'})[picker.value]||'allocation'
  suggest()
  demo.close()
}
copy.onclick=async()=>{
  resetCopy()
  try{
    await navigator.clipboard.writeText(draft.textContent)
    copyLabel.textContent='Copied'
    get('hint').textContent='Paste into your email app and edit the draft before sending.'
  }catch{
    const r=document.createRange()
    r.selectNodeContents(draft)
    const s=window.getSelection()
    s.removeAllRanges()
    s.addRange(r)
    get('hint').textContent='The request is selected. Use your device’s Copy command.'
  }
  timer=setTimeout(resetCopy,6500)
}
const offlineLink=document.querySelector('a.offline')
if(offlineLink)offlineLink.addEventListener('click',()=>{
  get('manual').hidden=false
  document.querySelector('.exhibits .notes').open=true
})
function revealProtocol(){
  const target=document.getElementById(location.hash.slice(1))
  if(target&&target.closest('#coverage')&&target!==get('coverage')){
    get('coverage').open=true
    target.scrollIntoView()
  }
}
window.addEventListener('hashchange',revealProtocol)
revealProtocol()

// A small, local construction note. Only the diagram responds to the input.
;(()=>{
  const dialog=get('construction'),seed=get('seed'),status=get('mark-status')
  let pending=0
  async function draw(){
    const seq=++pending
    const name=seed.value
    get('reset-seed').disabled=name===seed.defaultValue
    try{
      const data=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(name))
      if(seq!==pending)return
      const hash=Array.from(new Uint8Array(data),b=>b.toString(16).padStart(2,'0')).join('')
      const [a,b,c]=[...hash.slice(0,3)].map(d=>parseInt(d,16))
      const x=4+b/8,r=1.5+c/16
      const rotation='rotate(-'+a+' 8 8)'
      const path=`M1.5 1.5H14.5V14.5H1.5ZM${x+r} ${x}a${r} ${r} 0 1 1-${r*2} 0 ${r} ${r} 0 1 1 ${r*2} 0Z`
      get('composition').hidden=false
      get('sheet').setAttribute('transform',rotation)
      get('cut-paper').setAttribute('d',path)
      get('punch').setAttribute('transform','translate('+x+' '+x+')')
      get('digest').replaceChildren(node('strong',hash.slice(0,3)),hash.slice(3))
      get('angle').textContent=-a+'°'
      get('centre').textContent='('+x+', '+x+')'
      get('radius').textContent=r
      const mark=get('seal').querySelector('path')
      const same=mark.getAttribute('d')===path && mark.getAttribute('transform')===rotation
      status.textContent=same?'The outline and angle match the page logo.':'The drawing differs from the page logo.'
    }catch{
      if(seq!==pending)return
      get('composition').hidden=true
      status.textContent='Calculation unavailable. Use the offline generator below.'
    }
  }
  seed.oninput=draw
  get('reset-seed').onclick=()=>{seed.value=seed.defaultValue;draw();seed.focus();seed.select()}
  document.querySelectorAll('.brand').forEach(button=>button.onclick=()=>{
    seed.value=seed.defaultValue
    get('method').open=false
    draw()
    dialog.showModal()
    dialog.scrollTop=0
  })
})()

// The six volumes share one review panel.
;(()=>{
 const shelf=document.querySelector('.shelf')
 const volumes=[...shelf.querySelectorAll('.volume')]
 let index=4
 function show(i){
   index=(i+volumes.length)%volumes.length
   volumes.forEach((v,n)=>{
     v.setAttribute('aria-pressed',String(n===index))
     document.getElementById(v.getAttribute('aria-controls')).hidden=n!==index
   })
 }
 volumes.forEach((v,i)=>v.addEventListener('click',()=>show(i)))
 shelf.parentElement.querySelectorAll('figcaption button').forEach((btn,i)=>btn.onclick=()=>show(index+(i?1:-1)))
 shelf.onkeydown=e=>{
   if(['ArrowRight','ArrowLeft'].includes(e.key)){
     e.preventDefault()
     show(index+(e.key==='ArrowRight'?1:-1))
     volumes[index].focus({preventScroll:true})
   }
 }
})()

// Horizontal gesture only. The browser keeps vertical scrolling and zoom.
;(()=>{
 const archive=document.querySelector('.archive')
 const shelf=archive.querySelector('.shelf')
 const arrows=archive.querySelectorAll('figcaption button')
 let start,ignoreClick=false
 shelf.addEventListener('pointerdown',e=>{
   ignoreClick=false
   start=e.isPrimary&&e.pointerType!=='mouse'?e:null
 })
 shelf.addEventListener('pointercancel',()=>start=null)
 shelf.addEventListener('pointerup',e=>{
   if(!start||start.pointerId!==e.pointerId)return
   const dx=e.clientX-start.clientX,dy=e.clientY-start.clientY
   start=null
   if(Math.abs(dx)<32||Math.abs(dx)<Math.abs(dy)*1.6)return
   ignoreClick=true
   arrows[dx<0?1:0].click()
 })
 shelf.addEventListener('click',e=>{
   if(ignoreClick&&e.detail){ignoreClick=false;e.stopPropagation()}
 },true)
})()

// Copy the full digest or revision without shortening what is printed.
;(()=>{
  const toggle=get('edition-toggle'),data=get('edition-data')
  toggle.onclick=()=>{
    data.hidden=!data.hidden
    toggle.setAttribute('aria-expanded',String(!data.hidden))
    if(!data.hidden)data.scrollIntoView({block:'nearest'})
  }
  const feedback=document.querySelector('#colophon .copy-feedback')
  let timer
  for(const button of document.querySelectorAll('#colophon [data-copy-id]')){
    button.onclick=async()=>{
      const field=get(button.dataset.copyId)
      if(!field.textContent)return
      try{
        await navigator.clipboard.writeText(field.textContent)
        feedback.textContent=field.id==='revision'?'Commit copied':'SHA-256 copied'
      }catch{
        const range=document.createRange()
        range.selectNodeContents(field)
        const selection=window.getSelection()
        selection.removeAllRanges()
        selection.addRange(range)
        feedback.textContent='Selected for copying'
      }
      clearTimeout(timer)
      timer=setTimeout(()=>{feedback.textContent=''},2200)
    }
  }
})()

// Both readers use the printed pages exported from the same PDF.
;(()=>{
  const pages=[...get('print-sources').querySelectorAll('img')]
  const chapters=[...document.querySelectorAll('#sample [data-page]')]
  const cover=document.querySelector('.folio-cover'),print=get('reader-print')
  const transcript=get('reader-text'),mode=get('read-mode'),body=report.querySelector('.reader-body')
  let page=0
  function select(index){
    page=Math.max(0,Math.min(pages.length-1,index))
    const label='Report 001, page '+(page+1)+'. '+chapters[page].lastChild.textContent
    for(const img of [print,cover.querySelector('img')]){
      img.src=pages[page].src
      img.alt=label
    }
    for(const [i,button] of chapters.entries()){
      button.setAttribute('aria-pressed',String(i===page))
      transcript.children[i].hidden=i!==page
    }
    for(const count of [get('reader-count'),get('sample-count')])count.textContent='0'+(page+1)+' / 04'
    for(const btn of document.querySelectorAll('[data-turn]'))btn.disabled=page+Number(btn.dataset.turn)<0||page+Number(btn.dataset.turn)>=pages.length
    body.scrollTop=0
  }
  for(const button of chapters)button.onclick=()=>select(Number(button.dataset.page))
  document.querySelectorAll('[data-turn]').forEach(btn=>btn.onclick=()=>select(page+Number(btn.dataset.turn)))
  function textView(active){
    print.hidden=active
    transcript.hidden=!active
    mode.textContent=active?'Print view':'Text view'
    mode.setAttribute('aria-pressed',String(active))
    body.scrollTop=0
  }
  mode.onclick=()=>textView(transcript.hidden)
  function open(first){
    select(first?0:page)
    textView(matchMedia('(max-width: 580px)').matches)
    report.showModal()
  }
  cover.onclick=()=>open(false)
  document.querySelectorAll('.sample-report').forEach(button=>button.onclick=()=>open(!button.closest('#sample')))
  report.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault()
      select(page+(e.key==='ArrowRight'?1:-1))
    }
  })
  document.querySelector('a[href="#records"]').addEventListener('click',()=>get('records').open=true)
  if(location.hash==='#records')get('records').open=true
})()

'use strict'
// Each claimant cites the same payment. ONCE consolidates P1 across the files.
const Absence=(()=>{
  async function check(ids){
    const records=ids.map(id=>'ONCE/1 absence EUR 2\ncredit P1 10000\nclaim '+id+' 5000 P1\n').join('')
    const book=await Once.open(records)
    const proof=Once.audit(book,ids[0])
    const result=Once.check(book,proof,ids[0])
    return {records,proof,supply:book.supply,demand:book.demand,gap:result.gap}
  }
  function draw(svg,n){
    // A continuous engraved loop with a different period on each claim.
    const d=[],period=7+n*2
    for(let i=0;i<=7200;i++){
      const a=i*Math.PI/144,b=a*(period+7/25)
      const r=67+27*Math.cos(b)+7*Math.cos(a*period)
      const theta=a+.23*Math.sin(b)
      d.push((i?'L':'M')+(r*Math.cos(theta)).toFixed(2)+' '+(r*Math.sin(theta)).toFixed(2))
    }
    const p=document.createElementNS(svg.namespaceURI,'path')
    p.setAttribute('d',d.join('')+'Z')
    svg.append(p)
  }
  function mount(){
    const el=id=>document.getElementById(id)
    const claims=Array.from(el('absence').querySelectorAll('[data-claim]'))
    const money=n=>'€'+(n/100n).toString()
    const active=b=>b.getAttribute('aria-pressed')==='true'
    const note=el('interpretation'),audit=el('audit')
    function link(id,name,text){
      const a=el(id)
      a.download=name
      a.href='data:text/plain;charset=utf-8,'+encodeURIComponent(text)
    }
    let seq=0
    async function update(){
      const run=++seq
      const ids=claims.filter(active).map(b=>b.dataset.claim)
      audit.hidden=true
      el('claimed').textContent=el('deficit').textContent=''
      note.textContent=''
      if(!ids.length){
        note.textContent='Select a claim to run ONCE.'
        return
      }
      try{
        const r=await check(ids)
        if(run!==seq)return
        el('funds').textContent=money(r.supply)
        el('claimed').textContent=money(r.demand)
        el('deficit').textContent=money(r.gap)
        el('deficit').classList.toggle('debt',r.gap>0n)
        note.textContent=r.gap
          ? 'Every pair fits. Together, the three claims exceed P1 by '+money(r.gap)+'.'
          : ids.length===2
          ? 'P1 covers '+ids.join(' and ')+'. The record says nothing about '+claims.find(b=>!active(b)).dataset.claim+'.'
          : 'P1 covers '+ids[0]+'. '+money(r.supply-r.demand)+' remains in this record.'
        el('input-records').textContent=r.records
        el('checked-proof').textContent=r.proof
        el('focus-claim').textContent='ONCE verified this proof locally with claim '+ids[0]+' as the focus. Amounts in the files are in cents.'
        const base='absence-'+ids.join('')
        link('input-file',base+(ids.length>1?'.bundle':'.once'),r.records)
        link('proof-file',base+(ids.length>1?'.audit':'.proof'),r.proof)
        audit.hidden=false
      }catch{
        if(run===seq)note.textContent='No result. Open the downloaded file in a browser with Web Crypto, or use HTTPS.'
      }
    }
    claims.forEach((b,n)=>{
      draw(b.querySelector('svg'),n)
      b.onclick=()=>{
        b.setAttribute('aria-pressed',String(!active(b)))
        b.querySelector('.choice').textContent=(active(b)?'Remove ':'Include ')+b.dataset.claim
        update()
      }
    })
    update()
  }
  if(typeof document!=='undefined'){
    const standalone=document.body.classList.contains('single-leaf')
    if(standalone&&location.protocol==='file:'){
      document.querySelectorAll('#absence a[href="../"]').forEach(a=>a.href='https://github.com/0xelligator')
      document.querySelector('.leaf-end').hidden=true
    }
    let mounted=false
    function route(){
      const show=standalone||location.hash==='#absence'
      document.body.classList.toggle('reading-absence',show)
      if(!show)return
      if(!mounted){mount();mounted=true}
      document.getElementById('absence-title').focus({preventScroll:true})
      window.scrollTo({top:0,behavior:'instant'})
    }
    if(!standalone)window.addEventListener('hashchange',route)
    route()
  }
  return {check}
})()

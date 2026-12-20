// Display exactly the record checked by the portable WITNESS verifier.
;(()=>{
  const panel=get('receipt'), action=get('alter-amount')
  const state=get('receipt-state'), note=get('receipt-note-live')
  let changed=false
  async function render(edit){
    action.disabled=true
    panel.dataset.result='pending'
    state.textContent='Checking signature'
    try{
      const result=await Assess(edit?'editedOrder':'order')
      if(result.state!==(edit?'REJECTED':'VERIFIED'))throw Error('Unexpected result')
      const record=result.record
      get('receipt-merchant').textContent=record.intent.params.merchant
      get('receipt-order').textContent='#'+record.intent.params.order
      get('receipt-amount').textContent='€'+record.amount_eur
      get('receipt-bytes').textContent=record.signature.slice(8)
      changed=edit
      panel.dataset.result=edit?'fail':'pass'
      state.textContent=edit?'Invalid signature':'Valid signature'
      note.textContent=edit?'The amount changed from €49 to €94. The original signature no longer matches.':'The signature matches the €49 request. A transfer record is still needed to confirm payment.'
      action.textContent=edit?'Restore original':'Change one amount'
      action.disabled=false
    }catch{
      panel.dataset.result='unknown'
      state.textContent='Check unavailable'
      note.textContent='The browser could not complete the check. Try a recent browser with Ed25519 support.'
    }
  }
  action.onclick=()=>render(!changed)
  render(false)
})()

// Work from the actual receipt result. Other records are scenario assumptions.
;(()=>{
  const boxes=[...get('pieces').querySelectorAll('input')]
  const save=get('save-case')
  const plates=[...document.querySelectorAll('.cuts')].map(holder=>{
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
    svg.setAttribute('viewBox','0 0 2115 744')
    holder.append(svg)
    return [[875,350,-95,45],[1162,285,-55,19],[1290,473,30,26],[1420,373,109,54]].map(([x,y,angle,bend],i)=>{
      const part=document.createElementNS(svg.namespaceURI,'path')
      part.setAttribute('transform','translate('+x+' '+y+') rotate('+(angle/5)+')')
      let d=''
      for(let j=0;j<20;j++){
        const dy=j*5.7-54, left=-109+17*Math.sin(j*13+i),right=113+15*Math.cos(j*7)
        d+='M'+left+' '+dy+' Q0 '+(dy-bend)+' '+right+' '+(dy-13)
      }
      part.setAttribute('d',d)
      svg.append(part)
      return part
    })
  })
  function update(){
    const {receipt,transfer,mandate,delivery}=Object.fromEntries(boxes.map(b=>[b.value,b.checked]))
    const state=get('receipt').dataset.result
    const amount=get('receipt-amount').textContent
    get('case-amount').textContent=(amount?amount+' · ':'')+'Example Store · Order 1049'
    const title=transfer?'The record shows a €49 credit.':'Payment remains unconfirmed.'
    const lines=[
      !receipt?'Receipt integrity is unknown.':state==='pass'?'The €49 signature is valid.':state==='fail'?'The €94 copy fails the signature check.':'Receipt verification is unavailable.',
      transfer?'The simulated credit matches order 1049.':'No transfer record links funds to the order.',
      !mandate?'Spending authority is unknown.':transfer?'The €49 credit is within the stated €50 limit.':receipt&&state==='pass'?'The request is within the stated €50 limit.':'The limit is €50. No reliable amount is available to compare.',
      delivery?'Delivery is recorded, but actual receipt of goods is unverified.':'Delivery is unknown.'
    ]
    get('case-count').textContent='Your report  /  '+boxes.filter(b=>b.checked).length+' of 4 records'
    get('case-result').textContent=title
    get('case-result').style.color=transfer?'':'var(--red)'
    get('case-lines').textContent=lines.join(' ')
    get('restore-case').disabled=boxes.every(b=>b.checked)
    plates.forEach(parts=>parts.forEach((p,i)=>p.classList.toggle('lifted',!boxes[i].checked)))
    save.disabled=(receipt&&!['pass','fail'].includes(state))||typeof reviewPDF!=='function'
    save.onclick=()=>{
      const key=(!receipt?'o':state==='pass'?'v':'x')+[transfer,mandate,delivery].map(Number).join('')
      const link=node('a')
      link.href=URL.createObjectURL(reviewPDF(key))
      link.download='Elligator-1049-'+key.toUpperCase()+'.pdf'
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),30000)
    }
  }
  get('pieces').onchange=update
  get('restore-case').onclick=()=>{boxes.forEach(b=>b.checked=true);update()}
  new MutationObserver(update).observe(get('receipt'),{attributes:true,attributeFilter:['data-result']})
  update()
})()

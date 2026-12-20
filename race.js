// Synthetic order. An already claimed token has one send left, not a second save.
function retrySchedules(atomic=false){
  const results=[]
  function visit(workers,slot,sent,steps,key){
    if(workers.every(w=>w.done)){
      results.push({key,steps,total:sent.length*100})
      return
    }
    workers.forEach((worker,i)=>{
      if(worker.done)return
      const next=workers.map(w=>({...w})),w=next[i],name=i?'C':'B'
      let action,record=slot,ledger=sent
      if(w.token){
        w.done=true
        const seen=sent.includes(w.token)
        if(!seen)ledger=sent.concat(w.token)
        action='Send '+w.token+(seen?' (already used)':'')
      }else if(w.read){
        record=w.token=name
        action='Save '+name
      }else if(atomic){
        record=w.token=slot||name
        action=(slot?'Reuse ':'Claim ')+record
      }else{
        w.read=true
        w.token=slot
        action=slot?'Read '+slot:'Read empty'
      }
      visit(next,record,ledger,steps.concat([[i+1,action,ledger.length*100]]),key+(i+1))
    })
  }
  visit([{},{}],null,[],[],'')
  return results
}
if(typeof document==='undefined')module.exports=retrySchedules
else {
 const by=id=>document.getElementById(id)
 const separate=retrySchedules(),atomic=retrySchedules(true)
 const options=[...document.querySelectorAll('.race-options button')]
 let current
 function show(mode){
   if(current===mode)return
   const trace=mode==='atomic'?atomic.find(r=>r.key==='1212'):separate.find(r=>r.key===(mode==='move'?'11212':'121122'))
   by('race-rows').replaceChildren(...trace.steps.map(([worker,action,total],i)=>{
     const row=document.createElement('tr')
     if(total>(trace.steps[i-1]?.[2]||0))row.className='credited'
     for(const value of [i+1,worker,action,'$'+total]){
       const cell=document.createElement('td');cell.textContent=value;row.append(cell)
     }
     return row
   }))
   by('race-bill').textContent='$'+trace.total
   by('race-bill').style.color=trace.total>100?'var(--red)':'inherit'
   by('race-method').textContent=mode==='atomic'?'Atomic claim':'Separate read and save'
   by('race-reason').textContent=mode==='atomic'?'Both workers get token B. The ledger accepts it once.':mode==='move'?'Worker 2 reads after B is saved and reuses it. The second send adds nothing.':'Both workers read an empty slot. B and C have different nonces, so the ledger accepts both.'
   by('race-entries').textContent=trace.total>100?'Two charges':'One charge'
   by('failures').dataset.payments=trace.total>100?'two':'one'
   for(const option of options)option.setAttribute('aria-pressed',String(option.dataset.mode===mode))
   if(current && !matchMedia('(prefers-reduced-motion: reduce)').matches){
     by('race-bill').animate?.([{opacity:.55,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:185,easing:'ease-out'})
   }
   current=mode
 }
 for(const option of options)option.onclick=()=>show(option.dataset.mode)
 show('start')
 const filter=by('apf-filter')
 filter.onchange=()=>{
   let n=0
   for(const row of by('apf-list').children){
     row.hidden=!!filter.value&&row.dataset.category!==filter.value
     if(!row.hidden)n++
   }
   by('apf-count').textContent=n+' cases'
 }
 filter.onchange()
}

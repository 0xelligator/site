// Capture the initial text before navigation, demos or other scripts change it.
;(()=>{
  const byId=id=>document.getElementById(id)
  const proof=JSON.parse(byId('page-proof').textContent)
  const encode=text=>new TextEncoder().encode(text)
  const clean=text=>text.replace(/\s+/gu,' ').trim()
  const lines=[], headline=byId('headline')
  let start,end
  for(const root of document.querySelectorAll('title,header.mast,main#main,footer.wrap,dialog')){
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
    while(walker.nextNode()){
      const node=walker.currentNode
      if(node.parentElement.closest('svg,script,style,template'))continue
      const value=clean(node.data)
      if(!value)continue
      if(headline.contains(node)){
        start??=lines.length
        end=lines.length+1
      }
      lines.push(value)
    }
  }
  const original=lines.slice(start,end).join(' ')
  lines.splice(start,end-start,original)
  const payload=title=>encode(lines.map((line,i)=>i===start?title:line).join('\n')+'\n')
  const bytes=hex=>Uint8Array.from(hex.match(/../g),pair=>parseInt(pair,16))
  const modal=byId('signature'),copy=byId('proof-copy'),status=byId('proof-status')
  let revision=0
  function report(state,label,message){
    status.dataset.result=state
    status.textContent=label
    byId('proof-detail').textContent=message
  }
  async function check(){
    const run=++revision, title=copy.value
    report('','Checking','Checking the text locally.')
    try{
      const key=await crypto.subtle.importKey('raw',bytes(proof.publicKey),'Ed25519',false,['verify'])
      const ok=await crypto.subtle.verify('Ed25519',key,bytes(proof.signature),payload(title))
      if(run!==revision)return
      if(ok)report('pass','Signature matches','The text matches the signature under the included public key.')
      else report('fail','Rejected',title===original?'The page text failed verification under the included key.':'The edited copy failed verification. The published page is unchanged.')
    }catch{
      if(run===revision)report('','Unavailable','This browser could not run the check. Use the offline instructions below.')
    }
  }
  function restore(){copy.value=original;check()}
  copy.addEventListener('input',()=>{
    revision++
    report('','Unchecked','Verify the edited copy against the original signature.')
  })
  byId('check-copy').onclick=check
  byId('restore-copy').onclick=restore
  byId('verify-page').onclick=()=>{
    modal.showModal()
    modal.scrollTop=0
    restore()
  }
  byId('proof-key').textContent=proof.publicKey
  byId('proof-sig').textContent=proof.signature
  // Ed25519 SubjectPublicKeyInfo prefix, followed by the raw 32-byte key.
  const pem=btoa(String.fromCharCode(...bytes('302a300506032b6570032100'+proof.publicKey)))
  const files={text:payload(original),sig:bytes(proof.signature),key:'-----BEGIN PUBLIC KEY-----\n'+pem+'\n-----END PUBLIC KEY-----\n'}
  for(const [id,data] of Object.entries(files)){
    byId('file-'+id).href=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}))
  }
})()

/* Each path checks a public fixture. The three labels describe the named check only.
   An invalid runtime or unexpected input is an error, never a successful verdict. */
const Assess = (() => {
  const expect = (ok,why) => {if(!ok) throw new Error(why)}
  const usdc = n => (n/1000000n)+'.'+String(n%1000000n).padStart(6,'0').replace(/0{1,4}$/,'')+' test USDC'
  const eur = n => '€'+(n/100n)+(n%100n?'.'+String(n%100n).padStart(2,'0'):'')
  const complete = {state:'VERIFIED'}
  async function replay(id) {
    const early=id==='incomplete'
    const bytes=early?Witness.earlier():Witness.replay()
    const samples=await Witness.inspect(bytes)
    const run=early?samples.find(r=>!r.test.match):samples[0]
    expect(run && Boolean(run.test.match)!==early, 'Unexpected archive case')
    const {proof,auth,s,digest}=run
    const receipt=proof.count+' verified'
    const amount=usdc(BigInt(auth.value))
    const range=s.from_block+' to '+s.to_block
    const files=[[early?'WITNESS-v0.5.0-replay.zip':'WITNESS-challenge-7742902699.zip',bytes]]
    let raw=['Base Sepolia / chain '+s.chain_id,'Blocks '+range,'Archive SHA-256',digest,'Signed chain head',proof.head].join('\n')
    if(early) {
      const remaining=Number(auth.validBefore)-s.to_block_timestamp
      expect(remaining>0 && s.logs.length===0,'Unexpected recording cutoff')
      return {state:'INCOMPLETE',scope:'Settlement',title:'The recording ends too soon.',
        body:'The signed payment authorization was still valid when the recording stopped. No matching transfer appears in the supplied blocks.',
        rows:[['Signed receipts',receipt],['Authorized',amount],['Time left at cutoff',remaining+' seconds']],
        limit:'A later transfer remains possible. These records cannot tell the reviewer whether a retry is safe.',
        raw:raw+'\nWITNESS result: not_established\nAt cutoff: unsettled_pending_expiry',files}
    }
    const log=s.logs[1]
    const key=[s.chain_id,log.transactionHash,Number(log.logIndex)].join(':')
    const n=BigInt(log.data)
    raw+='\nEvent (chain, transaction, log index)\n'+key+'\nWITNESS result: payment_attested_and_settled'
    if(id==='matched') return {...complete,scope:'Recorded transfer',title:'The transfer matches.',
      body:'WITNESS matched the signed x402 authorization to the recorded Base Sepolia token events for the same payer, recipient and amount.',
      rows:[['Signed receipts',receipt],['Transfer',usdc(n)],['Block',String(Number(log.blockNumber))]],
      limit:'This checks the supplied test records. It cannot establish delivery or the completeness of the blockchain data.',raw,files}
    const two=id==='double'
    const original=books['sepolia.once']
    const input=two?original:original.split('claim demo-2 ')[0]
    const book=await Once.open(input)
    expect(book.asset==='test-USDC'&&book.scale===6&&book.credits.size===1&&book.credits.get(key)===n,'Credit does not match the WITNESS event')
    const focus=two?'demo-2':'demo-1'
    const certificate=two?books['sepolia.proof']:Once.audit(book,focus)
    const result=Once.check(book,certificate,focus)
    expect(result.gap===(two?n:0n),'Unexpected shortfall')
    const name=two?'sepolia':'one-claim'
    files.push([name+'.once',input],[name+'.proof',certificate])
    raw+='\n\nONCE records\n'+input+'\nONCE certificate\n'+certificate
    return {...complete,scope:two?'Transfer and shortfall proof':'Transfer and allocation proof',shortfall:result.gap>0n,title:two?'One transfer cannot cover both claims.':'One claim is covered.',
      body:two?'WITNESS found one matching test transfer. Two fictional claims cite that exact event. ONCE verifies the minimum shortfall.':'The same test transfer now backs one fictional claim. Remove the second claim and ONCE verifies full coverage.',
      rows:[['Recorded transfer',usdc(n)],['Amount claimed',usdc(book.demand)],['Minimum shortfall',usdc(result.gap)]],
      limit:two?'The certificate proves a gap in these records. It cannot decide which claim takes priority.':'This finding covers only the supplied claim. It cannot exclude claims in other records.',raw,files}
  }
  async function merchant(id) {
    const {bundle:original,pin}=merchantExample
    const text=Witness.canonical(original)
    const proof=await Witness.verifyExport(text,pin)
    expect(proof.count===1 && proof.verdict==='chain_verified','Invalid sample')
    const record=JSON.parse(original.chain)
    const files=[['order-1049.json',text]]
    const raw='Example key fingerprint\n'+pin+'\nSigned receipt digest\n'+proof.head
    const limit='Fictional order. The sample key checks the receipt. No settlement record is included.'
    const scope='Receipt integrity'
    const amount='€'+record.amount_eur
    if(id==='order')return {...complete,scope,record,files,raw,limit,
      title:'The signature matches the '+amount+' receipt.',
      body:'The agent recorded a payment request. A separate transfer record is needed to confirm that the merchant received the funds.',
      rows:[['Order',record.intent.params.order],['Signed amount',amount],['Signature','Valid']]}
    // Change only the amount, leaving the receipt and manifest signatures intact.
    const altered={...record,amount_eur:94}
    const copy={...original,chain:Witness.canonical(altered)+'\n'}
    let invalid=false
    try {await Witness.verifyFirst(copy,pin)}
    catch(e){if(e.message!=='Invalid signature')throw e;invalid=true}
    expect(invalid,'Edited amount unexpectedly verified')
    files.push(['order-1049-edited.json',Witness.canonical(copy)])
    return {state:'REJECTED',scope,record:altered,files,raw,limit,
      title:'The edited amount fails verification.',
      body:'The amount changed after signing. The same signature no longer matches the receipt.',
      rows:[['Signed amount',amount],['Edited amount','€'+altered.amount_eur],['Signature','Invalid']]}
  }
  async function bundle(id) {
    const edited=id==='changed'
    const valid=await Witness.receipts(0)
    const files=[['original.json',Witness.sampleBundle(0)]]
    const raw='Example key fingerprint\n'+Witness.expectedKey+'\nOriginal chain head\n'+valid.head
    if(!edited) return {...complete,scope:'Receipt integrity',title:'All seven signatures are valid.',
      body:'The receipts match the signed record. Change one amount to see what the check detects.',
      rows:[['Receipt count',String(valid.count)],['Chain digest','Matches'],['Signatures','Valid']],
      limit:'A valid signature does not prove that money moved. This sample uses an included key. For an independent check, obtain its fingerprint separately.',raw,files}
    let mismatch=false, invalid=false
    try {await Witness.receipts(1)} catch(e) {if(e.message!=='Chain digest mismatch')throw e;mismatch=true}
    try {await Witness.first(1)} catch(e) {if(e.message!=='Invalid signature')throw e;invalid=true}
    expect(mismatch&&invalid,'The altered receipt did not fail both checks')
    files.push(['altered.json',Witness.sampleBundle(1)])
    return {state:'REJECTED',scope:'Receipt integrity',title:'The first receipt changed.',
      body:'The example edits one amount after signing. WITNESS detects a different chain digest and an invalid signature on receipt 1.',
      rows:[['Original amount','EUR 0'],['Edited amount','EUR 4,999'],['First signature','Invalid']],
      limit:'The altered file fails verification. This alone says nothing about whether a transfer took place.',
      raw:raw+'\nAltered bundle: Chain digest mismatch\nFirst receipt: Invalid signature',files}
  }
  async function invoices(id) {
    const changed=id==='fixed'
    const name=changed?'fixed':'three'
    const file=name+'.bundle',audit=name+'.audit'
    const book=await Once.open(books[file])
    const check=Once.check(book,books[audit],'A')
    expect(book.asset==='EUR' && book.scale===2 && book.demand===15000n && book.supply===(changed?15000n:10000n) && check.gap===(changed?0n:5000n),'Unexpected allocation result')
    return {...complete,scope:changed?'Allocation proof':'Shortfall certificate',shortfall:check.gap>0n,title:changed?'All three invoices are covered.':'The minimum shortfall is '+eur(check.gap)+'.',
      body:changed?'A second payment of €50 covers invoice B. Invoices A and C share the original €100.':'Invoices A, B and C each claim €50 from the same €100 payment. Any two fit. Together they exceed the available funds by €50.',
      rows:[['Available payments',eur(book.supply)],['Invoices',eur(book.demand)],['Minimum shortfall',eur(check.gap)]],
      limit:'The unsigned certificate applies to the submitted files. It cannot establish ownership, settlement or fraud.',
      raw:'Focus A\nInput files\n'+books[file]+'\nCertificate ('+books[audit].length+' bytes)\n'+books[audit],
      files:[[file,books[file]],[audit,books[audit]]]}
  }
  return async id=>{
    if(['double','single','matched','incomplete'].includes(id))return replay(id)
    if(['order','editedOrder'].includes(id))return merchant(id)
    if(['valid','changed'].includes(id))return bundle(id)
    if(['gap','fixed'].includes(id))return invoices(id)
    throw Error('Unknown case')
  }
})()

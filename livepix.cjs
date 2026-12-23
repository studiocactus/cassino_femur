const {pixDie}=require('./public/game.js')
function donation(m,since){
 if(!m.id||m.flagged||m.currency!=='BRL'||!Number.isSafeInteger(m.amount)||!(Date.parse(m.createdAt)>=since))return
 const fee=m.coverFees===true?m.fee:0
 if(!Number.isSafeInteger(fee)||fee<0)return
 const amount=(m.amount-fee)/100
 if(!pixDie(amount))return
 const name=String(m.username||'').trim().replace(/^@/,'')
 if(!/^[\p{L}\d_ .-]{1,25}$/u.test(name))return
 return {mode:'LivePix',amount,name,receipt:m.id,createdAt:m.createdAt}
}
const shared={}
async function recent(since,env=process.env,session=shared){
 const {LIVEPIX_ID:client_id,LIVEPIX_SECRET:client_secret}=env
 if(!client_id||!client_secret)return null
 if(!session.token||Date.now()>=session.expires){
 const res=await fetch('https://oauth.livepix.gg/oauth2/token',{method:'POST',body:new URLSearchParams({client_id,client_secret,grant_type:'client_credentials',scope:'messages:read'}),signal:AbortSignal.timeout(10000)})
 if(!res.ok)throw Error()
 const auth=await res.json()
 session.token=auth.access_token
 session.expires=Date.now()+Math.max(30,(auth.expires_in||300)-60)*1000
 }
 const events=[]
 for(let page=1;page<=10;page++){
 const res=await fetch('https://api.livepix.gg/v2/messages?currency=BRL&limit=100&page='+page,{headers:{Authorization:'Bearer '+session.token},signal:AbortSignal.timeout(10000)})
 if(!res.ok){if(res.status===401)session.expires=0;throw Error()}
 const {data}=await res.json()
 for(const m of data){
 const event=donation(m,since)
 if(event)events.push(event)
 }
 if(data.length<100||data.some(m=>Date.parse(m.createdAt)<since))break
 }
 return events.sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt))
}
function connect(award){
 const status={state:'desativada'}
 let since=Date.now(),timer
 status.start=()=>{clearTimeout(timer);shared.token=null;since=Date.now();poll()}
 if(!process.env.LIVEPIX_ID||!process.env.LIVEPIX_SECRET)return status
 async function poll(){
 try{
 const started=Date.now()
 for(const event of await recent(since))award(event,Date.now())
 since=Math.max(since,started-60000)
 status.state='conectada'
 }catch{status.state='erro'}
 timer=setTimeout(poll,status.state==='erro'?30000:5000)
 }
 poll()
 return status
}
module.exports={connect,donation,recent}

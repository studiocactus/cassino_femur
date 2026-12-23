function donation(m,since){
 if(!m.id||m.flagged||m.currency!=='BRL'||![400,600,800,1000,1200,2000].includes(m.amount)||!(Date.parse(m.createdAt)>=since))return
 const name=String(m.username||'').trim().replace(/^@/,'')
 if(!/^[\p{L}\d_ .-]{1,25}$/u.test(name))return
 return {mode:'LivePix',amount:m.amount/100,name,receipt:m.id}
}
let token,expires=0
async function recent(since){
 const {LIVEPIX_ID:client_id,LIVEPIX_SECRET:client_secret}=process.env
 if(!client_id||!client_secret)return null
 if(Date.now()>=expires){
 const res=await fetch('https://oauth.livepix.gg/oauth2/token',{method:'POST',body:new URLSearchParams({client_id,client_secret,grant_type:'client_credentials',scope:'messages:read'}),signal:AbortSignal.timeout(10000)})
 if(!res.ok)throw Error()
 const auth=await res.json()
 token=auth.access_token
 expires=Date.now()+Math.max(30,(auth.expires_in||300)-60)*1000
 }
 const res=await fetch('https://api.livepix.gg/v2/messages?currency=BRL&limit=100',{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(10000)})
 if(!res.ok){if(res.status===401)expires=0;throw Error()}
 const {data}=await res.json()
 return data.reverse().map(m=>donation(m,since)).filter(Boolean)
}
function connect(award){
 const status={state:'desativada'}
 if(!process.env.LIVEPIX_ID||!process.env.LIVEPIX_SECRET)return status
 const since=Date.now()
 async function poll(){
 try{
 for(const event of await recent(since))award(event,Date.now())
 status.state='conectada'
 }catch{status.state='erro'}
 setTimeout(poll,status.state==='erro'?30000:5000)
 }
 poll()
 return status
}
module.exports={connect,donation,recent}

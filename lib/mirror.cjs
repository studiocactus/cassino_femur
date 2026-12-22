const {getCache}=require('@vercel/functions')
const clean=(x,n=32)=>String(x??'').replace(/[<>&"']/g,'').slice(0,n)
const integer=n=>Number.isSafeInteger(n)&&n>=0?n:0
const score=n=>Number.isSafeInteger(n*2)&&typeof n==="number"&&n>=0?n:0
function snapshot(raw){
 if(!Array.isArray(raw?.players)||!Array.isArray(raw.history)||!/^\d{4}-\d{2}$/.test(raw.month)||raw.players.length>5000)throw Error('snapshot')
 const roll=e=>({name:clean(e.name),source:clean(e.source,52),sides:[4,6,8,10,12,20].includes(e.sides)?e.sides:10,value:integer(e.value),total:score(e.total),start:integer(e.start),effect:clean(e.effect,70)})
 const log=(raw.log||[]).map(x=>({time:integer(x.time),type:clean(x.type),name:clean(x.name),target:clean(x.target),source:clean(x.source,52),value:integer(x.value),score:score(x.score),otherScore:score(x.otherScore),amount:score(x.amount)}))
 const activity=(raw.activity||[]).slice(0,6).map(x=>({time:integer(x.time),name:clean(x.name),text:clean(x.text,180)}))
 return {log,activity,interval:integer(raw.interval)||300,duration:integer(raw.duration)||8,month:raw.month,players:raw.players.map(p=>({name:clean(p.name),icon:integer(p.icon)%5,score:score(p.score)})),history:raw.history.slice(0,30).map(roll),pending:integer(raw.pending),connected:raw.connected===true,event:raw.event?{...roll(raw.event),rollId:integer(raw.event.start),start:Date.now()-Math.min(9000,Math.max(-9000,Number(raw.event.age??Date.now()-raw.event.start)||0))}:null,at:Date.now()}
}
async function mirror(req,res,s,seal,unpack,cache=getCache()){
 const k='cassino-femur-live-v1'
 if(req.method==='POST'&&s.role==='channel'){
 const data=snapshot(req.body)
 await cache.set(k,seal({data,until:Date.now()+2592000000}),{ttl:2592000})
 return res.json({ok:true})
 }
 if(req.method==='GET'&&['admin','overlay','channel'].includes(s.role)){
 const item=unpack(await cache.get(k))
 const data=item?.data
 if(data&&s.role==='overlay'){
 const {month,players,interval,duration,event,at}=data
 return res.json({data:{month,players,interval,duration,event,at},now:Date.now()})
 }
 return res.json({data:data||null,now:Date.now()})
 }
 return res.status(403).json({})
}
module.exports={mirror,snapshot}

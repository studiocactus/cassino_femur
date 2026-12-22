const {getCache}=require('@vercel/functions')
const clean=(x,n=32)=>String(x??'').replace(/[<>&"']/g,'').slice(0,n)
const integer=n=>Number.isSafeInteger(n)&&n>=0?n:0
const score=n=>Number.isSafeInteger(n*2)&&typeof n==="number"&&n>=0?n:0
function snapshot(raw){
 if(!Array.isArray(raw?.players)||!Array.isArray(raw.history)||!/^\d{4}-\d{2}$/.test(raw.month)||raw.players.length>5000)throw Error('snapshot')
 const roll=e=>({name:clean(e.name),source:clean(e.source,52),sides:[4,6,8,10,12,20].includes(e.sides)?e.sides:10,value:integer(e.value),total:score(e.total),start:integer(e.start),effect:clean(e.effect,70)})
 return {month:raw.month,players:raw.players.map(p=>({name:clean(p.name),icon:integer(p.icon)%5,score:score(p.score)})),history:raw.history.slice(0,30).map(roll),pending:integer(raw.pending),connected:raw.connected===true,event:raw.event?roll(raw.event):null,at:Date.now()}
}
async function mirror(req,res,s,seal,unpack,cache=getCache()){
 const k='cassino-femur-live-v1'
 if(req.method==='POST'&&s.role==='channel'){
 const data=snapshot(req.body)
 await cache.set(k,seal({data,until:Date.now()+90000}),{ttl:90})
 return res.json({ok:true})
 }
 if(req.method==='GET'&&s.role==='admin'){
 const item=unpack(await cache.get(k))
 return res.json({data:item?.data||null,now:Date.now()})
 }
 return res.status(403).json({})
}
module.exports={mirror,snapshot}

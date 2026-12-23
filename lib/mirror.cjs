const {getCache}=require('@vercel/functions')
const clean=(x,n=32)=>String(x??'').replace(/[<>&"']/g,'').slice(0,n)
const integer=n=>Number.isSafeInteger(n)&&n>=0?n:0
const score=n=>Number.isSafeInteger(n*2)&&typeof n==="number"&&n>=0?n:0
function snapshot(raw){
 if(!Array.isArray(raw?.players)||!Array.isArray(raw.history)||!/^\d{4}-\d{2}$/.test(raw.month)||raw.players.length>5000)throw Error('snapshot')
 const roll=e=>({name:clean(e.name),source:clean(e.source,52),sides:[4,6,8,10,12,20].includes(e.sides)?e.sides:10,value:integer(e.value),total:score(e.total),start:integer(e.start),effect:clean(e.effect,70)})
 const log=(raw.log||[]).map(x=>({time:integer(x.time),type:clean(x.type),actor:clean(x.actor),name:clean(x.name),target:clean(x.target),source:clean(x.source,52),value:integer(x.value),score:score(x.score),otherScore:score(x.otherScore),amount:score(x.amount)}))
 const activity=(raw.activity||[]).slice(0,6).map(x=>({time:integer(x.time),name:clean(x.name),text:clean(x.text,180)}))
 const picks=Object.fromEntries(Object.entries(raw.picks||{}).filter(([k])=>k.startsWith('@')).map(([k,v])=>[clean(k,33),{luck:integer(v?.luck)||null,bad:integer(v?.bad)||null}]))
 const ack=raw.ack?{id:clean(raw.ack.id,40),error:clean(raw.ack.error,120)}:null
 const t=raw.test
 const test=t&&['alerta','resumo','geral','ranking'].includes(t.target)?{target:t.target,sides:integer(t.sides),duration:integer(t.duration),start:Date.now()-integer(t.age),id:integer(t.start)}:null
 return {test,picks,ack,editable:raw.editable===true,log,activity,interval:integer(raw.interval)||300,duration:integer(raw.duration)||8,month:raw.month,players:raw.players.map(p=>({name:clean(p.name),alias:clean(p.alias),icon:integer(p.icon)%5,badges:(p.badges||[]).slice(0,8).map(x=>clean(x,70)),score:Math.ceil(score(p.score))})),history:raw.history.slice(0,30).map(roll),pending:integer(raw.pending),connected:raw.connected===true,event:raw.event?{...roll(raw.event),rollId:integer(raw.event.start),start:Date.now()-Math.min(9000,Math.max(-9000,Number(raw.event.age??Date.now()-raw.event.start)||0))}:null,at:Date.now()}
}
async function mirror(req,res,s,seal,unpack,cache=getCache()){
 const k='cassino-femur-live-v1'
 const editKey=k+'-edit'
 const read=async key=>{const token=await cache.get(key);return token?unpack(token):null}
 const testKey=k+'-admin-top3'
 const routeKey=k+'-program',sources=['resumo','geral','ranking','alerta','legacy']
 const sourceKey=id=>k+'-source'+(id==='resumo'?'':'-'+id)
 async function desk(){
 const [cue,...reports]=await Promise.all([read(routeKey),...sources.map(id=>read(sourceKey(id)))])
 const now=Date.now()
 const online=sources.filter((id,i)=>reports[i]?.at&&now-reports[i].at<20000)
 const active=cue?.until>now?cue:null
 const ack=active&&online.some(id=>id!=='legacy'&&reports[sources.indexOf(id)]?.received===active.start)
 return {cue:active&&{target:active.target,start:active.start,until:active.until,route:active.route},online,ready:online.some(id=>id!=='legacy'),shown:reports[sources.indexOf('alerta')]?.shown,received:ack?active.start:null,now}
 }
 if(req.query?.action==='direct'){
 if(req.method!=='POST'||!['channel','admin','moderator'].includes(s.role))return res.status(403).json({})
 const {target,duration}=req.body||{}
 if(!['resumo','geral','ranking','alerta','stop'].includes(target)||![8,15,30,60].includes(duration))return res.status(400).json({})
 const data=(await read(k))?.data,now=Date.now()
 const {online}=await desk()
 const route=online.includes(target)?target:null
 if(target!=='stop'){
 if(!data?.players?.length||!data.connected||now-data.at>45000)return res.status(409).json({error:'Aguardando o placar do Femo0.'})
 if(data.event||data.pending)return res.status(409).json({error:'Aguarde a rodada terminar.'})
 if(!route)return res.status(409).json({error:online.includes('legacy')?'Há uma fonte antiga conectada. Atualize o cache da fonte no OBS.':'Fonte não detectada. Confira o link privado e atualize o cache no OBS.'})
 if(target==='alerta'&&!data.history?.[0]?.value)return res.status(409).json({error:'Ainda não há uma rodada concluída.'})
 if(target==='alerta'&&req.body.expectedRoll!==undefined&&req.body.expectedRoll!==data.history[0].start)return res.status(409).json({error:'Outra rodada acabou de entrar. Confira o último resultado.'})
 }
 const cue={target,route,start:now,duration,until:now+1000*(target==='stop'?5:target==='alerta'?8.5:duration)}
 if(target==='alerta')cue.roll=data.history[0]
 await cache.set(routeKey,seal(cue),{ttl:duration+5})
 return res.json({cue,now})
 }
 if(req.query?.action==='top3'){
 if(s.role!=='admin'||req.method!=='POST')return res.status(403).json({})
 const data=(await read(k))?.data,now=Date.now()
 if(!data?.connected||now-data.at>45000||data.event||data.pending||data.test&&now-data.test.start<46000)return res.status(409).json({})
 const previous=await read(testKey)
 if(previous&&now-previous.start<15000)return res.status(409).json({})
 await cache.set(testKey,seal({start:now,until:now+30000}),{ttl:30})
 return res.json({ok:true,start:now})
 }
 if(req.query?.action==='edit'){
 if(req.method!=='POST'||!['admin','moderator'].includes(s.role))return res.status(403).json({})
 const data=(await read(k))?.data
 if(!data?.editable||Date.now()-data.at>45000)return res.status(409).json({error:'Aguarde a conexão do painel atualizado do Femo0.'})
 const pending=await read(editKey)
 if(pending&&pending.id!==data.ack?.id)return res.status(409).json({error:'Aguarde a confirmação da alteração anterior.'})
 const {month,name,expected,score,login,twitchId,mergeScore,alias,wasAlias}=req.body||{}
 const p=data.players.find(p=>p.name===name)
 if(req.body?.removePix===true){
 if(!data.canRemovePix)return res.status(409).json({error:'Atualize a página principal do Femo0 para habilitar a exclusão.'})
 if(!p||!name.startsWith('Pix · ')||month!==data.month||p.score!==expected||wasAlias!==(p.alias||''))return res.status(409).json({error:'Confira o cadastro Pix e o saldo atual.'})
 const id=require('node:crypto').randomUUID()
 await cache.set(editKey,seal({id,month,name,expected,wasAlias,removePix:true,actor:s.role==='moderator'?s.login:'Thenees',until:Date.now()+30000}),{ttl:30})
 return res.json({id})
 }
 const saved=typeof name==='string'?data.picks?.['@'+name.toLowerCase()]:null
 if(alias!==undefined&&(!p||(alias!==''&&!require('../public/game.js').validAlias(alias))||wasAlias!==(p.alias||'')))return res.status(409).json({error:'Confira o nome atual e tente de novo.'})
 const numbers=req.body?.numbers===true
 const {luck,bad,wasLuck,wasBad}=req.body||{}
 if(login&&(!/^[a-z0-9_]{1,25}$/.test(login)||!/^\d+$/.test(twitchId)||!p))return res.status(400).json({error:'Login inválido.'})
 if((numbers||login)&&s.role!=='moderator')return res.status(403).json({})
 if(numbers&&(![luck,bad].every(n=>n===null||Number.isInteger(n)&&n>=1&&n<=20)||luck!==null&&luck===bad||wasLuck!==(saved?.luck??null)||wasBad!==(saved?.bad??null)))return res.status(409).json({error:'Confira as escolhas atuais.'})
 if((!p&&!(numbers&&saved))||month!==data.month||expected!==(p?.score??null)||!numbers&&!login&&alias===undefined&&score===expected||!(score===null&&!p)&&(!Number.isSafeInteger(score*2)||typeof score!=='number'||score<0||score>1e9))return res.status(409).json({error:'Confira o novo saldo e atualize o placar.'})
 const id=require('node:crypto').randomUUID()
 await cache.set(editKey,seal({id,month,name,expected,score,login,twitchId,mergeScore,alias,wasAlias,numbers,luck,bad,wasLuck,wasBad,actor:s.role==='moderator'?s.login:'Thenees',until:Date.now()+30000}),{ttl:30})
 return res.json({id})
 }
 if(req.method==='POST'&&s.role==='channel'){
 const data=snapshot(req.body)
 data.canRemovePix=req.body.canRemovePix===true
 data.sentAt=integer(req.body.sentAt)||data.at
 await cache.set(k,seal({data,until:Date.now()+2592000000}),{ttl:2592000})
 const edit=data.editable?await read(editKey):null
 return res.json({ok:true,desk:await desk(),edit:edit?.id!==data.ack?.id?edit:null})
 }
 if(req.method==='GET'&&['admin','moderator','overlay','channel'].includes(s.role)){
 const item=unpack(await cache.get(k))
 const data=item?.data
 if(data&&s.role==='overlay'){
 const {month,players,interval,duration,event,at}=data
 let test=data.test
 const signal=await read(testKey)
 if(signal&&Date.now()-signal.start<8000&&(!test||signal.start>test.start)){
 test={target:'resumo',sides:20,duration:8,start:signal.start,id:signal.start}
 if(!signal.received)await cache.set(testKey,seal({...signal,received:true}),{ttl:20})
 }
 const id=sources.includes(req.query?.source)?req.query.source:'legacy'
 const [current,source]=await Promise.all([read(routeKey),read(sourceKey(id))])
 const now=Date.now()
 const cue=current?.until>now&&(current.target==='stop'||current.route===id)?current:undefined
 const received=cue&&(Number(req.query?.ack)===cue.start||id==='resumo'&&!req.query?.version)?cue.start:null
 const shown=id==='alerta'?integer(Number(req.query.shown)):undefined
 if(!source?.at||now-source.at>=4000||source.received!==received||shown!==source.shown)
 await cache.set(sourceKey(id),seal({at:now,received,shown,until:now+30000}),{ttl:30})
 const clock=(data.sentAt||at)+now-at
 const recent=id==='alerta'?data.history.filter(e=>clock-e.start<=300000).reverse():undefined
 return res.json({data:{month,players,interval,duration,event,at,test,cue,recent,clock},now:Date.now()})
 }
 const signal=s.role==='admin'?await read(testKey):null
 return res.json({data:data||null,desk:await desk(),now:Date.now(),top3Received:signal?.received?signal.start:undefined})
 }
 return res.status(403).json({})
}
module.exports={mirror,snapshot}

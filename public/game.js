function playerLogin(name){
 return /^vau$/i.test(name)?'wallbavaria':name
}
function mergePlayers(db){
 for(const list of [db.players,db.opening]){
 if(!Array.isArray(list))continue
 const old=list.find(p=>/^vau$/i.test(p.name))
 if(!old)continue
 const current=list.find(p=>/^wallbavaria$/i.test(p.name))
 if(current){
 current.score+=old.score
 list.splice(list.indexOf(old),1)
 }else old.name='wallbavaria'
 list.sort((a,b)=>b.score-a.score)
 }
 for(const row of [...(db.queue||[]),...(db.history||[]),...(db.log||[])]){
 row.name=playerLogin(row.name)
 if(row.target)row.target=playerLogin(row.target)
 }
 return db
}
function fmtPoints(n){return String(n).replace(".",",")}
function createGame(read,write,r,live=false){
const icons=[0,1,2,3,4].map(i=>"art/"+i+".png")
const month=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'}).slice(0,7)
const seed=['Dino','Gatãão','João','Didiiii','João de Barco','Riokão','Vic','Blackzera'].map((name,i)=>({name,score:[171,158,151,129,109,89,77,48][i],icon:i%5}))

const initial=read();let db=initial?JSON.parse(initial):{month:month(),players:live?[]:seed,queue:[],history:[],cool:{}}
if(live)mergePlayers(db)
if(live&&Array.isArray(db.opening)){
 for(const [before,login] of [['Ferrrrzoka','ferrzoka'],['Riokão','RRioki']]){
 const original=db.opening.find(p=>p.name===before)
 const player=db.players.find(p=>p.name===before)
 if(!original||!player)continue
 const duplicate=db.players.find(p=>p.name.toLowerCase()===login.toLowerCase())
 if(duplicate){
 player.score+=duplicate.score
 db.players.splice(db.players.indexOf(duplicate),1)
 }
 original.name=player.name=login
 for(const e of [...db.history,...db.queue,...(db.log||[])]){
 if(e.name===before)e.name=login
 if(e.target===before)e.target=login
 }
 db.players.sort((a,b)=>b.score-a.score)
 }
}
function findPlayer(name){
 if(live)name=playerLogin(name)
 const exact=db.players.find(p=>p.name.toLowerCase()===name.toLowerCase())
 if(exact||!db.opening||!/^\w+$/.test(name))return exact
 const candidates=db.players.filter(p=>db.opening.some(o=>o.name===p.name)&&
 p.name.normalize('NFD').replace(/[\u0300-\u036f ]/g,'').toLowerCase()===name.toLowerCase())
 return candidates.length===1?candidates[0]:undefined
}
function save(){write(JSON.stringify(db))}
function special(now){
 const [y,m,d]=new Date(now).toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'}).split('-').map(Number)
 return d>new Date(Date.UTC(y,m,0)).getUTCDate()-7
}
function transfer(body,now,id){
 const parts=body.match(/^!transferir\s+@?(\w{1,25})\s+@?(\w{1,25})\s+([1-9]\d{0,8}|[uú]ltimo)$/iu)
 if(!parts)return 'Use !transferir @origem @destino 7 ou ultimo'
 const log=db.log??=[]
 if(log.some(x=>x.transferId===id))return 'Mensagem já processada.'
 const from=findPlayer(parts[1]),to=findPlayer(parts[2])
 if(!from||!to)return 'Confira os dois nomes no ranking.'
 if(from===to)return 'Escolha dois participantes diferentes.'
 const last=/^[uú]/iu.test(parts[3])
 let amount=Number(parts[3]),roll
 if(last){
 if(db.queue.some(e=>e.total==null&&findPlayer(e.name)===from&&e.source.startsWith('!cass')))return 'Aguarde o resultado do dado.'
 roll=log.findLast(x=>x.type==='Dado'&&x.name===from.name&&x.source?.startsWith('!cass'))
 if(!roll)return 'Nenhuma rodada de !cass registrada para essa pessoa.'
 if(log.some(x=>x.rollTime===roll.time&&x.name===from.name))return 'O último dado já foi transferido.'
 amount=roll.value
 }
 if(!Number.isSafeInteger(amount)||amount<=0||amount>from.score)return 'Saldo insuficiente ou valor inválido.'
 from.score-=amount
 to.score+=amount
 log.push({time:now,type:'Transferência',transferId:id,name:from.name,target:to.name,amount,score:from.score,otherScore:to.score,rollTime:roll?.time})
 db.players.sort((a,b)=>b.score-a.score)
 save()
 return from.name+' → '+to.name+' · '+amount+' pts transferidos'
}
function command(name,body,now,auth){
 tick(now)
 if(/^!transferir\s/i.test(body)){
 if(live&&name==='femo0'&&auth?.owner&&auth.id)return transfer(body,now,auth.id)
 return
 }
 if(!special(now))return
 const key='@'+name.toLowerCase()
 db.picks??={}
 const pick=body.match(/^!sorte\s+(\d{1,2})\s+(\d{1,2})$/i)
 if(pick&&!db.picks[key]){
 const luck=Number(pick[1]),bad=Number(pick[2])
 if(luck!==bad&&Math.min(luck,bad)>0&&Math.max(luck,bad)<=20){
 db.picks[key]={luck,bad};save()
 }
 return
 }
 const target=body.match(/^!alvo\s+@?(\w{1,25})$/i)
 const prize=db.prizes?.find(x=>x.key===key&&x.until>=now)
 if(!target||!prize)return
 const p=findPlayer(name)
 const other=findPlayer(target[1])
 if(!p||!other||p===other)return
 if(prize.flash)[p.score,other.score]=[other.score,p.score]
 else{
 const amount=Math.floor(other.score/2)
 p.score+=amount;other.score-=amount
 }
 ;(db.log??=[]).push({time:now,type:prize.flash?'Troca':'Sorte',name:p.name,target:other.name,score:p.score,otherScore:other.score})
 db.prizes.splice(db.prizes.indexOf(prize),1)
 db.players.sort((a,b)=>b.score-a.score)
 save()
}
function applySpecial(e,p){
 if(!e.pick)return
 if(e.value===e.pick.bad){
 const last=db.players.filter(x=>x!==p).sort((a,b)=>a.score-b.score||a.name.localeCompare(b.name))[0]
 if(!last)return
 const amount=Math.floor(p.score/4)
 p.score-=amount;last.score+=amount
 e.effect='Azar! '+amount+' pts para '+last.name
 }else if(e.value===e.pick.luck){
 db.prizes=(db.prizes||[]).filter(x=>x.until>=e.start+3500)
 db.prizes.push({key:'@'+e.name.toLowerCase(),until:e.start+123500,flash:e.flash})
 e.effect=(e.flash?'Troca':'Sorte')+'! !alvo @login em 2 min'
 }
}

function tick(now){
 let changed=false
 if(db.month!==month()){
 write(JSON.stringify(db),db.month)
 db={month:month(),players:[],queue:[],history:[],cool:{}}
 changed=true
 }
 while(db.queue.length){
 const e=db.queue[0]
 if(now<e.start+3500)break
 if(e.total==null){
 let p=findPlayer(e.name)
 if(!p)db.players.push(p={name:e.name,score:0,icon:e.icons[0]})
 p.score+=e.value
 applySpecial(e,p)
 e.total=p.score
 db.players.sort((a,b)=>b.score-a.score)
 ;(db.log??=[]).push({time:e.start+3500,type:'Dado',name:p.name,value:e.value,sides:e.sides,source:e.source,score:p.score,effect:e.effect})
 db.history=[e,...db.history].slice(0,30)
 changed=true
 }
 if(now<e.start+8500)break
 db.queue.shift();changed=true
 }
 if(changed)save()
}
function play({name,sub,mode,amount,receipt,flash=false},now){
 if(typeof name!=='string'||!/^[\p{L}\d_ .-]{1,25}$/u.test(name)||!name.trim())throw Error()
 name=name.trim()
 if(live&&mode!=='LivePix')name=playerLogin(name)
 if(live&&mode==='LivePix')name='Pix · '+name
 const key='@'+name.toLowerCase(),paid=mode==='LivePix'||mode==='Subs'
 if(!(live&&mode==='Subs')&&!['LivePix','!cass','Trinca'].includes(mode)||paid&&![4,6,8,10,12,20].includes(amount))throw Error()
  if(live&&(paid||mode==='Trinca'&&receipt)){
 if(!receipt||db.receipts?.includes(receipt))return
 ;(db.receipts??=[]).push(receipt)
 }
 let a=r(5),icons=[a,a,a]
 if(mode==='!cass'){
 let left=Math.ceil((db.cool[key]+300000-now)/1000)
 if(left>0)return {msg:'Aguarde '+left+' s para jogar novamente.'}
 db.cool[key]=now
 if(r(10)!==0){
 do{icons=[r(5),r(5),r(5)]}while(icons.every(i=>i===icons[0]))
 save();return {icons,msg:'Sem trinca. Tente em 5 min.'}
 }
 }
 const sides=paid?amount:sub?20:10
 const pick=!paid&&sub&&special(now)?db.picks?.[key]:undefined
 db.queue.push({name,icons,sides,pick,flash,value:r(1,sides+1),source:mode==='Subs'?amount+' subs presenteados':paid?'LivePix • R$ '+amount:sub?'!cass • Sub':'!cass • Sem sub',start:Math.max(now,(db.queue.at(-1)?.start||0)+8700)})
 save();return {icons:paid?null:icons,msg:db.queue.length>1?'Na fila • posição '+db.queue.length:'Rodada iniciada'}
}

function adjust(name,score,expected,now){
 if(live)name=playerLogin(name)
 tick(now)
 const p=db.players.find(x=>x.name.toLowerCase()===name.toLowerCase())
 if(!Number.isSafeInteger(score*2)||typeof score!=="number"||score<0||score>1e9||!name.trim()||(!p&&!/^[\p{L}\d_ .-]{1,25}$/u.test(name))||(p?.score??null)!==expected)throw Error('Confira o nome e os pontos. O placar pode ter mudado.')
 if(!p)db.players.push({name,score,icon:0})
 else p.score=score
 ;(db.log??=[]).push({time:now,type:'Ajuste',name,previous:expected,score})
 db.players.sort((a,b)=>b.score-a.score)
 save()
}
return {play,save,command,adjust,snapshot:()=>db,state(now){
tick(now)
const e=db.queue[0]
return {icons,players:db.players,history:db.history,month:db.month,pending:Math.max(0,db.queue.length-1),event:e&&{...e,age:now-e.start,value:e.total!=null?e.value:null}}
}}
}
if(typeof module!=='undefined'){module.exports=createGame;module.exports.mergePlayers=mergePlayers}





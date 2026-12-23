const knownLogins=new Map([['vau','wallbavaria'],['joão de barco','joaodebarco'],['ferrrrzoka','ferrzoka'],['riokão','RRioki']])
// Apply legacy scoreboard labels only to the original opening balance.
const openingLogins=new Map([
 ['paolo','paolo_yohar'],['cofeeman','CoffeMan0'],['bluezin','WeirdBlueBox'],['blackzera','blakk_08'],
 ['guay','guay_16'],['gatããão','Gatomiopia'],['syvam','Syvam_'],['patonyyy','SouPatony'],
 ['paula','paulatani'],['didiiii','didizitas'],['ruivão','ruivowrs'],['cidaaaaa','garotaacida'],['trebitz','trebitz']
])
function playerLogin(name){
 return knownLogins.get(name.toLowerCase())||name
}
const pixPrefix='Pix · '
function pixPlayer(players,name){
 const key=name.trim().toLowerCase()
 const accounts=players.filter(p=>!p.name.startsWith(pixPrefix))
 const direct=accounts.find(p=>p.name.toLowerCase()===key)
 if(direct)return direct
 const matches=accounts.filter(p=>p.login?.toLowerCase()===key)
 if(matches.length)return matches.length===1?matches[0]:undefined
 const labels=accounts.filter(p=>validAlias(p.alias)&&p.alias.trim().toLowerCase()===key)
 return labels.length===1?labels[0]:undefined
}
function reconcilePix(db){
 const links=new Map()
 for(const row of [...db.players,...(db.queue||[]),...(db.history||[]),...(db.log||[])]){
 if(!row.name?.startsWith(pixPrefix)||links.has(row.name.toLowerCase()))continue
 const target=pixPlayer(db.players,row.name.slice(pixPrefix.length))
 if(target)links.set(row.name.toLowerCase(),target.name)
 }
 if(!links.size)return
 // Keep the Twitch record even when the Pix balance was higher.
 for(const list of [db.players,db.opening])list?.sort((a,b)=>Number(a.name.startsWith(pixPrefix))-Number(b.name.startsWith(pixPrefix)))
 mergePlayers(db,links)
}
function mergePlayers(db,aliases=knownLogins){
 const initialMerge=aliases===knownLogins
 if(aliases===knownLogins&&Array.isArray(db.opening)&&(Number(db.loginsMigrated)||0)<3){
 const labels=new Set(db.opening.map(p=>p.name.toLowerCase()))
 const versions=new Map([['cofeeman',2],['paolo',3]])
 const previous=Number(db.loginsMigrated)||0
 const changes=[...openingLogins].filter(([key])=>labels.has(key)&&(versions.get(key)||1)>previous)
 aliases=new Map([...knownLogins,...changes])
 db.loginsMigrated=3
 }
 const rename=name=>aliases.get(name.toLowerCase())||name
 for(const list of [db.players,db.opening]){
 if(!Array.isArray(list))continue
 const seen=new Map()
 for(const p of [...list]){
 p.name=rename(p.name)
 p.score=Math.ceil(p.score)
 const key=p.name.toLowerCase(),existing=seen.get(key)
 if(existing){
 if(p.badges||!existing.badges)existing.icon=p.icon
 if(p.badges)existing.badges=p.badges
 existing.score+=p.score
 list.splice(list.indexOf(p),1)
 }else seen.set(key,p)
 }
 list.sort((a,b)=>b.score-a.score)
 }
 for(const row of [...(db.queue||[]),...(db.history||[]),...(db.log||[])]){
 row.name=rename(row.name)
 if(row.target)row.target=rename(row.target)
 }
 for(const [old,login] of aliases){
 const key='@'+login.toLowerCase()
 if(old===key.slice(1))continue
 for(const map of [db.picks,db.cool])if(map?.['@'+old]!=null){
 map[key]??=map['@'+old];delete map['@'+old]
 }
 for(const prize of db.prizes||[])if(prize.key==='@'+old)prize.key=key
 }
 if(initialMerge)reconcilePix(db)
 return db
}
function validAlias(value){return typeof value==='string'&&/^[\p{L}\p{M}\d_ .·-]{1,32}$/u.test(value)&&!!value.trim()}
function playerLabel(p){return validAlias(p.alias)?p.alias:p.name}
function pixDie(amount){
 if(typeof amount!=='number'||!Number.isFinite(amount))return 0
 if(amount>=20)return 20
 return [4,6,8,10,12].includes(amount)?amount:0
}
function fmtPoints(n){return String(Math.ceil(n))}
function createGame(read,write,r,live=false){
const icons=[0,1,2,3,4].map(i=>"art/"+i+".png")
const month=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'}).slice(0,7)
const seed=['Dino','Gatãão','João','Didiiii','João de Barco','Riokão','Vic','Blackzera'].map((name,i)=>({name,score:[171,158,151,129,109,89,77,48][i],icon:i%5}))

const initial=read();let db=initial?JSON.parse(initial):{month:month(),players:live?[]:seed,queue:[],history:[],cool:{}}
if(live)mergePlayers(db)
function findPlayer(name){
 if(live)name=playerLogin(name)
 const exact=db.players.find(p=>p.name.toLowerCase()===name.toLowerCase())
 if(exact||!db.opening||!/^\w+$/.test(name))return exact
 const candidates=db.players.filter(p=>db.opening.some(o=>o.name===p.name)&&
 p.name.normalize('NFD').replace(/[\u0300-\u036f ]/g,'').toLowerCase()===name.toLowerCase())
 return candidates.length===1?candidates[0]:undefined
}
function save(){write(JSON.stringify(db))}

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
function participantKey(name){
 return '@'+(findPlayer(name)?.name||name).toLowerCase()
}
function editParticipant(change,now,actor){
 tick(now)
 const {name,month,expected,luck,bad,id}=change
 const score=change.score==null?null:Math.ceil(change.score)
 if(month!==db.month||typeof name!=='string'||!name.trim())throw Error('Participante inválido.')
 const p=findPlayer(name)
 const key=participantKey(name)
 const old=db.picks?.[key]||{}
 if(id&&db.log?.some(x=>x.editId===id))return
 if((p?.score??null)!==expected||(!p&&!db.picks?.[key]))throw Error('Saldo alterado. Confira e tente de novo.')
 if(change.removePix===true){
 if(!p||p.name!==name||!name.startsWith(pixPrefix)||p.login||p.twitchId||change.wasAlias!==(p.alias||''))throw Error('Somente cadastros Pix sem vínculo podem ser excluídos.')
 if(db.queue.some(e=>e.name.toLowerCase()===name.toLowerCase()))throw Error('Aguarde o fim da rodada deste participante.')
 db.players.splice(db.players.indexOf(p),1)
 if(db.picks)delete db.picks[key]
 if(db.cool)delete db.cool[key]
 if(db.prizes)db.prizes=db.prizes.filter(x=>x.key!==key)
 ;(db.log??=[]).push({time:now,name,type:'Exclusão Pix',source:'Exclusão Pix · saldo anterior '+p.score,actor,previous:p.score,score:0,editId:id})
 save()
 return
 }
 if(score!=null&&(!Number.isSafeInteger(score*2)||score<0||score>1e9))throw Error('Use um saldo válido.')
 if(change.numbers){
 if((old.luck??null)!==change.wasLuck||(old.bad??null)!==change.wasBad)throw Error('Números alterados. Confira e tente de novo.')
 if(![luck,bad].every(n=>n===null||Number.isInteger(n)&&n>=1&&n<=20)||luck!==null&&luck===bad)throw Error('Escolha números diferentes entre 1 e 20.')
 }
 if(!p&&score===null&&!change.numbers)throw Error('Sem alteração.')
 if(change.login&&(!p||!/^\w{1,25}$/.test(change.login)||!/^\d+$/.test(change.twitchId)))throw Error('Login inválido.')
 if(change.login){
 const other=db.players.find(x=>x!==p&&x.name.toLowerCase()===change.login)
 if((other?.score??null)!==(change.mergeScore??null))throw Error('O saldo de destino mudou. Confira os dados antes de unir contas.')
 }
 if(change.alias!==undefined&&(!p||(change.alias!==''&&!validAlias(change.alias))||(p.alias||'')!==change.wasAlias))throw Error('Confira o nome atual e tente de novo.')
 const log=db.log??=[]
 if(score!=null&&score!==p?.score){
 if(p)p.score=score
 else db.players.push({name,score,icon:0})
 db.players.sort((a,b)=>b.score-a.score)
 log.push({time:now,name:p?.name||name,type:'Ajuste',actor,score,previous:expected,editId:id})
 }
 if(change.numbers){
 db.picks??={}
 if(luck==null&&bad==null)delete db.picks[key]
 else db.picks[key]={luck,bad}
 log.push({time:now,name:p?.name||name,type:'Números',actor,score:score??p?.score??0,source:'Sorte '+(luck??'—')+' · Azar '+(bad??'—'),editId:id})
 }
 if(change.login){
 const before=p.name
 p.login=change.login;p.twitchId=change.twitchId
 if(before.toLowerCase()!==change.login)delete p.badges
 mergePlayers(db,new Map([[before.toLowerCase(),change.login]]))
 const linked=findPlayer(change.login)
 linked.login=change.login;linked.twitchId=change.twitchId
 log.push({time:now,name:linked.name,type:'Login',source:'Vínculo de '+before,score:linked.score,actor,editId:id})
 }
 if(change.alias!==undefined){
 const linked=change.login?findPlayer(change.login):p
 const before=playerLabel(linked)
 if(change.alias)linked.alias=change.alias
 else delete linked.alias
 log.push({time:now,name:linked.name,type:'Nome',source:before+' → '+playerLabel(linked),score:linked.score,actor,editId:id})
 }
 save()
}
function command(name,body,now,auth){
 tick(now)
 if(/^!transferir\s/i.test(body)){
 if(live&&name==='femo0'&&auth?.owner&&auth.id)return transfer(body,now,auth.id)
 return
 }
 if(/^!(pontos|numeros)\s/i.test(body)){
 if(!live||!auth?.id||!(auth.moderator||auth.owner&&name==='femo0'))return
 const match=body.match(/^!(pontos|numeros)\s+@?(\w{1,25})\s+(\d{1,9}(?:[,.]\d+)?)(?:\s+(\d{1,2}))?$/i)
 if(!match)return 'Use !pontos @login 40 ou !numeros @login 7 3'
 const p=findPlayer(match[2]),old=db.picks?.[participantKey(match[2])]
 const numbers=match[1].toLowerCase()==='numeros'
 if(!p&&!(numbers&&old))return 'Participante não encontrado.'
 if(numbers!==!!match[4])return 'Confira a quantidade de números.'
 if(db.log?.some(x=>x.editId===auth.id))return
 const value=Number(match[3].replace(',','.'))
 try{
 editParticipant({name:p?.name||match[2],month:db.month,expected:p?.score??null,score:numbers?p?.score??null:value,numbers,luck:value,bad:Number(match[4]),wasLuck:old?.luck??null,wasBad:old?.bad??null,id:auth.id},now,name)
 return 'Alteração salva para '+match[2]
 }catch(e){return e.message}
 }
 const key=participantKey(name)
 const pick=body.match(/^!sorte\s+(\d{1,2})\s*,\s*(\d{1,2})$/i)
 if(pick){
 const luck=+pick[1],bad=+pick[2],max=auth?.sub===false?10:20
 if(luck===bad||Math.min(luck,bad)<1||Math.max(luck,bad)>max)return 'Escolha números diferentes entre 1 e '+max+'.'
 const old=db.picks?.[key]
 if(old?.luck&&old.bad)return 'Números já escolhidos. Peça a correção à moderação.'
 ;(db.picks??={})[key]={luck,bad}
 save()
 return 'Sorte '+luck+' · Azar '+bad
 }
 if(/^!(sorte|azar)\b/i.test(body))return 'Use !sorte 1,2'
 const target=body.match(/^!alvo\s+@?(\w{1,25})$/i)
 const prize=db.prizes?.find(x=>x.key===key&&x.until>=now)
 if(!target||!prize)return
 const p=findPlayer(name)
 const other=findPlayer(target[1])
 if(!p||!other||p===other)return
 if(prize.flash)[p.score,other.score]=[other.score,p.score]
 else{
 const amount=Math.ceil(other.score/2)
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
 const amount=Math.ceil(p.score/4)
 p.score-=amount;last.score+=amount
 ;(db.log??=[]).push({time:e.start+3500,type:'Transferência',actor:'Azar',name:p.name,target:last.name,amount,score:p.score,otherScore:last.score})
 e.effect='Azar! '+amount+' pts para '+last.name
 }else if(e.value===e.pick.luck){
 db.prizes=(db.prizes||[]).filter(x=>x.until>=e.start+3500)
 db.prizes.push({key:participantKey(e.name),until:e.start+123500,flash:e.flash})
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
 if(e.badges){p.badges=e.badges;p.login=e.name.toLowerCase()}
 p.score+=e.value
 applySpecial(e,p)
 e.total=p.score
 if(live){
 reconcilePix(db)
 p=findPlayer(e.name)||p
 e.total=p.score
 }
 db.players.sort((a,b)=>b.score-a.score)
 ;(db.log??=[]).push({time:e.start+3500,originalTime:e.originalTime,type:'Dado',name:p.name,value:e.value,sides:e.sides,source:e.source,score:p.score,effect:e.effect})
 db.history=[e,...db.history].slice(0,30)
 changed=true
 }
 if(now<e.start+8500)break
 db.queue.shift();changed=true
 }
 if(changed)save()
}
function identify(login,badges){
 const p=findPlayer(login)
 if(!p||p.name.startsWith('Pix · '))return
 if(p.login===login&&JSON.stringify(p.badges)===JSON.stringify(badges))return
 p.login=login;p.badges=badges
 if(p.name.toLowerCase()!==login)mergePlayers(db,new Map([[p.name.toLowerCase(),login]]))
 save()
}
function play({name,sub,mode,amount,receipt,badges,matchLogin=false,flash=false,originalTime},now){
 if(typeof name!=='string'||!/^[\p{L}\d_ .-]{1,25}$/u.test(name)||!name.trim())throw Error()
 name=name.trim()
 if(live&&mode!=='LivePix')name=playerLogin(name)
 if(live&&mode==='LivePix'){
 const linked=pixPlayer(db.players,name)
 if(matchLogin&&!linked)throw Error('Login não encontrado.')
 name=linked?linked.name:'Pix · '+name
 }
 const key='@'+name.toLowerCase(),paid=['LivePix','Subs','Sub','Resub','Bits'].includes(mode)
 if(!paid&&!['!cass','Trinca'].includes(mode))throw Error('Evento inválido')
 if(mode==='LivePix'&&!pixDie(amount))throw Error('Valor inválido')
 if(mode==='Bits'&&(!Number.isSafeInteger(amount)||amount<=50))return
 if(mode==='Subs'&&(!Number.isSafeInteger(amount)||amount<1))return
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
 const sides=mode==='LivePix'?pixDie(amount):paid||sub?20:10
 const pick=!paid?db.picks?.[participantKey(name)]:undefined
 const rolls=mode==='Subs'?amount:1
 for(let i=1;i<=rolls;i++){
 const source=({Subs:rolls===1?'1 sub presenteado':'Sub presenteado '+i+'/'+rolls,Sub:'Inscrição',Resub:'Renovação',Bits:amount+' Bits',LivePix:'LivePix • R$ '+String(amount).replace('.',',')})[mode]||(sub?'!cass • Sub':'!cass • Sem sub')
 const start=Math.max(now,(db.queue.at(-1)?.start||0)+8700)
 db.queue.push({name,badges,icons,sides,pick,flash,value:r(1,sides+1),source:originalTime?source+' · Recuperação':source,start,originalTime})
 }
 save();return {icons:paid?null:icons,msg:db.queue.length>1?'Na fila • posição '+db.queue.length:'Rodada iniciada'}
}

function adjust(name,score,expected,now){
 score=Math.ceil(score)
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
function restoreConfirmedJackpot(item,now){
 if(!live||!item||db.month!==item.month||now<item.at||now>=item.until||db.receipts?.includes(item.receipt))return
 tick(now)
 const p=findPlayer(item.name)
 if(!p||db.month!==item.month)return
 const log=db.log||[]
 // Apply only to the channel ledger that contains the preceding confirmed round.
 if(!log.some(x=>x.type==='Dado'&&x.name.toLowerCase()===item.anchor&&x.value===item.anchorValue&&Math.abs(x.time-item.anchorTime)<180000))return
 if([...log,...db.history,...db.queue].some(e=>findPlayer(e.name)===p&&(
 (e.source?.startsWith('!cass')&&Math.abs((e.originalTime??e.start??e.time)-item.at)<180000)||
 (e.type==='Ajuste'&&e.time>=item.at))))return
 return play({name:p.name,mode:'Trinca',sub:true,receipt:item.receipt,originalTime:item.at},now)
}
return {play,save,command,adjust,identify,editParticipant,restoreConfirmedJackpot,snapshot:()=>db,state(now){
tick(now)
const e=db.queue[0]
return {icons,players:db.players,history:db.history,month:db.month,pending:Math.max(0,db.queue.length-1),event:e&&{...e,age:now-e.start,value:e.total!=null?e.value:null}}
}}
}
// A fonte controla apenas o tempo de exibição. Nunca executa jogadas.
function alertQueue(storage,key){
 let done=[],queue=[],elapsed=0,lastTime=null,painted=0
 try{done=JSON.parse(storage.getItem(key)||'[]').filter(Number.isSafeInteger).slice(-60)}catch{}
 function receive(events,now){
 for(const e of events){
 if(!e)continue
 const id=e.rollId||e.start
 if(!Number.isSafeInteger(id)||id>now+2000||now-id>300000||done.includes(id))continue
 const item=queue.find(x=>x.rollId===id)
 if(item){
 if(e.value&&!item.value)Object.assign(item,e,{rollId:id})
 continue
 }
 if(queue.length<30)queue.push({...e,rollId:id})
 }
 }
 function next(){
 queue.shift();elapsed=painted=0;lastTime=null
 }
 function frame(time){
 const e=queue[0]
 if(!e)return
 // Ignore long gaps when the browser source is suspended.
 elapsed+=lastTime===null?0:Math.min(250,Math.max(0,time-lastTime))
 lastTime=time
 if(elapsed>=8500){
 if(!e.value||done.includes(e.rollId)){next();return frame(time)}
 elapsed=3500;painted=0
 }
 return {...e,age:elapsed,value:elapsed<3500?null:e.value}
 }
 function paint(id){
 if(!id||queue[0]?.rollId!==id||!queue[0].value||elapsed<3500||done.includes(id))return
 if(!painted){painted=elapsed;return}
 if(elapsed-painted<1200)return
 done=[...done,id].slice(-60)
 try{storage.setItem(key,JSON.stringify(done))}catch{}
 }
 return {receive,frame,paint,get last(){return done.at(-1)||0},get pending(){return queue.length}}
}
if(typeof module!=='undefined'){module.exports=createGame;module.exports.mergePlayers=mergePlayers;module.exports.validAlias=validAlias;module.exports.pixDie=pixDie;module.exports.alertQueue=alertQueue}





function createGame(read,write,r,live=false){
const icons=[0,1,2,3,4].map(i=>"art/"+i+".png")
const month=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'}).slice(0,7)
const seed=['Dino','Gatãão','João','Didiiii','João de Barco','Riokão','Vic','Blackzera'].map((name,i)=>({name,score:[171,158,151,129,109,89,77,48][i],icon:i%5}))

const initial=read();let db=initial?JSON.parse(initial):{month:month(),players:live?[]:seed,queue:[],history:[],cool:{}}
function save(){write(JSON.stringify(db))}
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
 if(!e.total){
 let p=db.players.find(x=>x.name.toLowerCase()===e.name.toLowerCase())
 if(!p)db.players.push(p={name:e.name,score:0,icon:e.icons[0]})
 e.total=p.score+=e.value
 db.players.sort((a,b)=>b.score-a.score)
 db.history=[e,...db.history].slice(0,30)
 changed=true
 }
 if(now<e.start+8500)break
 db.queue.shift();changed=true
 }
 if(changed)save()
}
function play({name,sub,mode,amount},now){
 if(typeof name!=='string'||!/^[\p{L}\d_ .-]{1,25}$/u.test(name)||!name.trim())throw Error()
 name=name.trim()
 const key='@'+name.toLowerCase(),paid=mode==='LivePix'
 if(!['LivePix','!cass','Trinca'].includes(mode)||paid&&![4,6,8,10,12,20].includes(amount))throw Error()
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
 db.queue.push({name,icons,sides,value:r(1,sides+1),source:paid?'LivePix • R$ '+amount:sub?'!cass • Sub':'!cass • Sem sub',start:Math.max(now,(db.queue.at(-1)?.start||0)+8700)})
 save();return {icons:paid?null:icons,msg:db.queue.length>1?'Na fila • posição '+db.queue.length:'Rodada iniciada'}
}

return {play,save,state(now){
tick(now)
const e=db.queue[0]
return {icons,players:db.players,history:db.history,month:db.month,pending:Math.max(0,db.queue.length-1),event:e&&{...e,age:now-e.start,value:e.total?e.value:null}}
}}
}
if(typeof module!=='undefined')module.exports=createGame



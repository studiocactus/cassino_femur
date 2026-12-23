const assert=require('node:assert/strict')
const create=require('./public/game.js')
let saved
const init=()=>create(()=>saved,x=>saved=x,(a,b)=>b?b-1:0)
let g=init(),t=Date.now()
const event={name:'Teste',mode:'!cass',sub:true}
g.play(event,t)
assert.match(g.play(event,t+1).msg,/Aguarde/)
g.play({...event,mode:'LivePix',amount:4},t+1)
assert.equal(g.state(t).pending,1)
assert.equal(g.state(t).event.value,null)
assert.equal(g.state(t+3500).event.total,20)
g=init()
assert.equal(g.state(t+9000).event.sides,4)
assert.equal(g.state(t+13000).event.total,24)
assert.equal(g.state(t+20000).history.length,2)
assert.throws(()=>g.play({...event,mode:'LivePix',amount:5},t))
g.play({...event,sub:false},t+300000)
assert.equal(g.state(t+303500).event.total,34)
for(const amount of [4,6,8,10,12,20]){
 t+=400000
 g.play({...event,mode:'LivePix',amount},t)
 assert.equal(g.state(t+4000).event.value,amount)
}
const real=create(()=>null,()=>{},(a,b)=>b?b-1:0,true)
const receive=require('./twitch.cjs').listener(real.play)
const msg=(id,user,text,sub=0)=>receive('@id='+id+';subscriber='+sub+';badges=moderator/1 :'+user+'!u@host PRIVMSG #femo0 :'+text,t)
const jackpot='thenees puxou a alavanca e saiu >| DinoDance | DinoDance | DinoDance |< 🎉 PARABÉNS @thenees! Você conseguiu os 3 DinoDance e ganhou o jackpot! 🎉'
msg(1,'thenees','!cass')
msg(2,'outro',jackpot)
assert.equal(real.state(t).event,undefined)
msg(3,'streamelements',jackpot)
msg(3,'streamelements',jackpot)
msg(4,'streamelements',jackpot)
assert.equal(real.state(t).event.sides,10)
assert.equal(real.state(t).pending,0)
msg(5,'femo0','!cass',1)
msg(6,'streamelements','femo0 puxou a alavanca e saiu >| A | B | C |< ... poxa')
assert.equal(real.state(t).pending,0)
msg(7,'sub1','!cass',1)
msg(8,'streamelements',jackpot.replaceAll('thenees','sub1'))
assert.equal(real.state(t+9000).event.sides,20)
assert.equal(real.state(t+13000).players.length,2)
const fs=require('node:fs'),path=require('node:path')
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'femur-'))
const store=require('./storage.cjs')(dir,'ranking')
const restart=()=>create(store.read,store.write,(a,b)=>b?b-1:0,true)
const session=restart()
session.save()
session.play({name:'Testador',mode:'Trinca',sub:true},t)
assert.equal(restart().state(t+4000).players[0].score,20)
assert.match(fs.readFileSync(path.join(dir,'Dados/ranking.txt'),'utf8'),/Testador - 20 pts/)
fs.writeFileSync(path.join(dir,'Dados/ranking.json'),'{')
assert.equal(restart().state(t+5000).players[0].score,20)
assert.equal(restart().state(t+11000).history.length,1)
const {donation}=require('./livepix.cjs')
const money={id:'a',username:'sub1',amount:600,currency:'BRL',createdAt:new Date(t).toISOString()}
assert.equal(donation({...money,amount:700},t),undefined)
assert.equal(donation({...money,amount:601},t),undefined)
assert.equal(donation(money,t).amount,6)
real.play(donation(money,t),t+30000)
real.play(donation(money,t),t+30000)
assert.equal(real.state(t+34000).pending,0)
assert.equal(real.state(t+34000).event.total,26)
const end=Date.parse('2026-12-28T18:00:00Z')
const specialGame=create(()=>null,()=>{},(a,b)=>b?b-1:0,true)
const subRoll=name=>({name,sub:true,mode:'Trinca'})
specialGame.play(subRoll('alvo'),end)
specialGame.command('sub1','!sorte 20,1',end+20000)
specialGame.play(subRoll('sub1'),end+21000)
specialGame.command('sub1','!alvo @alvo',end+30000)
assert.equal(specialGame.state(end+31000).players[0].score,30)
specialGame.command('sub1','!alvo @alvo',end+32000)
assert.equal(specialGame.state(end+33000).players[0].score,30)
specialGame.command('alvo','!sorte 1,20',end+35000)
specialGame.play(subRoll('alvo'),end+36000)
assert.equal(specialGame.state(end+40000).players[0].score,38)
let state
const giftGame=create(()=>state,json=>state=json,(a,b)=>b?b-1:0,true)
const giftLine=require('./twitch.cjs').listener(giftGame.play)
for(const amount of [4,6,8,10,12,20]){
 t+=20000
 const line='@id=g'+amount+';login=viewer;msg-id=submysterygift;msg-param-mass-gift-count='+amount+' :tmi.twitch.tv USERNOTICE #femo0'
 giftLine(line,t)
 giftLine(line,t)
 giftLine(line.replace('submysterygift','subgift;msg-param-community-gift-id=package').replace('id=g','id=i'),t)
 assert.equal(giftGame.state(t).event.sides,20)
 assert.equal(giftGame.state(t).pending,amount-1)
 t+=amount*8700
 giftGame.state(t)
}
assert.equal(giftGame.state(t+9000).players[0].score,1200)
giftLine('@id=x;login=viewer;msg-id=submysterygift;msg-param-mass-gift-count=5 :tmi.twitch.tv USERNOTICE #femo0',t+10000)
assert.equal(giftGame.state(t+10000).event.sides,20)
assert.equal(giftGame.state(t+10000).pending,4)
const webGame=create(()=>null,()=>{},(a,b)=>b?b-1:0,true)
webGame.adjust('teste',45,null,t)
assert.throws(()=>webGame.adjust('teste',20,44,t))
webGame.adjust('teste',40,45,t)
assert.equal(webGame.snapshot().log.length,2)
assert.equal(webGame.snapshot().players[0].score,40)
const events=[]
const reader=require('./twitch.cjs').listener(webGame.play,webGame.command,(...e)=>events.push(e))
reader('@id=try;subscriber=0 :thenees!u@host PRIVMSG #femo0 :!cass',t)
reader('@id=reply;subscriber=0 :streamelements!u@host PRIVMSG #femo0 :'+jackpot,t)
assert.equal(events.length,3);assert.equal(events[1][0],"StreamElements")
assert.equal(webGame.state(t+4000).players[1].score,10)
{
 let saved
 const session=()=>create(()=>saved,data=>saved=data,(a,b)=>b?7:0,true)
 const g=session(),now=Date.now()
 g.adjust('Didiiii',244,null,now)
 g.adjust('Thenees',38,null,now)
 const listen=require('./twitch.cjs').listener(g.play,g.command)
 const send=(id,body,user='femo0',uid='99',time=now+5000)=>listen('@badges=broadcaster/1;room-id=99;user-id='+uid+';id='+id+' :'+user+'!u@host PRIVMSG #femo0 :'+body,time)
 listen('@id=a;subscriber=1 :thenees!u@host PRIVMSG #femo0 :!cass',now)
 listen('@id=b;subscriber=0 :streamelements!u@host PRIVMSG #femo0 :'+jackpot,now)
 const last='!transferir @thenees @didiiii ultimo'
 send('early',last,'femo0','99',now+2000)
 assert.equal(g.state(now+4000).event.sides,20)
 const scores=()=>g.snapshot().players.map(x=>x.score)
 assert.deepEqual(scores(),[244,45])
 send('1',last,'viewer')
 send('2',last,'femo0','10')
 send('3','!transferir thenees didiiii 999')
 send('4','!transferir thenees thenees 1')
 send('5','!transferir thenees ausente 3')
 assert.deepEqual(scores(),[244,45])
 send('6',last)
 send('7',last)
 assert.deepEqual(scores(),[251,38])
 send('8','!transferir @thenees @didiiii 5')
 assert.deepEqual(scores(),[256,33])
 const again=session()
 again.command('femo0','!transferir @thenees @didiiii 5',now+6000,{owner:true,id:'8'})
 assert.deepEqual(again.snapshot().players.map(x=>x.score),[256,33])
}

{
 const players=[{name:'Ferrrrzoka',score:76,icon:1},{name:'Riokão',score:47,icon:3},{name:'Thenees',score:38,icon:4}]
 const month=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'}).slice(0,7)
 let raw=JSON.stringify({players,opening:players,month,history:[],queue:[],cool:{}})
 const load=()=>create(()=>raw,s=>raw=s,(a,b)=>b?7:0,true)
 let g=load(),now=Date.now()
 for(const name of ['rrioki','ferrzoka','thenees']){
 const event={name,mode:'Trinca',sub:true,receipt:'cass:'+name}
 g.play(event,now);g.state(now+10000);g=load();g.play(event,now+12000)
 assert.equal(g.snapshot().queue.length,0)
 now+=30000
 }
 assert.deepEqual(g.snapshot().players.map(p=>[p.name,p.score]),[['ferrzoka',83],['RRioki',54],['Thenees',45]])
}
{
 const game=require('./public/game.js'),scores=[{name:'Vau',score:45,icon:0},{name:'wallbavaria',score:4,icon:1}]
 const db={players:scores,opening:structuredClone(scores)}
 game.mergePlayers(db);game.mergePlayers(db)
 assert.deepEqual(db.players,[{name:'wallbavaria',score:49,icon:1}])
 assert.deepEqual(db.opening,db.players)
}

{
 const db={players:[{name:'João de Barco',score:53.5},{name:'Thenees',score:53.5}]}
 create.mergePlayers(db)
 assert.deepEqual(db.players.map(p=>[p.name,p.score]),[['joaodebarco',54],['Thenees',54]])
 const g=create(()=>null,()=>{},(a,b)=>b?1:0,true)
 const now=Date.now()
 g.adjust('Teste',8,null,now)
 g.editParticipant({month:g.snapshot().month,name:'Teste',expected:8,score:8,login:'teste123',twitchId:'123'},now,'canal')
 assert.equal(g.snapshot().players[0].name,'teste123')
 const line=require('./twitch.cjs').listener(g.play)
 line('@id=alone;login=teste123;msg-id=subgift;msg-param-origin-id=single :tmi.twitch.tv USERNOTICE #femo0',now)
 assert.equal(g.state(now).event.sides,20)
 for(const amount of [4,6,8,10,12,20]){
 const event=donation({...money,id:'pix'+amount,amount:100*amount},Date.parse(money.createdAt))
 g.play(event,now)
 assert.equal(g.snapshot().queue.at(-1).sides,amount)
 }
}

for(const loginsMigrated of [undefined,true]){
 const db={players:[{name:'cofeeMan',score:79}],opening:[{name:'cofeeMan',score:79}],loginsMigrated}
 create.mergePlayers(db)
 create.mergePlayers(db)
 assert.deepEqual(db.players,[{name:'CoffeMan0',score:79}])
}

for(const loginsMigrated of [undefined,true,2]){
 const db={players:[{name:'Paolo',score:4}],opening:[{name:'Paolo',score:4}],loginsMigrated}
 create.mergePlayers(db)
 create.mergePlayers(db)
 assert.deepEqual(db.players,[{name:'paolo_yohar',score:4}])
}

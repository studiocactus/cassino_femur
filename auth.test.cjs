const assert=require('node:assert/strict')
const test=require('node:test')
process.env.TWITCH_CLIENT_ID='test'
process.env.TWITCH_CLIENT_SECRET='test-only'
const {auth,callback}=require('./lib/twitch.cjs')
const {handleTwitchEvent,listener}=require('./public/twitch.js')
function res(){return {headers:{},setHeader(k,v){this.headers[k]=v},writeHead(code,h){this.code=code;Object.assign(this.headers,h)},end(){},status(code){this.code=code;return this},json(v){this.body=v}}}
test('OAuth e EventSub',async t=>{
 let login='femo0'
 const subscriptions=[]
 t.mock.method(global,'fetch',async(url,opt)=>{
 let result
 if(url.endsWith('/token'))result={access_token:'test-access',refresh_token:'test-refresh'}
 if(url.endsWith('/validate'))result={client_id:'test',user_id:'42',login,scopes:['user:read:chat','channel:read:subscriptions','bits:read'],expires_in:3600}
 if(url.includes('users?'))result={data:[{display_name:'Femo0',login}]}
 if(url.includes('streams?'))result={data:[{}]}
 if(url.includes('eventsub/')){subscriptions.push(JSON.parse(opt.body));result={}}
 return Response.json(result)
 })
 let response=res()
 await auth({query:{action:'login'},method:'GET'},response)
 const state=new URL(response.headers.Location).searchParams.get('state')
 const req={headers:{cookie:'__Host-oauth='+state},query:{code:'test',state}}
 await callback({...req,query:{state:'invalido',code:'test'}},response)
 assert.equal(response.headers.Location,'/?erro=autorizacao')
 login='outra'
 await callback(req,response)
 assert.equal(response.headers.Location,'/?erro=canal')
 login='femo0'
 await callback(req,response)
 assert.equal(response.headers.Location,'/')
 const cookie=response.headers['Set-Cookie'][0].split(';')[0]
 assert(!cookie.includes('test-access'))
 response=res()
 await auth({method:'GET',headers:{cookie},query:{}},response)
 assert.equal(response.body.login,'femo0')
 assert.equal(response.body.online,true)
 const restricted=res()
 assert.ok(response.body.overlay)
 await auth({method:'GET',headers:{cookie:'__Host-session='+response.body.overlay},query:{}},restricted)
 assert.equal(restricted.code,401)
 await auth({method:'GET',headers:{'x-overlay':'invalid'},query:{action:'overlay'}},restricted)
 assert.equal(restricted.code,401)
 const sub={method:'POST',query:{action:'events'},body:{session:'session-token'},headers:{cookie,origin:'https://cassinofemur.vercel.app'}}
 await auth(sub,response)
 assert.equal(subscriptions.length,5)
 assert.ok(subscriptions.some(s=>s.type==='channel.bits.use'))
 assert.equal(subscriptions[0].condition.user_id,'42')
 await auth({...sub,headers:{cookie,origin:'https://example.org'}},response)
 assert.equal(response.code,403)
 await auth({...sub,headers:{...sub.headers,cookie:cookie+'zzz'}},response)
 assert.equal(response.code,401)
})
test('Trincas do chat sem frase fixa, em ordem inversa e com entrega repetida',()=>{
 const create=require('./public/game.js'),now=Date.now()
 const game=create(()=>null,()=>{},(a,b)=>b?b-1:0,true)
 const receive=listener(game.play)
 const msg=(id,user,body,dt)=>receive('@id='+id+';subscriber=1 :'+user+'!u@host PRIVMSG #femo0 :'+body,now+dt)
 const reply=icon=>'thenees puxou a alavanca e saiu >| '+[icon,icon,icon].join(' | ')+' |<'
 msg(1,'thenees','!cass',0)
 msg(2,'fake',reply('femo0Tabaquin'),100)
 assert.equal(game.snapshot().queue.length,0)
 msg(3,'streamelements',reply('femo0Tabaquin'),200)
 msg(3,'streamelements',reply('femo0Tabaquin'),300)
 assert.equal(game.state(now+4200).event.sides,20)
 msg(4,'streamelements',reply('TwitchConHYPE')+' Parabéns!',1300000)
 msg(5,'thenees','!cass',1301000)
 assert.equal(game.state(now+1305000).players[0].score,40)
 assert.equal(game.snapshot().history.length,2)
})
test('Jackpot completo do bot sem comando usa categoria recente uma vez',()=>{
 const won=[],read=listener(e=>won.push(e)),now=Date.now()
 const msg=(id,name,text)=>read('@id='+id+';subscriber=1 :'+name+'!u@host PRIVMSG #femo0 :'+text,now)
 const hit='joaodebarco puxou a alavanca e saiu >| GoatEmotey | GoatEmotey | GoatEmotey |< 🎉 PARABÉNS @joaodebarco! Você conseguiu os 3 GoatEmotey e ganhou o jackpot! 🎉'
 msg(1,'joaodebarco','olá')
 msg(2,'outro',hit)
 msg(3,'streamelements',hit.replace('@joaodebarco','@outro'))
 assert.equal(won.length,0)
 msg(4,'streamelements',hit)
 msg(5,'streamelements',hit)
 assert.equal(won.length,1)
 assert.equal(won[0].sub,true)
})
test('Recuperação confirmada exige o histórico correto e respeita recibos e rodadas existentes',()=>{
 const now=Date.now(),create=require('./public/game.js')
 for(const existing of [true,false]){
 let raw
 const load=()=>create(()=>raw,s=>raw=s,(a,b)=>b?b-1:0,true)
 const game=load(),db=game.snapshot()
 db.players=[{name:'joaodebarco',score:154}]
 const item={name:'joaodebarco',month:db.month,at:now-600000,until:now+60000,receipt:'unique',anchor:'ferrzoka',anchorValue:9,anchorTime:now-1500000}
 assert.equal(game.restoreConfirmedJackpot(item,now),undefined)
 db.log=[{name:'ferrzoka',time:item.anchorTime,type:'Dado',value:9}]
 if(existing)db.log.push({name:item.name,source:'!cass • Sub',time:item.at+1000,type:'Dado',value:5})
 game.save()
 game.restoreConfirmedJackpot(item,now)
 load().restoreConfirmedJackpot(item,now+100)
 assert.equal(load().snapshot().queue.length,existing?0:1)
 assert.equal(load().state(now+5000).players[0].score,existing?154:174)
 assert.equal(load().restoreConfirmedJackpot(item,now+10000),undefined)
 }
})
test('Excluir Pix preserva recibos, rejeita saldo alterado, fila e contas Twitch',async()=>{
 const create=require('./public/game.js'),{mirror}=require('./lib/mirror.cjs')
 const cache=new Map(),now=Date.now(),name='Pix · Visitante'
 let raw
 const load=()=>create(()=>raw,data=>raw=data,()=>1,true)
 const game=load(),db=game.snapshot()
 db.players=[{name,score:0},{name:'canal',score:8}]
 db.receipts=['pix-unico']
 const change={name,month:db.month,expected:0,removePix:true,wasAlias:''}
 assert.throws(()=>game.editParticipant({...change,name:'canal',expected:8},now,'admin'))
 assert.throws(()=>game.editParticipant({...change,expected:4},now,'admin'))
 db.queue.push({name,start:now})
 assert.throws(()=>game.editParticipant(change,now,'admin'))
 db.queue=[]
 const request=async(role,action,body)=>{
 const r=res()
 await mirror({method:'POST',query:{action},body},r,{role,login:'mod'},JSON.stringify,JSON.parse,cache)
 return r
 }
 const state={...db,editable:true}
 await request('channel','mirror',state)
 assert.equal((await request('admin','edit',change)).code,409)
 state.canRemovePix=true
 await request('channel','mirror',state)
 assert.equal((await request('admin','edit',{...change,name:'canal',expected:8})).code,409)
 const id=(await request('moderator','edit',change)).body.id
 const edit=(await request('channel','mirror',state)).body.edit
 assert.equal(edit.id,id)
 game.editParticipant(edit,now,edit.actor)
 const restored=load()
 restored.editParticipant(edit,now,edit.actor)
 restored.play({name:'Visitante',mode:'LivePix',receipt:'pix-unico',amount:4},now)
 assert.equal(restored.snapshot().queue.length,0)
 assert.deepEqual(restored.snapshot().players.map(p=>p.name),['canal'])
 assert.equal(restored.snapshot().log.length,1)
 assert.equal(restored.snapshot().log[0].actor,'mod')
})
test('Trinca e presentes via EventSub',()=>{
 const received=[],win=e=>received.push(e),accept=listener(win)
 const send=(type,event)=>handleTwitchEvent({message_id:'evt'},{subscription:{type},event:{broadcaster_user_id:'42',...event}},accept,win,'42')
 const chat=(user,text)=>send('channel.chat.message',{message_id:user,chatter_user_login:user,chatter_user_id:'55',message:{text},badges:[{set_id:'subscriber',id:'1'}]})
 chat('viewer','!cass')
 chat('streamelements','viewer puxou a alavanca e saiu >| X | X | X |< 🎉 PARABÉNS @viewer! Você conseguiu os 3 X e ganhou o jackpot!')
 send('channel.subscription.gift',{user_login:'gifts',total:6})
 assert.equal(received[0].sub,true)
 assert.equal(received[1].amount,6)
})
test('Acesso Thenees não pode iniciar eventos do canal',async t=>{
 t.mock.method(global,'fetch',async url=>Response.json(url.endsWith('/token')?{access_token:'admin-access',refresh_token:'admin-refresh'}:{client_id:'test',login:'thenees',user_id:'88',scopes:['openid'],expires_in:3600}))
 const response=res()
 await auth({method:'GET',query:{action:'login',role:'admin'}},response)
 const params=new URL(response.headers.Location).searchParams
 assert.equal(params.get('scope'),'openid')
 const state=params.get('state')
 await callback({headers:{cookie:'__Host-oauth='+state},query:{state,code:'fake'}},response)
 assert.equal(response.headers.Location,'/')
 const cookie=response.headers['Set-Cookie'][0].split(';')[0]
 await auth({method:'POST',headers:{cookie,origin:'https://cassinofemur.vercel.app'},query:{action:'events'}},response)
 assert.equal(response.code,403)
})
test('Acompanhamento sem acesso a tokens ou alterações do ranking',async()=>{
 const {mirror}=require('./lib/mirror.cjs')
 let item
 const cache={set:async(k,v)=>{item=v},get:async()=>item}
 const call=async(method,role)=>{
 const response=res()
 await mirror({method,body:{month:'2026-12',players:[{name:'Guay',score:4}],history:[],log:[{name:'Guay',type:'Dado',score:4}],activity:[{name:'Guay',text:'trinca'}],interval:120,duration:12,token:'privado'}},response,{role},JSON.stringify,JSON.parse,cache)
 return response
 }
 assert.equal((await call('POST','admin')).code,403)
 assert.equal((await call('POST','channel')).body.ok,true)
 const result=(await call('GET','admin')).body.data
 assert.equal(result.players[0].score,4)
 assert(!('token' in result))
 assert.equal(result.log[0].score,4)
 assert.equal(result.activity[0].text,'trinca')
 const overlay=(await call('GET','overlay')).body.data
 assert.equal(overlay.interval,120)
 assert.equal(overlay.duration,12)
 assert.deepEqual(overlay.players,result.players)
 assert(!('log' in overlay||'activity' in overlay))
 assert.equal((await call('POST','overlay')).code,403)
})
test('Saldo arredondado para cima na edição, espelhamento e próxima rodada',()=>{
 const {snapshot}=require('./lib/mirror.cjs')
 let db
 const game=require('./public/game.js')(()=>db,data=>db=data,(a,b)=>b?5:0,true)
 const t=Date.now()
 game.adjust('Teste',32.5,null,t)
 game.play({mode:'Trinca',name:'teste',sub:true},t)
 const state=game.state(t+4000)
 assert.equal(snapshot(state).players[0].score,38)
 assert.equal(snapshot(state).event.total,38)
 assert.equal(JSON.parse(db).players.length,1)
})

test('Sorte e azar juntos, D10 no início do mês e correções por cargo',()=>{
 const create=require('./public/game.js')
 const game=create(()=>null,()=>{},(a,b)=>b?8:0,true)
 const t=Date.parse('2026-12-03T15:00:00Z')
 const read=listener(game.play,game.command)
 const send=(id,user,text,badge='')=>read('@id='+id+';user-id=123;room-id=99;subscriber=0;badges='+badge+' :'+user+'!u@host PRIVMSG #femo0 :'+text,t)
 send(1,'ana','!azar 8')
 send(2,'ana','!sorte 8,8')
 send(3,'ana','!sorte 11,8')
 assert.equal(game.snapshot().picks?.['@ana'],undefined)
 send(4,'ana','!sorte 3,8')
 assert.equal(game.snapshot().players.length,0)
 game.adjust('Ana',32,null,t)
 game.adjust('Bia',2,null,t)
 send(5,'x','!pontos @ana 500')
 send(6,'x','!numeros @ana 2 5')
 assert.equal(game.snapshot().players[0].score,32)
 game.play({name:'ana',sub:false,mode:'Trinca'},t)
 assert.deepEqual(game.state(t+4000).players.map(p=>p.score),[30,12])
 send(7,'mod','!pontos @ana 31,5','moderator/1')
 send(8,'mod','!numeros @ana 8 4','moderator/1')
 assert.equal(game.snapshot().players[0].score,32)
 assert.deepEqual(game.snapshot().picks['@ana'],{luck:8,bad:4})
 game.play({name:'ana',sub:false,mode:'Trinca'},t+10000)
 read('@id=9;subscriber=0;badges= :ana!u@host PRIVMSG #femo0 :!alvo @bia',t+15000)
 assert.deepEqual(game.state(t+16000).players.map(p=>p.score),[46,6])
})
test('Edição remota confirmada pelo canal, sem sobrescrever saldos alterados',async()=>{
 const {mirror}=require('./lib/mirror.cjs')
 const cache=new Map()
 const call=async(role,action,body)=>{
 const response=res()
 await mirror({method:'POST',query:{action},body},response,{role,login:'mod'},JSON.stringify,JSON.parse,cache)
 return response
 }
 const g=require('./public/game.js')(()=>null,()=>{},()=>0,true)
 const t=Date.now()
 g.adjust('Ana',18,null,t)
 const share=ack=>call('channel','mirror',{...g.snapshot(),editable:true,ack})
 await share()
 const edit={month:g.snapshot().month,name:'Ana',expected:18,score:18.5}
 assert.equal((await call('overlay','edit',edit)).code,403)
 assert.equal((await call('admin','edit',{...edit,numbers:true})).code,403)
 const {id}=(await call('admin','edit',edit)).body
 assert.ok(id)
 const update=(await share()).body.edit
 assert.equal(update.id,id)
 g.editParticipant(update,t,update.actor)
 assert.equal(g.snapshot().players[0].score,19)
 assert.equal((await share({id})).body.edit,null)
 assert.equal((await call('admin','edit',edit)).code,409)
 const mod={...edit,expected:19,numbers:true,luck:3,bad:9,wasLuck:null,wasBad:null}
 assert.ok((await call('moderator','edit',mod)).body.id)
 const patch=(await share({id})).body.edit
 g.editParticipant(patch,t,patch.actor)
 assert.equal(g.snapshot().picks['@ana'].bad,9)
 assert.throws(()=>g.editParticipant({...edit,id:'other'},t,'admin'))
})
test('Login de moderação exige o canal femo0 e revalida o cargo na edição',async t=>{
 let allowed=false
 t.mock.method(global,'fetch',async url=>{
 if(url.endsWith('/token'))return Response.json({access_token:'mock'})
 if(url.endsWith('/validate'))return Response.json({client_id:'test',login:'mod',user_id:'24',scopes:['user:read:moderated_channels'],expires_in:3600})
 if(url.includes('moderation/channels?'))return Response.json({data:[{broadcaster_id:allowed?'1428338356':'77'}]})
 throw Error('unexpected')
 })
 const r=res()
 await auth({method:'GET',query:{action:'login',role:'moderator'}},r)
 const state=new URL(r.headers.Location).searchParams.get('state')
 const req={query:{state,code:'mock'},headers:{cookie:'__Host-oauth='+state}}
 await callback(req,r)
 assert.equal(r.headers.Location,'/?erro=canal')
 allowed=true
 await callback(req,r)
 assert.equal(r.headers.Location,'/')
 const cookie=r.headers['Set-Cookie'][0].split(';')[0]
 allowed=false
 const denied=res()
 await auth({method:'POST',headers:{cookie,origin:'https://cassinofemur.vercel.app'},query:{action:'edit'}},denied)
 assert.equal(denied.code,401)
})

test('Uma inscrição, renovação, presente único e Bits acima de 50 valem D20',()=>{
 const g=require('./public/game.js')(()=>null,()=>{},(a,b)=>b?20:0,true)
 const now=Date.now()
 let i=0
 const send=(type,props={})=>{
 const meta={message_id:String(++i)}
 const e={broadcaster_user_id:'42',user_login:'teste',...props}
 for(let n=0;n<2;n++)handleTwitchEvent(meta,{subscription:{type},event:e},()=>{},(event)=>g.play(event,now),'42')
 }
 send('channel.bits.use',{bits:50})
 send('channel.subscribe',{is_gift:true})
 send('channel.subscription.gift',{is_anonymous:true,total:1})
 assert.equal(g.snapshot().queue.length,0)
 send('channel.bits.use',{bits:51})
 send('channel.subscribe',{is_gift:false})
 send('channel.subscription.message')
 send('channel.subscription.gift',{total:1})
 assert.deepEqual(g.snapshot().queue.map(e=>e.sides),[20,20,20,20])
 const reader=listener(g.play,undefined,undefined,g.identify)
 reader('@id=cheer;bits=51;user-id=123;badges=moderator/1 :teste!u@host PRIVMSG #femo0 :Cheer51',now)
 assert.equal(g.snapshot().queue.length,5)
 g.state(now+50000)
 reader('@id=chat;user-id=123;badges=vip/1,subscriber/12 :teste!u@host PRIVMSG #femo0 :oi',now+51000)
 assert.deepEqual(g.snapshot().players[0].badges,['vip/1','subscriber/12'])
})

test('Cada sub presenteado sorteia um D20 e a repetição não duplica o pacote',()=>{
 let value=0,raw
 const game=require('./public/game.js')(()=>null,s=>raw=s,(a,b)=>b?++value:0,true)
 const now=Date.now()
 const gift=()=>handleTwitchEvent({message_id:'gift-pack'},{subscription:{type:'channel.subscription.gift'},event:{user_login:'gifts',total:4,broadcaster_user_id:'42'}},()=>{},e=>game.play(e,now),'42')
 gift();gift()
 const queue=JSON.parse(raw).queue
 assert.deepEqual(queue.map(e=>[e.name,e.sides,e.value]),[1,2,3,4].map(n=>['gifts',20,n]))
 assert.equal(game.state(now+40000).players[0].score,10)
})
test('Vínculo por moderador preserva escolhas e a migração não desfaz a correção',async()=>{
 const create=require('./public/game.js'),{mirror}=require('./lib/mirror.cjs')
 const cache=new Map()
 const g=create(()=>null,()=>{},()=>0,true),t=Date.now()
 const data=g.snapshot()
 data.players=[{name:'Guay',score:77,icon:0}]
 data.opening=structuredClone(data.players)
 data.picks={'@guay':{luck:1,bad:2}}
 create.mergePlayers(data)
 assert.equal(data.players[0].name,'guay_16')
 const call=async(role,action,body)=>{
 const response=res()
 await mirror({method:'POST',query:{action},body},response,{role,login:'mod'},JSON.stringify,JSON.parse,cache)
 return response
 }
 const share=()=>call('channel','mirror',{...data,editable:true})
 await share()
 const patch={month:data.month,name:'guay_16',expected:77,score:77,login:'novologin',twitchId:'42'}
 assert.equal((await call('admin','edit',patch)).code,403)
 assert.ok((await call('moderator','edit',patch)).body.id)
 const edit=(await share()).body.edit
 g.editParticipant(edit,t,edit.actor)
 create.mergePlayers(data)
 assert.equal(data.players[0].name,'novologin')
 assert.equal(data.players[0].score,77)
 assert.equal(data.picks['@novologin'].bad,2)
 assert.equal(data.log.at(-1).actor,'mod')
})

test('Administrador muda o nome exibido sem alterar login, badges ou pontos',async()=>{
 const create=require('./public/game.js'),{mirror}=require('./lib/mirror.cjs')
 const cache=new Map(),now=Date.now()
 let raw
 const game=create(()=>null,json=>raw=json,()=>0,true)
 game.adjust('viewer',44,null,now)
 game.identify('viewer',['vip/1'])
 const call=async(role,action,body)=>{
 const response=res()
 await mirror({method:'POST',query:{action},body},response,{role},JSON.stringify,JSON.parse,cache)
 return response
 }
 const share=()=>call('channel','mirror',{...game.snapshot(),editable:true})
 await share()
 const patch={month:game.snapshot().month,name:'viewer',expected:44,score:44,alias:'João da Live',wasAlias:''}
 assert.equal((await call('admin','edit',{...patch,alias:'<img>'})).code,409)
 assert.ok((await call('admin','edit',patch)).body.id)
 const edit=(await share()).body.edit
 game.editParticipant(edit,now,edit.actor)
 const restored=create(()=>raw,()=>{},()=>0,true)
 const p=restored.snapshot().players[0]
 assert.deepEqual([p.name,p.alias,p.score,p.badges],['viewer','João da Live',44,['vip/1']])
 assert.throws(()=>restored.editParticipant(patch,now,'mod'))
 restored.editParticipant({...patch,wasAlias:p.alias,alias:''},now,'mod')
 assert.equal(p.alias,undefined)
})

test('Simulação isolada, sem pontuação, com prioridade para jogadas reais',()=>{
 const vm=require('node:vm'),fs=require('node:fs')
 const classes=new Set()
 const context={obs:'alerta',location:{search:'?obs=alerta'},URLSearchParams,document:{body:{classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)}}},setTimeout:()=>0,clearTimeout:()=>{}}
 vm.runInNewContext(fs.readFileSync('public/broadcast.js','utf8'),context)
 const state={players:[{name:'Ana',score:12}],history:[],test:{start:1001,target:'alerta',age:200,sides:6}}
 const test=context.withSourceTest(state)
 assert.equal(test.event.sides,6)
 assert.equal(test.event.value,null)
 assert.equal(classes.has('testing'),true)
 state.test.age=4100
 assert.ok(context.withSourceTest(state).event.value>0)
 assert.deepEqual(state.players,[{name:'Ana',score:12}])
 assert.deepEqual(state.history,[])
 state.event={name:'Ana',sides:20}
 assert.equal(context.withSourceTest(state),state)
 assert.equal(classes.has('testing'),false)
 state.event=null
 assert.equal(context.withSourceTest(state),state)
 state.test={start:2002,target:'ranking',age:100}
 assert.equal(context.withSourceTest(state),state)
})
test('Sinal de teste chega à fonte de leitura sem criar jogadas',async()=>{
 const {mirror}=require('./lib/mirror.cjs'),cache=new Map()
 const body={month:'2026-12',players:[],history:[],test:{start:123,age:250,target:'resumo',duration:7}}
 const call=async(method,role)=>{
 const response=res()
 await mirror({method,body},response,{role},JSON.stringify,JSON.parse,cache)
 return response.body
 }
 await call('POST','channel')
 const {data}=await call('GET','overlay')
 assert.equal(data.test.target,'resumo')
 assert.equal(data.test.id,123)
 assert.equal(data.event,null)
 body.test=null
 await call('POST','channel')
 assert.equal((await call('GET','overlay')).data.test,null)
})

test('LivePix • valor por contribuição, taxa coberta e recuperação sem duplicação',async t=>{
 const {recent,donation}=require('./livepix.cjs')
 const now=Date.now()
 const base={id:'pix-example',username:'Thenees',amount:400,currency:'BRL',createdAt:new Date(now).toISOString()}
 const game=require('./public/game.js')(()=>null,()=>{},(a,b)=>b?b-1:0,true)
 game.adjust('Thenees',38,null,now)
 for(const cents of [399,401,500,700,1199,1250,1999])assert.equal(donation({...base,amount:cents},now),undefined)
 for(const cents of [400,600,800,1000,1200,2000,2001,2500,100000]){
 const event=donation({...base,id:'d'+cents,amount:cents},now)
 const g=require('./public/game.js')(()=>null,()=>{},(a,b)=>b?b-1:0,true)
 g.play(event,now)
 assert.equal(g.snapshot().queue[0].sides,Math.min(20,cents/100))
 }
 assert.equal(donation({...base,amount:432,coverFees:true,fee:32},now).amount,4)
 assert.equal(donation({...base,flagged:true},now),undefined)
 t.mock.method(global,'fetch',async url=>Response.json(url.endsWith('/token')?{access_token:'mock',expires_in:300}:{data:[base]}))
 const [event]=await recent(now-86400000,{LIVEPIX_ID:'test',LIVEPIX_SECRET:'test'},{})
 game.play({...event,matchLogin:true},now)
 game.play(event,now)
 assert.equal(game.snapshot().queue.length,1)
 assert.equal(game.state(now+4000).players[0].score,42)
 assert.equal(game.snapshot().players.length,1)
})

test('Pix une saldo antigo, preserva dados da Twitch e não repete recibos',()=>{
 const create=require('./public/game.js'),now=Date.now()
 const db=create(()=>null,()=>{},()=>0,true).snapshot()
 db.players=[{name:'Pix · THENEES',score:45},{name:'Thenees',score:38,alias:'Denis',login:'thenees',badges:['vip']}]
 db.history=[{name:'Pix · THENEES',value:4}]
 db.receipts=['old']
 let raw=JSON.stringify(db)
 const load=()=>create(()=>raw,x=>raw=x,(a,b)=>b?b-1:0,true)
 const g=load()
 assert.equal(g.snapshot().history[0].name,'Thenees')
 for(const [name,receipt] of [['Thenees','old'],[' thenEEs ','new'],['Denis','alias']])g.play({name,mode:'LivePix',amount:4,receipt},now)
 assert.equal(g.snapshot().queue.length,2)
 g.state(now+20000)
 assert.deepEqual(load().snapshot().players,[{name:'Thenees',score:91,alias:'Denis',login:'thenees',badges:['vip']}])
})
test('Pix não escolhe entre apelidos iguais e prioriza o login',()=>{
 const g=require('./public/game.js')(()=>null,()=>{},()=>1,true)
 g.snapshot().players=[{name:'A',alias:'Sol',score:1},{name:'B',alias:'Sol',score:2}]
 const event={name:'Sol',mode:'LivePix',amount:4,receipt:'one'}
 g.play(event,Date.now())
 assert.equal(g.snapshot().queue[0].name,'Pix · Sol')
 g.snapshot().players.push({name:'sol',score:3})
 g.play({...event,receipt:'two'},Date.now())
 assert.equal(g.snapshot().queue[1].name,'sol')
})

test('Top 3 administrativo por oito segundos sem alteração de saldo',async()=>{
 const {mirror}=require('./lib/mirror.cjs'),cache=new Map()
 const run=async(role,method,action='mirror',body={})=>{
 const r=res()
 await mirror({method,query:{action},body},r,{role},JSON.stringify,JSON.parse,cache)
 return r
 }
 await run('channel','POST','mirror',{month:'2026-12',connected:true,players:[{name:'ana',score:54}],history:[]})
 assert.equal((await run('moderator','POST','top3')).code,403)
 const sent=await run('admin','POST','top3')
 const data=(await run('overlay','GET','overlay')).body.data
 assert.equal(data.test.target,'resumo')
 assert.equal(data.test.duration,8)
 assert.equal(data.players[0].score,54)
 assert.equal((await run('admin','GET')).body.top3Received,sent.body.start)
 assert.equal((await run('admin','POST','top3')).code,409)
})

test('Controle ao vivo exige fonte, respeita rodada e compartilha placar real',async()=>{
 const {mirror}=require('./lib/mirror.cjs'),cache=new Map()
 const run=async(role,method,action,body={},source)=>{
 const r=res()
 await mirror({method,query:{action,source},body},r,{role},JSON.stringify,JSON.parse,cache)
 return r
 }
 const board={month:'2026-12',connected:true,players:[{name:'ana',score:54}],history:[]}
 const cue={target:'geral',duration:30}
 const source=()=>run('overlay','GET','overlay',{},'resumo')
 await run('channel','POST','mirror',board)
 assert.equal((await run('admin','POST','direct',cue)).code,409)
 await source()
 assert.equal((await run('admin','POST','direct',cue)).code,409)
 await run('overlay','GET','overlay',{},'geral')
 assert.equal((await run('overlay','POST','direct',cue)).code,403)
 assert.equal((await run('moderator','POST','direct',{...cue,target:'alerta'})).code,409)
 const sent=await run('moderator','POST','direct',cue)
 assert.equal((await source()).body.data.cue,undefined)
 assert.equal((await run('overlay','GET','overlay',{},'geral')).body.data.cue.target,'geral')
 await mirror({method:'GET',query:{action:'overlay',source:'geral',ack:sent.body.cue.start}},res(),{role:'overlay'},JSON.stringify,JSON.parse,cache)
 assert.equal((await run('admin','GET','mirror')).body.desk.received,sent.body.cue.start)
 await run('channel','POST','mirror',{...board,players:[{name:'ana',score:59}]})
 assert.equal((await source()).body.data.players[0].score,59)
 await run('channel','POST','mirror',{...board,pending:1})
 assert.equal((await run('admin','POST','direct',cue)).code,409)
 await run('admin','POST','direct',{...cue,target:'stop'})
 assert.equal((await source()).body.data.cue.target,'stop')
})
test('Fontes individuais recebem e confirmam somente o comando destinado a elas',async()=>{
 const {mirror}=require('./lib/mirror.cjs'),cache=new Map()
 const run=async(role,method,action,body={},source,ack)=>{
 const r=res()
 await mirror({method,query:{action,source,ack,version:'2'},body},r,{role},JSON.stringify,JSON.parse,cache)
 return r.body
 }
 const source=(id,ack)=>run('overlay','GET','overlay',{},id,ack)
 await run('channel','POST','mirror',{month:'2026-12',connected:true,players:[{name:'ana',score:54}],history:[{name:'ana',sides:20,value:4,total:54,source:'!cass'}]})
 await source()
 assert.equal((await run('admin','GET','mirror')).desk.ready,false)
 await source('alerta')
 const changed=await run('admin','POST','direct',{target:'alerta',duration:15,expectedRoll:123})
 assert.match(changed.error,/Outra rodada/)
 for(const target of ['geral','ranking','alerta','resumo']){
 await source(target)
 const {cue}=await run('moderator','POST','direct',{target,duration:15})
 assert.equal(cue.route,target)
 assert.equal((await source('legacy')).data.cue,undefined)
 const frame=(await source(target)).data
 assert.equal(frame.cue.target,target)
 if(target==='alerta')assert.equal(frame.cue.roll.value,4)
 await source(target,cue.start)
 const status=await run('admin','GET','mirror')
 assert.equal(status.desk.received,cue.start)
 assert.equal(status.data.players[0].score,54)
 }
})

test('Fonte recupera dois resultados em ordem e não repete após reiniciar',()=>{
 const storage=new Map(),now=Date.now()
 const create=()=>require('./public/game.js').alertQueue({getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},'test')
 const events=[{start:now-310000,value:2},{start:now-60000,value:7},{start:now-20000,value:4}]
 let queue=create()
 queue.receive(events,now)
 queue.receive(events,now)
 assert.equal(queue.pending,2)
 const observed=new Set()
 for(let t=0;t<=18000;t+=100){
 const e=queue.frame(t)
 if(e?.value){observed.add(e.value);queue.paint(e.rollId)}
 }
 assert.deepEqual([...observed],[7,4])
 assert.equal(queue.pending,0)
 queue=create()
 queue.receive(events,now)
 assert.equal(queue.pending,0)
})
test('Fonte interrompida não confirma até exibir o resultado',()=>{
 const now=Date.now(),q=require('./public/game.js').alertQueue(null,'test')
 q.receive([{start:now,value:null}],now)
 q.frame(0)
 assert.ok(q.frame(20000).age<=250)
 q.receive([{start:now,value:4}],now+20000)
 for(let t=20100;t<24000;t+=100)q.frame(t)
 assert.equal(q.last,0)
 for(let t=24000;t<26000;t+=100){const e=q.frame(t);q.paint(e.rollId)}
 assert.equal(q.last,now)
})
test('Fonte recebe somente resultados recentes, sem log privado, com confirmação no painel',async()=>{
 const {mirror}=require('./lib/mirror.cjs'),cache=new Map(),now=Date.now()
 const run=async(role,method,query,body={})=>{
 const r=res()
 await mirror({method,query,body},r,{role},JSON.stringify,JSON.parse,cache)
 return r.body
 }
 const start=now-60000
 await run('channel','POST',{action:'mirror'},{month:'2026-12',sentAt:now,players:[],history:[{start,value:7,sides:20,name:'teste',private:'x'},{start:now-310000,value:4}]})
 const {data}=await run('overlay','GET',{action:'overlay',source:'alerta',shown:String(start)})
 assert.equal(data.recent.length,1)
 assert.equal(data.recent[0].private,undefined)
 assert.equal(data.log,undefined)
 assert.equal((await run('admin','GET',{action:'mirror'})).desk.shown,start)
})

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
 if(url.endsWith('/validate'))result={client_id:'test',user_id:'42',login,scopes:['user:read:chat','channel:read:subscriptions'],expires_in:3600}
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
 assert.equal(subscriptions.length,2)
 assert.equal(subscriptions[0].condition.user_id,'42')
 await auth({...sub,headers:{cookie,origin:'https://example.org'}},response)
 assert.equal(response.code,403)
 await auth({...sub,headers:{...sub.headers,cookie:cookie+'zzz'}},response)
 assert.equal(response.code,401)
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
test('Meio ponto sobrevive à importação, espelhamento e próxima rodada',()=>{
 const {snapshot}=require('./lib/mirror.cjs')
 let db
 const game=require('./public/game.js')(()=>db,data=>db=data,(a,b)=>b?5:0,true)
 const t=Date.now()
 game.adjust('Teste',32.5,null,t)
 game.play({mode:'Trinca',name:'teste',sub:true},t)
 const state=game.state(t+4000)
 assert.equal(snapshot(state).players[0].score,37.5)
 assert.equal(snapshot(state).event.total,37.5)
 assert.equal(JSON.parse(db).players.length,1)
})

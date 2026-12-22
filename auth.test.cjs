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

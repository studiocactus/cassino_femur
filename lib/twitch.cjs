const crypto=require('node:crypto')
const origin='https://cassinofemur.vercel.app'
const redirect_uri=origin+'/api/callback'
const client_id=process.env.TWITCH_CLIENT_ID,client_secret=process.env.TWITCH_CLIENT_SECRET
const scope='user:read:chat channel:read:subscriptions bits:read'
const cookie=(name,value,ttl)=>'__Host-'+name+'='+value+'; Path=/; Max-Age='+ttl+'; HttpOnly; Secure; SameSite=Lax'
const get=(req,name)=>(req.headers.cookie||'').split(/;\s*/).find(x=>x.startsWith('__Host-'+name+'='))?.split('=')[1]
function key(){return crypto.hkdfSync('sha256',client_secret,client_id,'femur-session-v1',32)}
function seal(data){
 const iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key(),iv)
 return Buffer.concat([iv,cipher.update(JSON.stringify(data)),cipher.final(),cipher.getAuthTag()]).toString('base64url')
}
function unpack(v){
 try{
 const b=Buffer.from(v,'base64url'),cipher=crypto.createDecipheriv('aes-256-gcm',key(),b.subarray(0,12))
 cipher.setAuthTag(b.subarray(-16))
 const data=JSON.parse(Buffer.concat([cipher.update(b.subarray(12,-16)),cipher.final()]))
 if(data.until>Date.now())return data
 }catch{}
}
function init(res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 return !!(client_id&&client_secret)
}
function redirect(res,url){
 res.writeHead(303,{Location:url});res.end()
}
async function request(url,options={}){
 const r=await fetch(url,{...options,signal:AbortSignal.timeout(6500)})
 if(!r.ok)throw Object.assign(new Error('Twitch'),{status:r.status})
 return r.status===204?{}:r.json()
}
const helix=(path,token,method='GET',body)=>request('https://api.twitch.tv/helix/'+path,{method,headers:{Authorization:'Bearer '+token,'Client-Id':client_id,'Content-Type':'application/json'},body:body&&JSON.stringify(body)})
const token=params=>request('https://id.twitch.tv/oauth2/token',{method:'POST',body:new URLSearchParams({client_id,client_secret,...params})})
const modScope='user:read:moderated_channels'
async function verifyModerator(s){
 let cursor=''
 do{
 const query=new URLSearchParams({user_id:s.id,first:100})
 if(cursor)query.set('after',cursor)
 const result=await helix('moderation/channels?'+query,s.access_token)
 if(result.data.some(c=>c.broadcaster_id==='1428338356'))return
 cursor=result.pagination?.cursor
 }while(cursor)
 throw Object.assign(new Error('Sem permissão de moderação'),{status:403})
}
async function validate(s){
 const v=await request('https://id.twitch.tv/oauth2/validate',{headers:{Authorization:'OAuth '+s.access_token}})
 if(s.role==='moderator'){
 if(v.client_id!==client_id||!v.user_id||s.id&&s.id!==v.user_id||!v.scopes?.includes(modScope))throw Object.assign(new Error('Restrito'),{status:403})
 s.id=v.user_id;s.login=v.login;s.expires=Date.now()+v.expires_in*1000
 return verifyModerator(s)
 }
 if(v.client_id!==client_id||v.login!==(s.role==='admin'?'thenees':'femo0')||!v.user_id||s.id&&v.user_id!==s.id||s.role!=='admin'&&!scope.split(' ').every(x=>v.scopes.includes(x)))throw Object.assign(new Error('Restrito'),{status:403})
 s.id=v.user_id;s.expires=Date.now()+v.expires_in*1000
}
function save(res,s){
 res.setHeader('Set-Cookie',[cookie('session',seal(s),Math.floor((s.until-Date.now())/1000)),cookie('oauth','',0)])
}
async function callback(req,res){
 const {code,state}=req.query
 if(!init(res)||!state||state!==get(req,'oauth')||typeof code!=='string')return redirect(res,'/?erro=autorizacao')
 try{
 const auth=await token({grant_type:'authorization_code',code,redirect_uri})
 const s={role:state.startsWith('admin.')?'admin':state.startsWith('moderator.')?'moderator':'channel',access_token:auth.access_token,refresh_token:auth.refresh_token,until:Date.now()+7*86400000}
 await validate(s)
 save(res,s)
 return redirect(res,'/')
 }catch(e){return redirect(res,e.status===403?'/?erro=canal':'/?erro=autorizacao')}
}
async function auth(req,res){
 if(!init(res))return res.status(503).json({error:'config'})
 const action=req.query.action
 if(action==='login'&&req.method==='GET'){
 const admin=req.query.role==='admin',mod=req.query.role==='moderator'
 const state=(admin?'admin.':mod?'moderator.':'channel.')+crypto.randomBytes(32).toString('hex')
 res.setHeader('Set-Cookie',cookie('oauth',state,600))
 return redirect(res,'https://id.twitch.tv/oauth2/authorize?'+new URLSearchParams({client_id,redirect_uri,response_type:'code',scope:admin?'openid':mod?modScope:scope,state,force_verify:'true'}))
 }
 if(req.method!=='GET'&&(req.method!=='POST'||req.headers.origin!==origin))return res.status(403).json({})
 const s=unpack(get(req,'session'))
 if(action==='logout'&&req.method==='POST'){
 res.setHeader('Set-Cookie',cookie('session','',0))
 return res.json({ok:true})
 }
 if(action==='overlay'&&req.method==='GET'){
 const access=unpack(req.headers['x-overlay'])
 if(access?.purpose!=='broadcast')return res.status(401).json({})
 return require('./mirror.cjs').mirror(req,res,{role:'overlay'},seal,unpack)
 }
 if(!s||s.purpose)return res.status(401).json({})
 s.role??='channel'
 try{
 if(s.expires<Date.now()+120000){
 const refreshed=await token({grant_type:'refresh_token',refresh_token:s.refresh_token})
 s.access_token=refreshed.access_token;s.refresh_token=refreshed.refresh_token||s.refresh_token
 await validate(s);save(res,s)
 }
 if(s.role==='moderator'&&(action==='edit'||action==='direct')){
 await verifyModerator(s)
 if(req.body?.login){
 const login=req.body.login
 if(typeof login!=='string'||!/^[a-z0-9_]{1,25}$/.test(login))return res.status(400).json({error:'Login inválido.'})
 const profile=(await helix('users?login='+login,s.access_token)).data[0]
 if(!profile||profile.login!==login)return res.status(400).json({error:'Login não encontrado na Twitch.'})
 req.body.twitchId=profile.id
 }
 }
 if(['mirror','edit','top3','direct'].includes(action))return await require('./mirror.cjs').mirror(req,res,s,seal,unpack)
 if(action==='pix'){
 if(s.role!=='channel'||req.method!=='GET')return res.status(403).json({})
 const since=req.query.recover==='1'?Date.now()-86400000:Number(req.query.since)
 if(!Number.isSafeInteger(since)||since<Date.now()-86400000)return res.status(400).json({})
 const events=await require('../livepix.cjs').recent(since)
 return res.json({events,now:Date.now()})
 }
 if(action==='events'&&req.method==='POST'){
 if(s.role!=='channel')return res.status(403).json({})
 const id=req.body?.session
 if(typeof id!=='string'||!/^[-\w=]{8,200}$/.test(id))return res.status(400).json({})
 const subscribe=type=>helix('eventsub/subscriptions',s.access_token,'POST',{type,version:'1',condition:{broadcaster_user_id:s.id,...(type==='channel.chat.message'?{user_id:s.id}:{})},transport:{method:'websocket',session_id:id}})
 await Promise.all(['channel.chat.message','channel.subscription.gift','channel.subscribe','channel.subscription.message','channel.bits.use'].map(subscribe))
 return res.json({ok:true})
 }
 await validate(s)
 const [users,streams]=await Promise.all([helix('users?id='+s.id,s.access_token),helix('streams?user_login=femo0',s.access_token)])
 const u=users.data[0]
 let opening
 if(process.env.FEMUR_OPENING){
 const data=JSON.parse(Buffer.from(process.env.FEMUR_OPENING,'base64').toString('utf8'))
 require('../public/game.js').mergePlayers(data)
 const month=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'}).slice(0,7)
 if(s.role!=='channel'){
 opening={month:data.month,players:data.players,closingDate:data.closingDate}
 }else if(data.month===month)opening=data
 }
 const overlay=s.role==='channel'?seal({purpose:'broadcast',until:Date.now()+365*86400000}):undefined
 const until=Date.parse('2027-01-01T00:00:00-03:00')
 const recovery=s.role==='channel'&&Date.now()<until?{
 name:'joaodebarco',month:'2026-12',at:Date.parse('2026-12-23T13:36:00-03:00'),until,
 receipt:'recovery:joaodebarco:20261223-1336',anchor:'ferrzoka',anchorValue:9,anchorTime:Date.parse('2026-12-23T13:20:05-03:00')
 }:undefined
 return res.json({overlay,opening,recovery,role:s.role,id:s.id,name:u.display_name,login:u.login,photo:u.profile_image_url,online:!!streams.data.length})
 }catch(e){
 const denied=[401,403].includes(e.status)
 if(denied)res.setHeader('Set-Cookie',cookie('session','',0))
 return res.status(denied?401:502).json({error:'twitch'})
 }
}
module.exports={auth,callback}

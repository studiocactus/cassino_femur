module.exports=async function(req,res){
 res.setHeader('Access-Control-Allow-Origin','*')
 res.setHeader('Access-Control-Allow-Headers','Content-Type')
 res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS')
 if(req.method==='OPTIONS')return res.status(204).end()
 const batch=req.method==='POST'
 const names=batch?req.body?.logins:[String(req.query.login||'').toLowerCase()]
 if(!Array.isArray(names)||!names.length||names.length>100||!names.every(x=>typeof x==='string'&&/^[a-z0-9_]{1,25}$/.test(x)))return res.status(400).json({})
 const login=names[0]
 try{
 const {TWITCH_CLIENT_ID:client_id,TWITCH_CLIENT_SECRET:client_secret}=process.env
 const auth=await fetch('https://id.twitch.tv/oauth2/token',{method:'POST',body:new URLSearchParams({client_id,client_secret,grant_type:'client_credentials'}),signal:AbortSignal.timeout(5000)})
 if(!auth.ok)throw Error()
 const token=await auth.json()
 const query=await fetch('https://api.twitch.tv/helix/users?login='+names.join('&login='),{headers:{'Client-Id':client_id,Authorization:'Bearer '+token.access_token},signal:AbortSignal.timeout(5000)})
 if(!query.ok)throw Error()
 const users=(await query.json()).data
 if(batch)return res.json(users.map(u=>({login:u.login,photo:u.profile_image_url})))
 const user=users[0]
 res.setHeader('Cache-Control','public, max-age=600, s-maxage=3600')
 if(user?.login!==login)return res.status(404).json({})
 res.json({login,id:user.id})
 }catch{res.status(503).json({})}
}

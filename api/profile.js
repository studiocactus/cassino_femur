module.exports=async function(req,res){
 res.setHeader('Access-Control-Allow-Origin','*')
 const login=String(req.query.login||'').toLowerCase()
 if(!/^\w{1,25}$/.test(login))return res.status(400).json({})
 try{
 const {TWITCH_CLIENT_ID:client_id,TWITCH_CLIENT_SECRET:client_secret}=process.env
 const auth=await fetch('https://id.twitch.tv/oauth2/token',{method:'POST',body:new URLSearchParams({client_id,client_secret,grant_type:'client_credentials'}),signal:AbortSignal.timeout(5000)})
 if(!auth.ok)throw Error()
 const token=await auth.json()
 const query=await fetch('https://api.twitch.tv/helix/users?login='+login,{headers:{'Client-Id':client_id,Authorization:'Bearer '+token.access_token},signal:AbortSignal.timeout(5000)})
 if(!query.ok)throw Error()
 const user=(await query.json()).data[0]
 res.setHeader('Cache-Control','public, max-age=600, s-maxage=3600')
 if(user?.login!==login)return res.status(404).json({})
 res.json({login,id:user.id})
 }catch{res.status(503).json({})}
}

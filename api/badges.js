module.exports=async function(req,res){
 res.setHeader('Access-Control-Allow-Origin','*')
 const {TWITCH_CLIENT_ID:client_id,TWITCH_CLIENT_SECRET:client_secret}=process.env
 try{
 const json=async(url,init)=>{
 const r=await fetch(url,{...init,signal:AbortSignal.timeout(6000)})
 if(!r.ok)throw Error()
 return r.json()
 }
 const auth=await json('https://id.twitch.tv/oauth2/token',{method:'POST',body:new URLSearchParams({client_id,client_secret,grant_type:'client_credentials'})})
 const headers={'Client-Id':client_id,Authorization:'Bearer '+auth.access_token}
 const lists=await Promise.all(['/global','?broadcaster_id=1428338356'].map(s=>json('https://api.twitch.tv/helix/chat/badges'+s,{headers})))
 const icons={}
 for(const list of lists)for(const set of list.data)for(const version of set.versions){
 icons[set.set_id+'/'+version.id]=[version.image_url_4x||version.image_url_2x,version.title]
 }
 res.setHeader('Cache-Control','public, max-age=1800, s-maxage=3600')
 res.json(icons)
 }catch{res.status(503).json({})}
}

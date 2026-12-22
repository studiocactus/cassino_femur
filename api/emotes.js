const channel='1428338356'
async function json(url,init={}){
 const r=await fetch(url,{...init,signal:AbortSignal.timeout(5000)})
 if(!r.ok)throw Error(String(r.status))
 return r.json()
}
async function twitch(){
 const {TWITCH_CLIENT_ID:client_id,TWITCH_CLIENT_SECRET:client_secret}=process.env
 const auth=await json('https://id.twitch.tv/oauth2/token',{method:'POST',body:new URLSearchParams({client_id,client_secret,grant_type:'client_credentials'})})
 const headers={'Client-Id':client_id,Authorization:'Bearer '+auth.access_token}
 const list=async suffix=>(await json('https://api.twitch.tv/helix/chat/emotes'+suffix,{headers})).data.map(e=>[e.name,'twitch',e.id])
 return (await Promise.all([list('/global'),list('?broadcaster_id='+channel)])).flat()
}
async function seven(path){
 const d=await json('https://7tv.io/v3/'+path)
 return (d.emote_set||d).emotes.map(e=>[e.name,'7tv',e.id])
}
async function bttv(path){
 const d=await json('https://api.betterttv.net/3/cached/'+path)
 return (Array.isArray(d)?d:[...d.sharedEmotes,...d.channelEmotes]).map(e=>[e.code,'bttv',e.id])
}
async function ffz(path){
 const d=await json('https://api.frankerfacez.com/v1/'+path)
 return (d.default_sets||[d.room.set]).flatMap(id=>d.sets[id].emoticons.map(e=>[e.name,'ffz',String(e.id),!!e.animated]))
}
module.exports=async function(req,res){
 res.setHeader('Access-Control-Allow-Origin','*')
 if(req.method!=='GET')return res.status(405).end()
 const tasks=[seven('emote-sets/global'),bttv('emotes/global'),ffz('set/global'),seven('users/twitch/'+channel),bttv('users/twitch/'+channel),ffz('room/id/'+channel),twitch()]
 const results=await Promise.allSettled(tasks)
 const emotes=results.flatMap(r=>r.status==='fulfilled'?r.value:[]).filter(([name,,id])=>typeof name==='string'&&typeof id==='string'&&/^[\w-]+$/.test(id))
 res.setHeader('Cache-Control','public, max-age=300, s-maxage=1800, stale-while-revalidate=86400')
 return res.json({emotes})
}

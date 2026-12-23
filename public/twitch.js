function listener(win,command=()=>{},report=()=>{}){
 const pending=new Map(),seen=new Map()
 return function line(raw,now=Date.now()){
 const gift=raw.match(/^@(\S+) :tmi\.twitch\.tv USERNOTICE #femo0(?: |$)/)
 if(gift){
 const tags=Object.fromEntries(gift[1].split(';').map(x=>x.split('=')))
 if(tags['msg-id']!=='submysterygift'||!tags.id||!/^\w{1,25}$/.test(tags.login||'')||tags.login.toLowerCase()==='ananonymousgifter'||tags['user-id']==='274598607')return
 if(tags['source-room-id']&&tags['source-room-id']!==tags['room-id'])return
 const amount=Number(tags['msg-param-mass-gift-count'])
 if([4,6,8,10,12,20].includes(amount))win({name:tags.login.toLowerCase(),mode:'Subs',amount,receipt:'twitch:'+tags.id},now)
 return
 }
 const m=raw.match(/^@(\S+) :([\w]+)!\S+ PRIVMSG #femo0 :(.*)$/i)
 if(!m)return
 const tags=Object.fromEntries(m[1].split(';').map(x=>x.split('=')))
 if(!tags.id||seen.has(tags.id)||tags['source-room-id']&&tags['source-room-id']!==tags['room-id'])return
 const sender=m[2].toLowerCase(),body=m[3].trim()
 if(sender!=='streamelements'&&!/^!(cass$|transferir\s|pontos\s|numeros\s|sorte\s|azar\s|alvo\s)/i.test(body))return
 for(const map of [seen,pending])for(const [k,v] of map)if(now-v.time>300000)map.delete(k)
 seen.set(tags.id,{time:now})
 if(sender!=='streamelements'){
 if(/^!(transferir|pontos|numeros)\s/i.test(body)){
 const owner=sender==='femo0'&&tags['user-id']&&tags['user-id']===tags['room-id']&&/(^|,)broadcaster\/1(,|$)/.test(tags.badges||'')
 const moderator=!!tags['user-id']&&!!tags['room-id']&&/(^|,)moderator\/1(,|$)/.test(tags.badges||'')
 if(!owner&&!moderator)return
 const message=command(sender,body,now,{owner,moderator,id:tags.id})
 if(message)report(sender,message)
 return
 }
 const sub=tags.subscriber==='1'||/(^|,)(subscriber|founder)\//.test(tags.badges||'')
 if(/^!(sorte|azar)\s/i.test(body)){
 const result=command(sender,body,now,{sub})
 if(result)report(sender,result)
 return
 }
 if(!['0','1'].includes(tags.subscriber)&&!tags.badges)return
 if(body.toLowerCase()!=='!cass'){command(sender,body,now);return}
 report(sender,"!cass · "+(sub?"Sub":"Sem sub"))
 pending.set(sender,{time:now,sub})
 return
 }
 const clean=body.normalize('NFC').replace(/[\u200B-\u200F\uFEFF]/g,'').replace(/\s+/g,' ')
 const hit=clean.match(/^@?(\w+) puxou a alavanca e saiu\s*>?\s*\|\s*(\S+)\s*\|\s*(\S+)\s*\|\s*(\S+)\s*\|\s*<?\s*(.*)$/iu)
 if((!hit||typeof window==='undefined')&&/alavanca|jackpot/i.test(body))report('StreamElements',body.slice(0,320))
 if(!hit)return
 const name=hit[1].toLowerCase(),entry=pending.get(name)
 if(!entry){report(name,'Resultado sem comando recente');return}
 pending.delete(name)
 report(name,[hit[2],hit[3],hit[4]].join(" · "))
 const result=hit[5].match(/PARABÉNS\s+@(\w+)\s*!\s*Você conseguiu os 3\s+(\S+)\s+e ganhou o jackpot!/iu)
 if(result&&result[1].toLowerCase()===name&&[hit[3],hit[4],result[2]].every(x=>x===hit[2]))
 win({name,sub:entry.sub,mode:'Trinca',receipt:'cass:'+tags.id},now)
 }
}
function connect(win,command,report=()=>{},ready,record){
 const status={connected:false}
 const receive=listener(win,command,report)
 let retry=2000
 function open(){
 const ws=new WebSocket('wss://irc-ws.chat.twitch.tv:443')
 let last=Date.now()
 const timer=setInterval(()=>{if(Date.now()-last>90000)ws.close()
 else if(ws.readyState===1)ws.send('PING :femur')},30000)
 ws.onopen=()=>{
 ws.send('CAP REQ :twitch.tv/tags twitch.tv/commands')
 ws.send('PASS SCHMOOPIIE')
 ws.send('NICK justinfan'+Math.floor(100000+Math.random()*899999))
 }
 ws.onmessage=({data})=>{
 last=Date.now()
 for(const line of data.split('\r\n')){
 if(line.startsWith('PING '))ws.send('PONG '+line.slice(5))
 else if(/^:tmi.twitch.tv 001 /.test(line))ws.send('JOIN #femo0')
 else if(/ :tmi\.twitch\.tv ROOMSTATE #femo0$/.test(line)){if(!status.connected){ready?.(receive);status.connected=true;retry=2000;report("Twitch","Conectado")}}
 else if(line.startsWith(':tmi.twitch.tv RECONNECT'))ws.close()
 else if(line){record?.(line);receive(line)}
 }
 }
 ws.onerror=()=>ws.close()
 ws.onclose=()=>{clearInterval(timer);status.connected=false;report("Twitch","Desconectado");setTimeout(open,retry);retry=Math.min(60000,retry*2)}
 }
 open()
 return status
}
if(typeof module!=='undefined')module.exports={connect,listener}


function startEvents(win,command,report){
 const state={connected:false}
 const accept=listener(win,command,report)
 let failures=0,active
 function start(url='wss://eventsub.wss.twitch.tv/ws',previous){
 const ws=new WebSocket(url)
 let timer,obsolete=false
 function watch(seconds=20){
 clearTimeout(timer);timer=setTimeout(()=>ws.close(),seconds*1000)
 }
 watch()
 ws.onmessage=async({data})=>{
 const {metadata:m,payload:p}=JSON.parse(data)
 watch(25)
 if(m.message_type==='session_welcome'){
 if(previous){previous.retire();state.connected=true}
 else{
 try{
 const r=await fetch('/api/auth?action=events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({session:p.session.id})})
 if(r.status===401)return location.replace('/?erro=sessao')
 if(!r.ok)throw Error()
 if(ws.readyState!==1)return
 state.connected=true
 }catch{report('Twitch','Tentando reconectar os eventos…');ws.close();return}
 }
 active=ws;failures=0;report('Twitch','Chat e presentes conectados')
 }else if(m.message_type==='session_reconnect'){
 const next=new URL(p.session.reconnect_url)
 if(next.protocol==='wss:'&&next.hostname==='eventsub.wss.twitch.tv')start(next.href,{retire(){obsolete=true;ws.close()}})
 else ws.close()
 }else if(m.message_type==='revocation'){
 location.replace('/?erro=sessao')
 }else if(m.message_type==='notification'){
 handleTwitchEvent(m,p,accept,win,account.id)
 }
 }
 ws.onclose=()=>{
 clearTimeout(timer)
 if(obsolete)return
 if(previous&&active!==ws)previous.retire()
 state.connected=false
 setTimeout(()=>start(),Math.min(30000,1500*2**failures++))
 }
 }
 start()
 return state
}
function handleTwitchEvent(meta,payload,accept,win,id){
 const e=payload.event
 if(!e||e.broadcaster_user_id!==id)return
 if(payload.subscription.type==='channel.subscription.gift'){
 if(!e.is_anonymous&&e.user_login&&[4,6,8,10,12,20].includes(e.total))
 win({name:e.user_login,mode:'Subs',amount:e.total,receipt:'gift:'+meta.message_id},Date.now())
 }else if(payload.subscription.type==='channel.chat.message'){
 if(e.source_broadcaster_user_id&&e.source_broadcaster_user_id!==id)return
 const badges=e.badges.map(b=>b.set_id+'/'+b.id).join(',')
 const sub=e.badges.some(b=>['subscriber','founder'].includes(b.set_id))
 accept('@id='+e.message_id+';subscriber='+Number(sub)+';room-id='+id+';user-id='+e.chatter_user_id+';badges='+badges+' :'+e.chatter_user_login+'!chat@twitch PRIVMSG #femo0 :'+e.message.text)
 }
}
if(typeof module!=='undefined')module.exports.handleTwitchEvent=handleTwitchEvent

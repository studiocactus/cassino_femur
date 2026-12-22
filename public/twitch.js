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
 if(sender!=='streamelements'&&!/^!(cass$|transferir\s|sorte\s|alvo\s)/i.test(body))return
 for(const map of [seen,pending])for(const [k,v] of map)if(now-v.time>300000)map.delete(k)
 seen.set(tags.id,{time:now})
 if(sender!=='streamelements'){
 if(/^!transferir\s/i.test(body)){
 const owner=sender==='femo0'&&tags['user-id']&&tags['user-id']===tags['room-id']&&/(^|,)broadcaster\/1(,|$)/.test(tags.badges||'')
 if(!owner)return
 const message=command(sender,body,now,{owner:true,id:tags.id})
 if(message)report(sender,message)
 return
 }
 if(!['0','1'].includes(tags.subscriber)&&!tags.badges)return
 const sub=tags.subscriber==='1'||/(^|,)(subscriber|founder)\//.test(tags.badges||'')
 if(body.toLowerCase()!=='!cass'){if(sub)command(sender,body,now);return}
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



let badgeImages={}
const params=new URLSearchParams(location.search)
const full=obs==='geral',strip=obs==='resumo'
let started=0,cycleKey,shown=-1
if(full||strip){
 document.body.classList.add(obs)
 document.body.insertAdjacentHTML('beforeend','<div id="broadcast" hidden><div id="brand"><img src="art/0.png"><div><small id="period"></small><h1>Ranking do !cass</h1></div><strong id="page"></strong></div><div id="leaders"></div><div id="others"></div></div>')
}
if(obs!=='alerta'){
 async function loadBadges(){
 try{
 const response=await fetch('https://cassinofemur.vercel.app/api/badges')
 if(!response.ok)throw Error()
 badgeImages=await response.json()
 previous=''
 }catch{setTimeout(loadBadges,30000)}
 }
 loadBadges()
}
const portraits=new Map(),pendingPhotos=new Set()
let photoTimer
async function fetchPhotos(){
 const logins=Array.from(pendingPhotos).slice(0,100)
 if(!logins.length)return
 for(const name of logins){pendingPhotos.delete(name);portraits.set(name,null)}
 try{
 const response=await fetch('https://cassinofemur.vercel.app/api/profile',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({logins})})
 if(!response.ok)throw Error()
 for(const {login,photo} of await response.json()){
 if(/^https:\/\/static-cdn\.jtvnw\.net\//.test(photo))portraits.set(login,photo)
 }
 previous=''
 }catch{setTimeout(()=>{for(const n of logins)portraits.delete(n);previous=''},60000)}
 if(pendingPhotos.size)photoTimer=setTimeout(fetchPhotos,100)
}
function decoratePlayer(holder,p){
 const login=p.name.toLowerCase()
 const ids=login==='femo0'?['broadcaster/1',...(p.badges||[])]:p.badges||[]
 const entries=[...new Set(ids)].map(id=>badgeImages[id]).filter(Array.isArray)
 const photo=portraits.get(login)
 const example=!live||params.has('previa')
 if(!entries.length&&!example&&/^\w{1,25}$/.test(login)&&!portraits.has(login)){
 pendingPhotos.add(login)
 clearTimeout(photoTimer);photoTimer=setTimeout(fetchPhotos,40)
 }
 const initials=()=>{
 holder.classList.add('initials')
 holder.textContent=Array.from(playerLabel(p))[0]?.toUpperCase()||'·'
 holder.title='Sem badge informada pela Twitch'
 }
 if(!entries.length&&!photo){initials();return}
 const count=holder.closest('#list')||strip?1:3
 for(const [src,title] of entries.length?entries.slice(0,count):[[photo,'Perfil de '+p.name+' na Twitch']]){
 const img=new Image()
 img.alt=title;img.title=title
 img.className=entries.length?'twitchBadge':'twitchPhoto'
 img.onerror=()=>{img.remove();if(!holder.children.length)initials()}
 img.src=src;holder.append(img)
 }
}
function broadcast(s){
 if(!full&&!strip)return
 const cycle=Math.max(60,Number(s.interval||params.get('intervalo'))||300)*1000
 const duration=Math.min(cycle-1000,Math.max(4000,Number(s.duration||params.get('duracao')||8)*1000))
 if(cycleKey!==cycle+':'+duration){
 started=Date.now();cycleKey=cycle+':'+duration;shown=-1
 }
 const elapsed=Date.now()-started
 if(full)$('broadcast').hidden=false
 if(strip){
 if(!s.players.length){$('broadcast').hidden=true;shown=-1;return}
 const index=Math.floor(elapsed/cycle)
 if(index!==shown){
 shown=index
 const bar=$('broadcast')
 bar.hidden=false
 bar.getAnimations().forEach(a=>a.cancel())
 bar.animate([{opacity:0,transform:'translateY(160%)'},{opacity:1,transform:'none',offset:.08},{opacity:1,transform:'none',offset:.92},{opacity:0,transform:'translateY(160%)'}],{duration,fill:'both'})
 }
 }
 const count=Math.max(1,Math.ceil((s.players.length-3)/12))
 const page=Math.floor(elapsed/10000)%count
 const key=JSON.stringify([s.month,s.players,page])
 if(previous===key)return
 previous=key
 $('period').textContent='Femo0   /   '+s.month.split('-').reverse().join(' · ')
 $('page').textContent=full?page+1+' / '+count:''
 function card(p,i){
 const div=document.createElement('div')
 div.className='slot'
 div.innerHTML='<small>'+(i+1)+'º</small><span class="official"></span><b></b><strong>'+fmtPoints(p.score)+' <em>pts</em></strong>'
 decoratePlayer(div.querySelector('.official'),p)
 div.querySelector('b').textContent=playerLabel(p)
 return div
 }
 $('leaders').replaceChildren(...s.players.slice(0,3).map(card))
 if(!s.players.length)$('leaders').textContent='Aguardando o primeiro jackpot'
 const from=3+page*12
 if(full)$('others').replaceChildren(...s.players.slice(from,from+12).map((p,i)=>card(p,from+i)))
}
if(full||strip)document.querySelector('#brand img').src=asset('art/0.png')

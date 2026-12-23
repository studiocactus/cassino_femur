let badgeImages={}
const params=new URLSearchParams(location.search)
let full=obs==='geral',strip=obs==='resumo'
let programId=0,programTimer
let sourceAck=0,remoteTimer,manualRanking=params.get('controle')==='1'
if(manualRanking&&['geral','ranking'].includes(obs))document.body.classList.add('remoteHidden')
function remoteFrame(s){
 const cue=s.cue,remaining=cue?.until-s.cueNow
 const valid=remaining>0&&s.cueNow-s.at<=45000
 if(obs==='alerta'){
 if(!s.event&&valid&&cue.target==='alerta'&&cue.roll){
 const age=Math.max(0,s.cueNow-cue.start)
 return {...s,test:null,event:{...cue.roll,age,start:cue.start,rollId:cue.start,
 source:'REPRISE · '+cue.roll.source,value:age<3500?null:cue.roll.value}}
 }
 return s
 }
 if(obs==='geral'||obs==='ranking'){
 if(valid&&(cue.target===obs||cue.target==='stop'))manualRanking=true
 if(manualRanking){
 const visible=valid&&cue.target===obs&&!s.event
 const testing=s.test?.target===obs&&s.test.age>=0&&s.test.age<15000
 document.body.classList.toggle('remoteHidden',!visible&&!testing)
 clearTimeout(remoteTimer)
 if(visible)remoteTimer=setTimeout(()=>document.body.classList.add('remoteHidden'),remaining)
 if(visible)return {...s,test:null,simulation:'real-'+cue.start,simAge:s.cueNow-cue.start}
 }
 }
 return s
}
function clearProgram(){
 clearTimeout(programTimer)
 programId=0
 document.body.classList.remove('geral','ranking','sideProgram')
 document.body.classList.add('resumo')
 full=false;strip=true
 const bar=$('broadcast')
 bar.getAnimations().forEach(a=>a.cancel())
 bar.hidden=true
 resumeStrip=true
 previous=''
}
function routeProgram(s){
 const cue=s.cue
 const remaining=cue?.until-s.cueNow
 if(!cue||remaining<=0||!Number.isFinite(remaining)||!['resumo','stop'].includes(cue.target)){
 if(programId)clearProgram()
 if(manualRanking&&!(s.test?.target==='resumo'&&s.test.age>=0&&s.test.age<clampDuration(s.test.duration)*1000)){
 if(lastTest)endSourceTest()
 $('broadcast').hidden=true
 return true
 }
 return false
 }
 if(s.event||cue.target==='stop'||s.cueNow-s.at>45000){
 clearProgram()
 return true
 }
 if(programId!==cue.start){
 if(lastTest)endSourceTest()
 clearProgram()
 programId=cue.start
 programTimer=setTimeout(clearProgram,remaining)
 }
 if(full||strip){
 broadcast({...s,simulation:'program-'+programId,simAge:s.cueNow-cue.start,duration:cue.duration})
 return true
 }
 return false
}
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
 if(/^https:\/\/static-cdn\.jtvnw\.net\//.test(photo)&&!/user-default-pictures|default[-_]profile|404_user/i.test(photo))portraits.set(login.toLowerCase(),photo)
 }
 previous=''
 }catch{setTimeout(()=>{for(const n of logins)portraits.delete(n);previous=''},60000)}
 if(pendingPhotos.size)photoTimer=setTimeout(fetchPhotos,100)
}
function decoratePlayer(holder,p){
 const login=(p.login||p.name).toLowerCase()
 const ids=login==='femo0'?['broadcaster/1',...(p.badges||[])]:p.badges||[]
 const entries=[...new Set(ids)].map(id=>badgeImages[id]).filter(Array.isArray)
 const photo=portraits.get(login)
 const example=!live||params.has('previa')||document.body.classList.contains('testing')
 if(!example&&/^\w{1,25}$/.test(login)&&!portraits.has(login)){
 pendingPhotos.add(login)
 clearTimeout(photoTimer);photoTimer=setTimeout(fetchPhotos,40)
 }
 const initials=()=>{
 holder.classList.add('initials')
 holder.textContent=Array.from(playerLabel(p))[0]?.toUpperCase()||'·'
 holder.title='Sem foto ou badge disponível na Twitch'
 }
 const candidates=photo?[[photo,'Perfil de '+p.name+' na Twitch'],...entries]:entries
 function show(index){
 if(index>=candidates.length){initials();return}
 const [src,title]=candidates[index]
 const img=new Image()
 img.alt=title;img.title=title
 img.className=photo&&index===0?'twitchPhoto':'twitchBadge'
 img.onerror=()=>{
 if(photo&&index===0&&portraits.get(login)===photo){
 portraits.set(login,null)
 setTimeout(()=>{portraits.delete(login);previous=''},60000)
 }
 img.remove();show(index+1)
 }
 img.src=src;holder.append(img)
 }
 show(0)
}
function broadcast(s){
 if(!full&&!strip)return
 const cycle=Math.max(60,Number(s.interval||params.get('intervalo'))||300)*1000
 const duration=Math.min(cycle-1000,Math.max(4000,Number(s.duration||params.get('duracao')||8)*1000))
 if(!s.simulation&&cycleKey!==cycle+':'+duration){
 started=Date.now();cycleKey=cycle+':'+duration;shown=-1
 }
 const elapsed=Date.now()-started
 if(full)$('broadcast').hidden=false
 if(strip){
 if(!s.simulation&&resumeStrip){resumeStrip=false;shown=Math.floor(elapsed/cycle);$('broadcast').hidden=true}
 if(!s.players.length){$('broadcast').hidden=true;shown=-1;return}
 const index=s.simulation||Math.floor(elapsed/cycle)
 if(index!==shown){
 shown=index
 const bar=$('broadcast')
 bar.hidden=false
 bar.getAnimations().forEach(a=>a.cancel())
 bar.animate([{opacity:0,transform:'translateY(160%)'},{opacity:1,transform:'none',offset:.08},{opacity:1,transform:'none',offset:.92},{opacity:0,transform:'translateY(160%)'}],{duration,fill:'both'})
 }
 }
 const count=Math.max(1,Math.ceil((s.players.length-3)/12))
 const page=Math.floor((s.simulation?s.simAge:elapsed)/10000)%count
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

function clampDuration(value){return Math.min(45,Math.max(4,Number(value)||8))}
function exampleState(start,age,sides,duration){
 if(![4,6,8,10,12,20].includes(sides))sides=20
 const players=['femo0','mod_exemplo','vip_exemplo','dados_da_sorte','joaodebarco','RRioki','ferrzoka','player_08','player_09','player_10','player_11','player_12','player_13','player_14','player_15','player_16','player_17'].map((name,i)=>({name,score:228-i*12,icon:i%5,badges:[['broadcaster/1'],['moderator/1'],['vip/1']][i]||[]}))
 const value=1+Math.floor(start/13)%sides
 const event=age<8500?{name:'player_08',sides,start,age,value:age>=3500?value:null,total:players[7].score+value,source:sides===20?'!cass • Sub':sides===10?'!cass • Sem sub':'LivePix • R$ '+sides}:null
 return {simulation:'test-'+start,simAge:age,icons:[0,1,2,3,4].map(i=>'art/'+i+'.png'),players,month:new Date().toISOString().slice(0,7),history:[],interval:60,duration,event}
}
let lastTest=0,blockedTest=0,testTimer,resumeStrip=false,liveFrame
function withSourceTest(state){
 const t=state.test
 const id=t?.id||t?.start
 const length=obs==='alerta'?8500:obs==='resumo'?clampDuration(t?.duration)*1000:15000
 if(obs==='alerta'&&state.event&&id)blockedTest=id
 if(t?.target===obs&&id!==blockedTest&&t.age>=0&&t.age<length){
 liveFrame=state
 if(id!==lastTest){
 lastTest=id
 clearTimeout(testTimer)
 document.body.classList.add('testing')
 testTimer=setTimeout(()=>{endSourceTest();render({...liveFrame,test:null})},length-t.age)
 }
 return exampleState(id,t.age,t.sides,clampDuration(t.duration))
 }
 if(lastTest)endSourceTest()
 return state
}
function endSourceTest(){
 clearTimeout(testTimer)
 blockedTest=lastTest;lastTest=0
 document.body.classList.remove('testing')
 if(strip){
 const bar=$('broadcast')
 bar.getAnimations().forEach(a=>a.cancel());bar.hidden=true
 resumeStrip=true
 }
}

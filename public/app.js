const $=id=>document.getElementById(id),obs=new URLSearchParams(location.search).get('obs')
if(['alerta','ranking'].includes(obs))document.body.classList.add(obs)
const local=location.hostname==='127.0.0.1'&&location.port==='4174'
const live=!new URLSearchParams(location.search).has('demo')
if(live){
 $('cass').closest('article').hidden=true
 $('tag').textContent='TWITCH   /   FEMO0   •   !CASS'
}else{
 document.querySelectorAll('a').forEach(a=>a.href+='&demo')
}
if(!obs&&!live){
 const link=document.createElement('a')
 link.href=location.pathname
 link.textContent='Voltar ao chat'
 document.querySelector('header').append(link)
}
const demo=()=>createGame(()=>localStorage.femur,(data,m='')=>localStorage['femur'+m]=data,(a,b)=>b?1+Math.floor(Math.random()*(b-1)):Math.floor(Math.random()*a))
async function api(data){
 if(!local&&live)return browserState()
 if(!local){
 const run=()=>{const g=demo(),now=Date.now(),state=g.state(now);return data?g.play(data,now):state}
 return navigator.locks?navigator.locks.request('femur',run):run()
 }
 const res=await fetch(data?'/play':live?'/live':'/state',data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
 if(!res.ok)throw Error()
 return res.json()
}
async function play(mode,amount){
 try{
 const out=await api({name:$('name').value.trim(),sub:$('sub').checked,mode,amount})
 $('feedback').textContent=out.msg
 for(const i of out.icons||[]){const img=new Image();img.src=asset('art/'+i+'.png');$('feedback').append(img)}
 }catch{$('feedback').textContent='Confira o nome e a conexão.'}
}
$('logo').src=asset('art/0.png')
$('sub').onchange=()=> $('sub').nextSibling.textContent=$('sub').checked?' Sub · D20':' Sem sub · D10'
$('cass').onclick=()=>play('!cass')
$('win').onclick=()=>play('Trinca')
for(const n of [4,6,8,10,12,20]){
 const btn=document.createElement('button')
 btn.textContent='R$ '+n;btn.onclick=()=>play('LivePix',n);$('pix').append(btn)
}
let previous='',active,offset
const delivery=obs==='alerta'&&live&&!new URLSearchParams(location.search).has('previa')?
 alertQueue({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)},'femo0.alerts.v1'):null
function render(s){
 if(delivery&&!s.simulation){
 const list=s.recent||[...(s.history||[])].reverse()
 const names=new Map(s.players.map(p=>[p.name.toLowerCase(),playerLabel(p)]))
 const items=s.cue?.target==='alerta'&&s.event?.source?.startsWith('REPRISE')?list:[...list,s.event]
 delivery.receive(items.filter(Boolean).map(e=>({...e,name:names.get(e.name.toLowerCase())||e.name})),s.clock||Date.now())
 if(delivery.pending)s={...s,test:null,event:null}
 else if(s.event&&!s.event.source?.startsWith('REPRISE'))s={...s,event:null}
 }
 if(obs==='resumo'&&!params.has('previa')&&routeProgram(s))return
 if(obs&&!params.has('previa')&&!programId)s=withSourceTest(s)
 s.icons=s.icons.map(asset)
 if(full||strip)return broadcast(s)
 $('status').textContent=live?(s.connected?'●  Chat conectado · femo0':'○  Reconectando ao chat…'):local?'●  Simulação local':'●  Demo neste navegador'
 $('queue').textContent=s.pending?s.pending+' na fila':''
 if(live&&s.pix){
 $('status').textContent+='   /   LivePix '+s.pix
 if($('pixState')){
 $('pixState').textContent=s.pix
 $('pixState').style.color=s.pix==='conectada'?'#69ebc6':'#ffcb77'
 $('pixSetup').hidden=s.pix!=='desativada'
 }
 }
 if(!local&&live&&!obs&&!staff())renderAdmin(s)
 if(local&&live&&!obs){
 latest=s
 renderAdmin(s)
 }
 if(local&&live&&!obs&&s.activity){
 let log=$('activity')
 if(!log){
 log=document.createElement('article');log.id='activity'
 $('history').parentElement.after(log)
 log.hidden=$('history').parentElement.hidden
 }
 if(log.dataset.time!==String(s.activity[0]?.time)){
 log.dataset.time=String(s.activity[0]?.time)
 const title=document.createElement('h2')
 title.textContent='Monitor do cassino'
 log.replaceChildren(title,...s.activity.slice(0,6).map(x=>{
 const el=document.createElement('p')
 el.textContent=new Date(x.time).toLocaleTimeString('pt-BR')+' · '+x.name+' · '+x.text
 return el
 }))
 }
 }
 const names=new Map(s.players.map(p=>[p.name.toLowerCase(),playerLabel(p)]))
 const display=e=>names.get(e.name.toLowerCase())||e.name
 active=s.event&&{...s.event,name:display(s.event)}
 if(active)offset=performance.now()-active.age
 const key=JSON.stringify([s.month,s.players,s.history])
 if(live&&!obs&&(!hosted||!staff()&&!owner))rankingSync(Date.now(),'Local')
 if(live&&!obs)$('queue').textContent=!s.event?'Aguardando trinca':s.pending+' na fila'
 if(previous===key)return
 previous=key
 const [year,m]=s.month.split('-')
 $('month').textContent='!CASS   /   '+new Date(+year,+m-1).toLocaleString('pt-BR',{month:'long',year:'numeric'})
 const avatar=()=>'<span class="identity"></span>'
 $('podium').innerHTML=[1,0,2].map(i=>{
 const p=s.players[i]
 return p?'<div class="place p'+i+'">'+avatar(p)+'<small>'+(i+1)+'º</small><b>'+playerLabel(p)+'</b><strong>'+fmtPoints(p.score)+'</strong></div>':''
 }).join('')
 $('list').innerHTML=s.players.slice(3,obs?10:undefined).map((p,i)=>'<div class="rank">'+(i+4)+'º '+avatar(p)+'<b>'+playerLabel(p)+'</b><strong>'+fmtPoints(p.score)+'</strong></div>').join('')
 for(const tile of $('podium').children)decoratePlayer(tile.querySelector('.identity'),s.players[Number(tile.classList[1].slice(1))])
 Array.from($('list').children).forEach((row,i)=>decoratePlayer(row.querySelector('.identity'),s.players[i+3]))
 $('history').replaceChildren(...s.history.map(e=>{
 const row=document.createElement('div'),name=document.createElement('b'),info=document.createElement('span'),points=document.createElement('strong')
 row.className='rank'
 name.textContent=display(e)
 info.textContent=e.source+' · D'+e.sides+(e.effect?' · '+e.effect:'')+(Number.isFinite(e.total)?' · saldo '+fmtPoints(e.total):'')
 points.textContent='+'+e.value
 row.append(name,info,points)
 return row
 }))
 if(!s.history.length)$('history').textContent='Nenhuma rodada ainda.'
 if(!s.players.length)$('list').textContent='Aguardando o primeiro jackpot'
}
async function poll(){
 try{render(await api())}catch{$('status').textContent='Desconectado';rankingSync(null,'Sem atualização',true)}
 setTimeout(poll,250)
}

let last='',lastRoll=''
function frame(){
 requestAnimationFrame(frame)
 if(['geral','resumo','ranking'].includes(obs))return
 if(delivery&&document.visibilityState==='hidden')return
 const queued=delivery?.frame(performance.now())
 const e=queued||active
 const t=queued?queued.age:performance.now()-offset
 $('alert').hidden=!e||!e.sides||!Number.isFinite(t)||t<0||t>=8500
 if($('alert').hidden)return
 const rollId=e.rollId??e.start
 const key=rollId+e.name+e.value
 if(last!==key){
 last=key
 $('who').textContent=e.name
 $('label').textContent=e.source+'  /  D'+e.sides
 $('detail').textContent=e.value?(e.effect||((e.value===e.sides?'Máximo!':e.value/e.sides<=.25?'O dado veio com sono!':'Parabéns!')+' · '+fmtPoints(e.total)+' pts')):e.source.startsWith('!')?'Trinca! Lá vem o dado…':'Valeu pelo apoio! Rolando…'
 $('points').textContent=e.value?'+'+e.value:''
 if(lastRoll!==rollId)$('alert').animate([{opacity:0,transform:'translateX(-8%)'}, {opacity:1,transform:'none'}],300)
 lastRoll=rollId
 }
 drawDie($('die'),e.sides,e.value||1,e.value?0:1.15+12*Math.pow(Math.max(0,1-t/3500),1.65)+Math.max(0,t-3500)/500)
 if(queued?.value&&document.visibilityState==='visible'&&$('alert').getClientRects().length)delivery.paint(rollId)
}
frame()





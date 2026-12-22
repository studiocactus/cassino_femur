const asset=path=>window.images?.[path]||path
const storageKey='femur.live.v1'
let owner=false,channel,adminKey,latest,archiveKeys=[]
function storeData(data,month){
 localStorage.setItem(month?storageKey+'.'+month:storageKey,data)
}
function randomNumber(a,b){
 const n=b?b-a:a,buf=new Uint32Array(1)
 do{crypto.getRandomValues(buf)}while(buf[0]>=4294967296-4294967296%n)
 return (b?a:0)+buf[0]%n
}
const openGame=()=>createGame(()=>localStorage.getItem(storageKey),storeData,randomNumber,true)
function mutation(fn){
 try{
 if(!owner)throw Error('Use o painel principal para editar.')
 const game=openGame(),now=Date.now()
 game.state(now)
 return fn(game,now)
 }catch(e){$('notice').textContent=e.message}
}
function browserState(){
 const game=openGame()
 const s=game.state(Date.now())
 latest=game.snapshot()
 return {...s,connected:!!channel?.connected}
}
function download(data){
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
 const a=document.createElement('a')
 a.href=url;a.download='Cassino-Femur-'+data.month+'.json';a.click()
 setTimeout(()=>URL.revokeObjectURL(url),5000)
}
function validate(data,month){
 const validName=n=>typeof n==='string'&&/^[\p{L}\d_ .·-]{1,32}$/u.test(n)&&n.trim()
 const validScore=n=>typeof n==="number"&&Number.isSafeInteger(n*2)&&n>=0&&n<1e12
 if(data.month!==month)throw Error('Escolha o JSON do mês atual.')
 if(!Array.isArray(data.players)||!data.players.every(p=>validName(p.name)&&validScore(p.score)&&Number.isInteger(p.icon)&&p.icon>=0&&p.icon<=4)||
 new Set(data.players.map(p=>p.name.toLowerCase())).size!==data.players.length||
 !Array.isArray(data.history)||!data.history.every(e=>validName(e.name)&&Number.isInteger(e.sides)&&Number.isInteger(e.value)&&validScore(e.value)&&typeof e.source==='string'&&!/[<>]/.test(e.source))||
 !Array.isArray(data.queue)||data.queue.length||
 !Array.isArray(data.log||[])||!(data.log||[]).every(x=>x&&validName(x.name)&&Number.isSafeInteger(x.time))||
 !Array.isArray(data.receipts||[])||!Array.isArray(data.prizes||[])||!(data.prizes||[]).every(p=>p&&typeof p.key==='string')||
 data.picks&&typeof data.picks!=='object')throw Error('Arquivo inválido ou com rodadas pendentes.')
 data.players.sort((a,b)=>b.score-a.score)
 if(data.opening&&!Array.isArray(data.opening))throw Error('Saldo inicial inválido.')
 return mergePlayers({...data,cool:{}})
}
const activityFeed=[]
function setupAdmin(readOnly=false){
 if(local||!live||obs)return
 const box=$('admin')
 box.hidden=false
 box.innerHTML=`
 <div class="heading"><h2>Balanço mensal</h2><small id="saved"></small></div>
 <div id="stats"></div>
 <div class="row"><input id="search" placeholder="Buscar participante" aria-label="Buscar participante"><button id="newPlayer">Adicionar</button></div>
 <div id="people"></div>
 <div class="row"><button id="export">Baixar JSON</button><button id="import">Restaurar JSON</button><input hidden type="file" accept=".json" id="upload"><select aria-label="Arquivos anteriores" id="past" hidden></select></div>
 <p id="notice" role="status"></p>
 <details><summary>Movimentações do mês</summary><div id="moves"></div></details>
 <p>Deixe esta aba aberta durante a live. Os dados ficam neste navegador. Baixe o JSON antes de limpar os dados ou mudar de computador.</p>`
 $('search').oninput=people
 $('newPlayer').onclick=()=>{
 const name=prompt('Nome do participante')?.trim()
 if(name)adjust(name,null)
 }
 $('export').onclick=()=>{
 if(latest.queue.length)return $('notice').textContent='Aguarde o fim da fila para exportar.'
 download(latest)
 }
 $('past').onchange=()=>{
 if($('past').value)download(JSON.parse(localStorage.getItem($('past').value)))
 $('past').value=''
 }
 $('import').onclick=()=>$('upload').click()
 $('upload').onchange=async e=>{
 const f=e.target.files[0];e.target.value=''
 if(!f)return
 try{
 const data=validate(JSON.parse(await f.text()),latest.month)
 if(!confirm('Substituir o mês atual por '+data.players.length+' participantes? Uma cópia anterior ficará em Arquivos.'))return
 mutation(g=>{
 if(g.snapshot().queue.length)throw Error('Aguarde o fim da fila.')
 storeData(JSON.stringify(g.snapshot()),'anterior')
 storeData(JSON.stringify(data))
 adminKey=null
 $('notice').textContent='Placar restaurado.'
 })
 }catch(err){$('notice').textContent='Não foi possível restaurar. '+err.message}
 }
 const activity=document.createElement('article')
 activity.innerHTML='<h2>Chat ao vivo</h2><p>Somente femo0 · <code>!transferir @origem @destino 7</code><br>Use <b>ultimo</b> no lugar do valor para repassar o último dado do !cass.</p><div id="events">Aguardando !cass no chat de femo0…</div>'
 box.before(activity)
 if(readOnly){
 for(const el of box.querySelectorAll('#newPlayer,.row:has(#export),details+p'))el.remove()
 return
 }
 function report(name,text){
 activityFeed.unshift({name,text,time:Date.now()});activityFeed.length=Math.min(6,activityFeed.length)
 const list=$('events')
 if(!list.childElementCount)list.textContent=''
 const row=document.createElement('div')
 row.className='rank'
 row.textContent=new Date().toLocaleTimeString('pt-BR')+'  ·  '+name+'  ·  '+text
 list.prepend(row)
 if(list.childElementCount>6)list.lastChild.remove()
 }
 const lead=()=>{
 if(hosted)startSharing()
 const base=window.initialRanking
 const existing=openGame().snapshot()
 if(base&&base.month===existing.month&&!existing.players.length&&!existing.queue.length&&!existing.history.length&&!existing.log?.length){
 storeData(JSON.stringify(validate(base,existing.month)))
 }
 owner=true
 channel=(hosted?startEvents:connect)((event,now)=>mutation(g=>g.play(event,now)),(...args)=>mutation(g=>g.command(...args)),report)
 return new Promise(()=>{})
 }
 if(navigator.locks)navigator.locks.request(storageKey,lead)
 else lead()
}
function adjust(name,current){
 const result=prompt('Novo total de pontos de '+name,current??0)
 if(result===null)return
 if(!/^\d{1,10}([.,][05])?$/.test(result))return $('notice').textContent='Use pontos inteiros ou meios pontos, como 32,5.'
 mutation((g,now)=>{
 g.adjust(name,Number(result.replace(",",".")),current,now)
 $('notice').textContent='Placar salvo para '+name+'.'
 })
}
function people(){
 if(!latest)return
 const query=$('search').value.trim().toLowerCase()
 $('people').replaceChildren(...latest.players.filter(p=>p.name.toLowerCase().includes(query)).map(p=>{
 const row=document.createElement('div')
 row.className='rank'
 row.innerHTML='<b></b><strong></strong><button>Editar</button>'
 row.firstChild.textContent=p.name
 row.children[1].textContent=fmtPoints(p.score)+' pts'
 if(account?.role==='admin')row.lastChild.remove();else row.lastChild.onclick=()=>adjust(p.name,p.score)
 return row
 }))
 if(!$('people').childElementCount)$('people').textContent=query?'Nenhum resultado.':'Aguardando o primeiro participante.'
}
function renderAdmin(s){
 if(!owner&&account?.role!=='admin')$('status').textContent='Modo leitura · painel aberto em outra aba'
 const key=JSON.stringify([s.month,s.players,latest.log?.length,latest.log?.at(-1),owner])
 if(adminKey===key)return
 adminKey=key
 $('saved').textContent=owner?'Local · '+s.month:'Somente leitura'
 const log=latest.log||[],rolls=log.filter(e=>e.type==='Dado')
 $('stats').replaceChildren(...[[s.players.length,'Participantes'],[s.players.reduce((n,p)=>n+p.score,0),'Pontos atuais'],[rolls.length,'Rodadas'],[log.filter(e=>e.type==='Ajuste').length,'Ajustes']].map(([n,label])=>{
 const item=document.createElement('div')
 item.innerHTML='<strong>'+fmtPoints(n)+'</strong>'+label
 return item
 }))
 $('moves').replaceChildren(...log.slice().reverse().map(x=>{
 const line=document.createElement('p')
 if(x.type==='Transferência'){
 line.textContent=new Date(x.time).toLocaleString('pt-BR')+' · '+x.name+' → '+x.target+' · '+x.amount+' pts · saldos '+fmtPoints(x.score)+' e '+fmtPoints(x.otherScore)
 return line
 }
 line.textContent=new Date(x.time).toLocaleString('pt-BR')+' · '+x.name+' · '+(x.source||x.type)+(x.value?' +'+x.value:'')+(x.target?' com '+x.target:'')+' → '+fmtPoints(x.score)+' pts'
 return line
 }))
 people()
 if(account?.role==='admin')return
 archiveKeys=Object.keys(localStorage).filter(k=>k.startsWith(storageKey+'.'))
 $('past').hidden=!archiveKeys.length
 $('past').replaceChildren(new Option('Arquivos',''),...archiveKeys.map(k=>new Option(k.slice(storageKey.length+1),k)))
}


const hosted=location.protocol==='https:'&&!new URLSearchParams(location.search).has('demo')
let account=null
function gate(title,copy){
 $('entryTitle').textContent=title
 $('entryCopy').textContent=copy
 document.body.classList.add('locked')
}
function showAccount(){
 $('profilePic').src=account.photo
 $('profileName').textContent=account.name
 $('onAir').textContent=account.online?'● AO VIVO':'OFFLINE'
 $('onAir').style.color=account.online?'#ff83ad':'#bcb6d7'
 $('profile').hidden=false
}
async function checkAccount(){
 const response=await fetch('/api/auth',{cache:'no-store'})
 if(response.status===401)return null
 if(!response.ok)throw Error()
 return response.json()
}
function launchPanel(){
 document.body.classList.remove('locked')
 if(hosted){
 showAccount()
 $('logout').onclick=async()=>{
 const r=await fetch('/api/auth?action=logout',{method:'POST'})
 if(r.ok){localStorage.setItem('femur.logout',Date.now());location.replace('/')}
 }
 }
 if(obs&&hosted)return watchPanel()
 if(account?.role==='admin')return watchPanel()
 if(!obs)setupSources()
 setupAdmin()
 poll()
}
async function enter(){
 if(!hosted)return launchPanel()
 if(obs){
 document.body.classList.add('quiet')
 if(overlayAccess){
 document.body.classList.remove('locked')
 return watchPanel()
 }
 }
 const error=new URLSearchParams(location.search).get('erro')
 try{
 account=await checkAccount()
 if(!account||error){
 gate('Acesse o painel',({canal:'Use femo0 para o canal ou Thenees no acesso do administrador.',autorizacao:'A autorização não foi concluída. Tente de novo.',sessao:'Sua sessão terminou. Entre novamente.'})[error]||'Entre como femo0 para conectar o chat ou como Thenees para acompanhar a live.')
 $('login').hidden=false; $('adminLogin').hidden=false
 return
 }
 window.addEventListener('storage',e=>{if(e.key==='femur.logout')location.replace('/')})
 setInterval(async()=>{
 try{
 const updated=await checkAccount()
 if(!updated)return location.replace('/?erro=sessao')
 if(updated.role!==account.role)return location.reload()
 account=updated;showAccount()
 }catch{$('onAir').textContent='Sem atualização'}
 },60000)
 if(account.role==='admin'||obs)return launchPanel()
 const existing=openGame().snapshot()
 const base=account.opening
 if(base&&base.month===existing.month&&!existing.players.length&&!existing.queue.length&&!existing.log?.length&&!existing.history.length){
 const checked=validate(base,existing.month)
 storeData(JSON.stringify(checked))
 }
 if(localStorage.getItem(storageKey))return launchPanel()
 gate('Prepare a temporada','Olá, '+account.name+'! Importe o JSON do mês ou comece com o placar zerado. Os dados ficam neste navegador.')
 $('first').hidden=false
 $('firstFile').onchange=async e=>{
 try{
 const f=e.target.files[0];if(!f)return
 const data=validate(JSON.parse(await f.text()),openGame().snapshot().month)
 if(localStorage.getItem(storageKey))return location.reload()
 storeData(JSON.stringify(data));launchPanel()
 }catch{$('entryCopy').textContent='Confira se o JSON é do mês atual e se não há rodadas pendentes.';e.target.value=''}
 }
 $('empty').onclick=()=>{
 if(!localStorage.getItem(storageKey))openGame().save()
 launchPanel()
 }
 }catch{gate('Conexão indisponível','Não foi possível verificar a sessão. Recarregue a página para tentar novamente.')}
}
window.addEventListener('DOMContentLoaded',enter)
function startSharing(){
 const note=document.createElement('p')
 $('admin').append(note)
 let previousKey='',last=0
 async function share(){
 try{
 if(!owner||!latest)return
 const e=latest.queue[0]
 const data={...timing(),log:latest.log||[],activity:activityFeed,month:latest.month,players:latest.players,history:latest.history,pending:Math.max(0,latest.queue.length-1),connected:!!channel?.connected,event:e&&{...e,value:e.total==null?null:e.value}}
 const key=JSON.stringify(data)
 if(key===previousKey&&Date.now()-last<30000)return
 const r=await fetch('/api/auth?action=mirror',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,event:e&&{...data.event,age:Date.now()-e.start}}),signal:AbortSignal.timeout(8000)})
 if(r.status===401)return location.replace('/?erro=sessao')
 if(!r.ok)throw Error()
 previousKey=key;last=Date.now()
 note.textContent='Placar compartilhado com Thenees · '+new Date().toLocaleTimeString('pt-BR')
 }catch{note.textContent='Compartilhamento temporariamente indisponível. O placar local continua ativo.'}
 finally{setTimeout(share,500)}
 }
 share()
}
function watchPanel(){
 const info=document.createElement('p')
 if(!obs){
 setupAdmin(true)
 $('admin').prepend(info)
 $('tag').textContent='ADMINISTRADOR   /   FEMO0'
 document.querySelector('section .heading h1').textContent='Monitor da live'
 }
 let lastSeen=null
 function display(saved,now,offline=false){
 const base=account?.opening
 const data=saved?{...saved}:{...base,history:[],pending:0,connected:false}
 if(data.players)mergePlayers(data)
 if(!saved&&(!base||obs)){
 active=null
 $('status').textContent='Aguardando o painel do Fêmur'
 info.textContent='Nenhum fechamento disponível.'
 return
 }
 const icons=[0,1,2,3,4].map(n=>'art/'+n+'.png')
 data.icons=icons
 if(saved&&saved.event)data.event={...saved.event,age:now-saved.event.start}
 if(offline||!saved||now-data.at>45000){data.event=null;data.pending=0}
 if(obs){render({...data,history:[]});return}
 latest=data
 render(data)
 renderAdmin(data)
 const events=$('events')
 if(!data.activity?.length)events.textContent='Aguardando !cass no chat de femo0…'
 else events.replaceChildren(...data.activity.map(x=>{
 const row=document.createElement('div')
 row.className='rank'
 row.textContent=new Date(x.time).toLocaleTimeString('pt-BR')+' · '+x.name+' · '+x.text
 return row
 }))
 const points=data.players.reduce((n,p)=>n+p.score,0)
 const summary=data.players.length+' participantes · '+points.toLocaleString('pt-BR')+' pontos'
 if(!saved){
 const date=base.closingDate?.split('-').reverse().join('/')||base.month
 $('status').textContent='Fechamento de '+date
 $('queue').textContent=''
 $('history').textContent='O fechamento contém os saldos finais.'
 info.textContent=summary+' · Somente leitura. O placar ao vivo aparece quando o painel do Fêmur se conecta.'
 }else{
 info.textContent='Somente leitura · '+summary+' · atualizado em '+new Date(data.at).toLocaleString('pt-BR')
 if(offline||now-data.at>45000)$('status').textContent='Último placar recebido · sem atualização'
 }
 if(offline&& !saved)info.textContent+=' Conexão ao vivo indisponível.'
 }
 if(!obs)$('status').textContent='Sincronizando placar…'
 async function refresh(){
 try{
 const r=await fetch('/api/auth?action='+(overlayAccess?'overlay':'mirror'),{headers:overlayAccess?{'X-Overlay':overlayAccess}:{},cache:'no-store',signal:AbortSignal.timeout(8000)})
 if(r.status===401&&!obs)return location.replace('/?erro=sessao')
 if(!r.ok)throw Error()
 const {data,now}=await r.json()
 if(data)lastSeen=data
 display(lastSeen,now,!data&&!!lastSeen)
 }catch{display(lastSeen,Date.now(),true)}
 finally{setTimeout(refresh,obs==='alerta'?850:obs?3000:document.hidden?15000:2000)}
 }
 refresh()
}

const overlayAccess=new URLSearchParams(location.hash.slice(1)).get('fonte')
function timing(){
 return {interval:60*(+localStorage.getItem('cass.minutes')||5),duration:+localStorage.getItem('cass.duration')||8}
}
function setupSources(){
 $('sources').hidden=false
 $('minutes').value=timing().interval/60
 $('duration').value=timing().duration
 const remote=hosted&&account?.overlay
 const note=$('linkNote')
 function update(){
 const links=$('links')
 links.replaceChildren()
 for(const [id,label] of [['geral','Classificação geral'],['resumo','Top 3 periódico'],['alerta','Dado e resultado'],['ranking','Ranking lateral']]){
 const url=new URL(location.pathname,location.href)
 url.searchParams.set('obs',id)
 if(!live)url.searchParams.set('demo','')
 if(id==='resumo'&&!remote){
 url.searchParams.set('intervalo',timing().interval)
 url.searchParams.set('duracao',timing().duration)
 }
 if(remote)url.hash='fonte='+account.overlay
 const line=document.createElement('div'),a=document.createElement('a'),button=document.createElement('button')
 a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent=label+' ↗'
 button.textContent='Copiar link'
 button.onclick=async()=>{
 try{await navigator.clipboard.writeText(url.href);note.textContent='Link copiado · '+label}
 catch{prompt('Copie o endereço da fonte',url.href)}
 }
 line.append(a,button);links.append(line)
 }
 }
 for(const id of ['minutes','duration'])$(id).onchange=()=>{
 const el=$(id)
 el.value=Math.min(+el.max,Math.max(+el.min,Math.round(+el.value)))
 localStorage.setItem('cass.'+id,el.value)
 update()
 note.textContent=remote?'Salvo. O Top 3 recebe o novo tempo automaticamente.':'Salvo. Copie novamente o link do Top 3 para o OBS.'
 }
 update()
}

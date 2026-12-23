const asset=path=>window.images?.[path]||path
const storageKey='femur.live.v1'
let pixStatus,owner=false,channel,adminKey,latest,archiveKeys=[]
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
 return {...s,pix:pixStatus,connected:!!channel?.connected}
}
function download(data){
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
 const a=document.createElement('a')
 a.href=url;a.download='Cassino-Femo0-'+data.month+'.json';a.click()
 setTimeout(()=>URL.revokeObjectURL(url),5000)
}
function validate(data,month){
 const validName=n=>typeof n==='string'&&/^[\p{L}\d_ .·-]{1,32}$/u.test(n)&&n.trim()
 const validScore=n=>typeof n==="number"&&Number.isFinite(n)&&n>=0&&n<1e12
 if(data.month!==month)throw Error('Escolha o JSON do mês atual.')
 if(!Array.isArray(data.players)||!data.players.every(p=>validName(p.name)&&(!p.alias||validAlias(p.alias))&&validScore(p.score)&&Number.isInteger(p.icon)&&p.icon>=0&&p.icon<=4)||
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
const staff=()=>['admin','moderator'].includes(account?.role)
const activityFeed=[]
function setupAdmin(readOnly=false){
 if(!live||obs)return
 const box=$('admin')
 box.hidden=false
 box.innerHTML=`
 <div class="heading"><h2>Balanço mensal</h2><small id="saved"></small></div>
 <div id="stats"></div>
 <div class="row"><input id="search" placeholder="Buscar participante" aria-label="Buscar participante"><button id="newPlayer">Adicionar</button></div>
 <p>Escolhas pelo chat · <code>!sorte 1,2</code> · <code>sorte,azar</code></p>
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
 if(local){
 for(const el of box.querySelectorAll('#newPlayer,.row:has(#export),details+p'))el.remove()
 return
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
 if(hosted){startSharing();startPix()}
 const base=window.initialRanking
 const existing=openGame().snapshot()
 if(localStorage.getItem(storageKey))storeData(JSON.stringify(existing))
 if(base&&base.month===existing.month&&!existing.players.length&&!existing.queue.length&&!existing.history.length&&!existing.log?.length){
 storeData(JSON.stringify(validate(base,existing.month)))
 }
 owner=true
 const command=(...args)=>mutation(g=>g.command(...args))
 const backlogKey='femur.pendingWins.v1'
 const backlog=JSON.parse(localStorage.getItem(backlogKey)||'[]')
 function flushWins(){
 if(!backlog.length)return
 const game=openGame(),now=Date.now()
 game.state(now)
 while(backlog.length){
 const event=backlog[0]
 if(!game.snapshot().receipts?.includes(event.receipt))game.play(event,now)
 backlog.shift()
 localStorage.setItem(backlogKey,JSON.stringify(backlog))
 }
 }
 function award(event,now){
 if(event.mode!=='Trinca')return mutation(g=>g.play(event,now))
 backlog.push(event)
 try{
 localStorage.setItem(backlogKey,JSON.stringify(backlog))
 flushWins()
 return {msg:'Na fila'}
 }catch{
 return {msg:'Falha ao salvar, tentando novamente'}
 }
 }
 let recoveryChecked=false
 setInterval(()=>{
 try{
 flushWins()
 if(!recoveryChecked&&hosted&&channel?.connected&&account.recovery){
 const game=openGame()
 if(game.snapshot().queue.length)return
 if(game.restoreConfirmedJackpot(account.recovery,Date.now()))report(account.recovery.name,'Trinca recuperada · D20 na fila')
 recoveryChecked=true
 }
 }catch{report('Cassino','Falha ao salvar. Verifique o armazenamento do navegador.')}
 },3000)
 const identify=(login,badges)=>{
 const p=latest?.players.find(p=>p.name.toLowerCase()===login)
 if(p&&(p.login!==login||JSON.stringify(p.badges)!==JSON.stringify(badges)))mutation(g=>g.identify(login,badges))
 }
 channel=hosted?startEvents(award,command,report,identify):connect(award,command,report,undefined,undefined,identify)
 return new Promise(()=>{})
 }
 if(navigator.locks)navigator.locks.request(storageKey,lead)
 else lead()
}
function adjust(name,current){
 const result=prompt('Novo total de pontos de '+name,current??0)
 if(result===null)return
 if(!/^\d{1,10}([.,]\d+)?$/.test(result))return $('notice').textContent='Use um valor positivo. Frações arredondam para cima.'
 mutation((g,now)=>{
 g.adjust(name,Math.ceil(Number(result.replace(",","."))),current,now)
 $('notice').textContent='Placar salvo para '+name+'.'
 })
}
let pendingEdit=null
function editPlayer(p,pick,rename=false){
 const remote=staff()
 const dialog=document.createElement('dialog')
 dialog.id='participantEditor'
 dialog.innerHTML='<form><h2></h2><label>Nome exibido<input name="alias" maxlength="32" placeholder="Nome na live"></label><label>Login Twitch<input name="login" maxlength="25" placeholder="@login"></label><label>Pontos<input name="score" type="number" min="0" step="any" max="1000000000"></label><label>Sorte<input name="luck" type="number" min="1" max="20"></label><label>Azar<input name="bad" type="number" min="1" max="20"></label><p role="status"></p><div class="row"><button type="button">Cancelar</button><button type="submit">Salvar</button></div></form>'
 const form=dialog.firstChild,fields=form.elements,msg=form.querySelector('p'),month=latest.month
 form.querySelector('h2').textContent=rename?'Alterar nome':p.name
 fields.alias.parentElement.hidden=!rename
 fields.alias.value=p.alias||p.name
 fields.alias.onfocus=()=>fields.alias.select()
 if(rename){
 for(const k of ['score','luck','bad'])fields[k].parentElement.hidden=true
 form.querySelector('[type=submit]').textContent='Salvar nome'
 }
 fields.login.parentElement.hidden=!rename||account?.role==='admin'||p.score==null
 const currentLogin=p.login||(/^\w{1,25}$/.test(p.name)?p.name.toLowerCase():'')
 fields.login.value=currentLogin
 const suggestions=document.createElement('datalist')
 suggestions.id='twitchLogins'
 for(const login of ['victoria_na_derrota_','ahhTendeu']){
 if(!latest.players.some(row=>row.name.toLowerCase()===login.toLowerCase()))suggestions.append(new Option(login,login))
 }
 fields.login.setAttribute('list',suggestions.id)
 fields.login.onfocus=()=>fields.login.select()
 form.append(suggestions)
 fields.score.value=p.score??''
 fields.score.required=p.score!=null
 fields.luck.value=pick.luck??''
 fields.bad.value=pick.bad??''
 fields.luck.disabled=fields.bad.disabled=account?.role==='admin'
 msg.textContent=remote?'A alteração será confirmada pelo painel do Femo0.':'Use números diferentes. Deixe em branco para limpar uma escolha. Pontos fracionados arredondam para cima.'
 if(rename)msg.textContent='Conta atual · '+p.name+'. Apague o nome exibido para voltar a usar o login.'+(fields.login.parentElement.hidden?'':' Altere o login apenas para corrigir a conta que recebe os pontos.')
 form.querySelector('button').onclick=()=>dialog.close()
 dialog.onclose=()=>dialog.remove()
 form.onsubmit=async event=>{
 event.preventDefault()
 const value=k=>fields[k].value===''?null:fields[k].valueAsNumber
 const score=value('score')==null?null:Math.ceil(value('score')),luck=value('luck'),bad=value('bad')
 const wasLuck=pick.luck??null,wasBad=pick.bad??null
 const numbers=account?.role!=='admin'&&(luck!==wasLuck||bad!==wasBad)
 if(numbers&&luck!=null&&luck===bad){msg.textContent='Sorte e azar precisam ser diferentes.';return}
 const login=fields.login.parentElement.hidden?'':fields.login.value.trim().toLowerCase().replace(/^@/,'')
 const label=fields.alias.value.trim()
 const alias=label===p.name||label===login?'':label
 const renamed=rename&&alias!==(p.alias||'')
 if(renamed&&alias&&!validAlias(alias)){msg.textContent='Use até 32 caracteres entre letras, números, espaços, ponto, hífen e sublinhado.';return}
 if(score===p.score&&!numbers&&!renamed&&(!login||login===currentLogin))return dialog.close()
 const change={name:p.name,month,expected:p.score,score,numbers,luck,bad,wasLuck,wasBad}
 if(renamed)Object.assign(change,{alias,wasAlias:p.alias||''})
 const submit=form.querySelector('[type=submit]')
 submit.disabled=true
 try{
 if(login&&login!==currentLogin){
 if(!/^\w{1,25}$/.test(login))throw Error('Confira o login da Twitch.')
 msg.textContent='Consultando a Twitch…'
 const response=await fetch('https://cassinofemur.vercel.app/api/profile?login='+encodeURIComponent(login))
 if(!response.ok)throw Error(response.status===404?'Conta não encontrada.':'Não foi possível verificar o login.')
 const profile=await response.json()
 if(profile.login!==login)throw Error('A conta não corresponde ao login.')
 const duplicate=latest.players.find(other=>other.name.toLowerCase()===login&&other.name!==p.name)
 if(!confirm('Vincular '+p.name+' a @'+login+'?'+(duplicate?' Os saldos serão somados.':''))){submit.disabled=false;msg.textContent='Vínculo cancelado.';return}
 change.login=login;change.twitchId=profile.id;change.mergeScore=duplicate?.score??null
 }
 if(remote||local){
 if(remote&&pendingEdit)throw Error('Aguarde a confirmação do último ajuste.')
 const r=await fetch(local?'/participant':'/api/auth?action=edit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(change)})
 const result=await r.json()
 if(!r.ok)throw Error(result.error||'Não foi possível salvar.')
 if(remote)pendingEdit={id:result.id,time:Date.now()}
 }else{
 if(!owner)throw Error('Edite na aba principal.')
 openGame().editParticipant(change,Date.now(),'femo0')
 }
 $('notice').textContent=remote?'Aguardando confirmação do Femo0…':'Alteração salva.'
 dialog.close()
 }catch(e){msg.textContent=e.message;submit.disabled=false}
 }
 document.body.append(dialog);dialog.showModal()
}
async function removePix(p,button){
 const remote=staff(),notice=$('notice')
 const change={removePix:true,name:p.name,expected:p.score,month:latest.month,wasAlias:p.alias||''}
 if(!confirm('Excluir “'+p.name+'” da classificação mensal? Serão removidos '+fmtPoints(p.score)+' pontos. O histórico e os recibos serão mantidos.'))return
 button.disabled=true
 try{
 if(remote||local){
 if(remote&&pendingEdit)throw Error('Aguarde a confirmação do último ajuste.')
 const r=await fetch(local?'/participant':'/api/auth?action=edit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(change)})
 const result=await r.json()
 if(!r.ok)throw Error(result.error||'Não foi possível excluir.')
 if(remote)pendingEdit={id:result.id,time:Date.now(),removed:p.name}
 }else{
 if(!owner)throw Error('Use a aba principal do canal.')
 openGame().editParticipant(change,Date.now(),'femo0')
 }
 notice.textContent=remote?'Aguardando confirmação da exclusão…':p.name+' removido da classificação.'
 }catch(e){notice.textContent=e.message;button.disabled=false}
}
function people(){
 if(!latest)return
 const query=$('search').value.trim().toLowerCase()
 const rows=[...latest.players]
 const registered=new Set(rows.map(p=>'@'+p.name.toLowerCase()))
 for(const key of Object.keys(latest.picks||{}))if(!registered.has(key)&&key.startsWith('@'))rows.push({name:key.slice(1),score:null})
 $('people').replaceChildren(...rows.filter(p=>[p.name,p.alias||''].some(n=>n.toLowerCase().includes(query))).map(p=>{
 const row=document.createElement('div')
 row.className='rank'
 row.innerHTML='<b></b><strong></strong><button>Editar</button>'
 row.firstChild.textContent=p.alias||p.name
 if(p.alias){const login=document.createElement('span');login.className='loginHint';login.textContent=p.name;row.firstChild.append(login)}
 const pick=latest.picks?.['@'+p.name.toLowerCase()]||{}
 const numbers=document.createElement('span')
 numbers.className='numbers'
 for(const [label,n] of [['Sorte',pick.luck],['Azar',pick.bad]]){
 const el=document.createElement('span');el.textContent=label+' '+(n??'—');numbers.append(el)
 }
 row.children[1].textContent=p.score==null?'Sem pontos':fmtPoints(p.score)+' pts'
 row.firstChild.after(numbers)
 row.lastChild.onclick=()=>editPlayer(p,pick)
 row.lastChild.disabled=staff()&&(p.score==null&&account.role==='admin'||!latest.editable)
 if(p.score!=null){
 const button=document.createElement('button')
 button.className='rename'
 button.textContent='Alterar nome'
 button.disabled=row.lastChild.disabled
 button.onclick=()=>editPlayer(p,pick,true)
 row.lastChild.before(button)
 if(p.name.startsWith('Pix · ')&&!p.login&&!p.twitchId){
 const remove=document.createElement('button')
 remove.className='removePix'
 remove.textContent='Excluir'
 remove.setAttribute('aria-label','Excluir '+p.name)
 remove.disabled=button.disabled
 remove.onclick=()=>removePix(p,remove)
 row.append(remove)
 }
 }
 return row
 }))
 if(!$('people').childElementCount)$('people').textContent=query?'Nenhum resultado.':'Aguardando o primeiro participante.'
}
function renderAdmin(s){
 if(!local&&!owner&&!staff())$('status').textContent='Modo leitura · painel aberto em outra aba'
 const key=JSON.stringify([s.month,s.players,latest.picks,latest.editable,latest.log?.length,latest.log?.at(-1),owner])
 if(adminKey===key)return
 adminKey=key
 $('saved').textContent=local||owner?'Local · '+s.month:latest.editable?'Equipe · '+s.month:'Somente leitura'
 const log=latest.log||[],rolls=log.filter(e=>e.type==='Dado')
 $('stats').replaceChildren(...[[s.players.length,'Participantes'],[s.players.reduce((n,p)=>n+p.score,0),'Pontos atuais'],[rolls.length,'Rodadas'],[log.filter(e=>e.type==='Ajuste').length,'Ajustes']].map(([n,label],index)=>{
 const item=document.createElement('div')
 item.innerHTML=uiIcon(['participantes','points','rolls','edits'][index])+'<strong>'+Math.ceil(n).toLocaleString('pt-BR')+'</strong>'+label
 return item
 }))
 $('moves').replaceChildren(...log.slice().reverse().map(x=>{
 const line=document.createElement('p')
 if(x.type==='Transferência'){
 line.textContent=new Date(x.time).toLocaleString('pt-BR')+' · '+(x.actor?x.actor+' • ':'')+x.name+' → '+x.target+' · '+x.amount+' pts · saldos '+fmtPoints(x.score)+' e '+fmtPoints(x.otherScore)
 return line
 }
 line.textContent=new Date(x.time).toLocaleString('pt-BR')+' · '+x.name+' · '+(x.actor?x.actor+' • ':'')+(x.source||x.type)+(x.value?' +'+x.value:'')+(x.target?' com '+x.target:'')+' → '+fmtPoints(x.score)+' pts'
 return line
 }))
 people()
 if(local||staff())return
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
function rankingSync(at,label,warning=false){
 const stamp=$('rankingSync')
 if(!stamp)return
 stamp.textContent=label+(at?' · '+new Date(at).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo'}):'')
 stamp.classList.toggle('warning',warning)
}
function uiIcon(key){
 const paths={
 inicio:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 participantes:'M16 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M9 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8 M16 4a4 4 0 0 1 0 7 M18 14q4 1 4 6',
 overlays:'M12 2 2 7l10 5 10-5z M2 12l10 5 10-5 M2 17l10 5 10-5',
 livePix:'M12 2 2 12l10 10 10-10z M6 8h2l4 4 4-4h2 M6 16h2l4-4 4 4h2',
 points:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
 rolls:'M2 12h5l3-9 4 18 3-9h5',
 edits:'M4 20l4-1L21 6l-4-4L4 15z M14 5l4 4',
 eye:'M2 12Q12 -4 22 12Q12 28 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 copy:'M8 8h13v13H8z M4 16H3V3h13v1',
 air:'M6 5a10 10 0 0 0 0 14 M18 5a10 10 0 0 1 0 14 M9 8a5 5 0 0 0 0 8 M15 8a5 5 0 0 1 0 8 M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 stop:'M5 5h14v14H5z'
 }
 return '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[key]+'"/></svg>'
}
function dashboard(){
 if(obs||!live)return
 document.body.classList.add('studio')
 const intro=document.createElement('div')
 intro.id='pageIntro'
 intro.innerHTML='<div><h1></h1><p></p></div><div id="signals"></div>'
 document.querySelector('main').before(intro)
 const descriptions={inicio:'Acompanhe o chat e as últimas rodadas do canal.',participantes:'Gerencie saldos, apelidos e números de sorte e azar.',overlays:'Controle o que aparece na transmissão do Femo0.',livePix:'Conecte a conta do canal e confira as contribuições.'}
 const stamp=document.createElement('span')
 stamp.id='rankingSync'
 stamp.title='Última sincronização do ranking · horário de Brasília'
 stamp.textContent='Sincronizando…'
 $('signals').append(stamp)
 if($('alertHealth'))$('signals').append($('alertHealth'))
 const section=document.querySelector('main section')
 const nav=document.createElement('nav')
 nav.id='dashboardNav'
 nav.setAttribute('aria-label','Seções do cassino')
 const rounds=$('history').parentElement
 const feed=$('events')?.parentElement
 const groups=[
 ['inicio','Visão geral',[section.querySelector('.heading'),$('stage'),rounds,feed]],
 ['participantes','Participantes',[$('admin')]],
 ['overlays','Overlays',[$('sources')]],
 ['livePix','LivePix',[$('livePix')]]
 ].filter(([, ,nodes])=>nodes[0])
 $('admin').querySelector('h2').textContent='Participantes e saldos'
 section.prepend($('stats'))
 $('status').before(nav)
 if(hosted){
 const role=document.createElement('span')
 role.id='roleLabel'
 role.textContent=({admin:'Administrador',moderator:'Moderador',channel:'Streamer'})[account.role]
 $('profileName').after(role)
 }
 rounds.after(...(feed?[feed]:[]))
 function select(){
 const active=groups.find(([key])=>location.hash==='#'+key)||groups[0]
 document.body.dataset.page=active[0]
 intro.querySelector('h1').textContent=active[1]
 intro.querySelector('p').textContent=descriptions[active[0]]
 groups.forEach((group,i)=>{
 nav.children[i].setAttribute('aria-current',group===active?'page':'false')
 for(const node of group[2])if(node)node.hidden=group!==active
 })
 if($('activity'))$('activity').hidden=active!==groups[0]
 }
 for(const [key,title] of groups){
 const link=document.createElement('a')
 link.href='#'+key
 link.innerHTML=uiIcon(key)+title
 link.onclick=e=>{
 e.preventDefault()
 history.pushState(null,'',link.href)
 select()
 }
 nav.append(link)
 }
 window.addEventListener('hashchange',select)
 select()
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
 if(staff())return watchPanel()
 if(!obs)setupSources()
 if(!obs&&live&&(hosted||local))setupPix()
 setupAdmin()
 dashboard()
 poll()
}
async function enter(){
 if(obs&&new URLSearchParams(location.search).has('previa')){
 document.body.classList.remove('locked')
 document.body.classList.add('preview')
 const start=Date.now()
 const duration=clampDuration(params.get('duracao'))
 const length=obs==='resumo'?duration*1000:obs==='alerta'?8500:15000
 const refresh=()=>{
 const elapsed=Date.now()-start
 const cycle=Math.floor(elapsed/(length+2200))
 const age=elapsed%(length+2200)
 const data=exampleState(start+cycle*(length+2200),age,Number(params.get('dado')),duration)
 document.body.classList.add('testing')
 render(data)
 }
 refresh();setInterval(refresh,100)
 return
 }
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
 gate('Acesse o painel',({canal:'Confira a conta da Twitch e o acesso escolhido. A moderação exige o cargo no canal femo0.',autorizacao:'A autorização não foi concluída. Tente de novo.',sessao:'Sua sessão terminou. Entre novamente.'})[error]||'Escolha o acesso do canal, do administrador ou da moderação e entre com a Twitch.')
 $('login').hidden=false; $('adminLogin').hidden=false; $('modLogin').hidden=false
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
 if(staff()||obs)return launchPanel()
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
function startPix(){
 let since=Date.now()
 async function check(){
 try{
 const r=await fetch('/api/auth?action=pix&since='+since,{cache:'no-store'})
 if(!r.ok)throw Error()
 const {events,now}=await r.json()
 if(!events){pixStatus='desativada';setTimeout(check,60000);return}
 for(const event of events)mutation((g,t)=>g.play(event,t))
 since=Math.max(since,now-60000)
 pixStatus='conectada'
 }catch{pixStatus='indisponível'}
 setTimeout(check,pixStatus==='conectada'?5000:30000)
 }
 check()
}
let overlayTest=null,sendTestStatus
function startSharing(){
 const note=document.createElement('p')
 $('admin').append(note)
 let previousKey='',last=0,ack=null
 async function share(){
 try{
 if(!owner||!latest)return
 const e=latest.queue[0]
 if(overlayTest&&Date.now()-overlayTest.start>46000)overlayTest=null
 const data={...timing(),test:overlayTest,editable:true,ack,picks:latest.picks,log:latest.log||[],activity:activityFeed,month:latest.month,players:latest.players,history:latest.history,pending:Math.max(0,latest.queue.length-1),connected:!!channel?.connected,event:e&&{...e,value:e.total==null?null:e.value}}
 data.canRemovePix=true
 const key=JSON.stringify(data)
 if(key===previousKey&&Date.now()-last<5000)return
 const r=await fetch('/api/auth?action=mirror',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,sentAt:Date.now(),test:data.test&&{...data.test,age:Date.now()-data.test.start},event:e&&{...data.event,age:Date.now()-e.start}}),signal:AbortSignal.timeout(8000)})
 if(r.status===401)return location.replace('/?erro=sessao')
 if(!r.ok)throw Error()
 previousKey=key;last=Date.now()
 if(sendTestStatus&&data.test===overlayTest){sendTestStatus();sendTestStatus=null}
 const {edit,desk}=await r.json()
 showDesk(desk)
 if(edit&&edit.id!==ack?.id){
 try{
 const game=openGame()
 game.editParticipant(edit,Date.now(),edit.actor)
 latest=game.snapshot()
 ack={id:edit.id}
 }catch(err){ack={id:edit.id,error:err.message}}
 }
 rankingSync(last,'Enviado')
 note.textContent='Placar compartilhado com a equipe · '+new Date().toLocaleTimeString('pt-BR')
 }catch{rankingSync(last,'Sem envio',true);note.textContent='Compartilhamento temporariamente indisponível. O placar local continua ativo.'}
 finally{setTimeout(share,500)}
 }
 share()
}
function watchPanel(){
 const info=document.createElement('p')
 if(!obs){
 setupSources(true)
 setupAdmin(true)
 dashboard()
 $('admin').prepend(info)
 $('tag').textContent=account.role==='moderator'?'MODERAÇÃO   /   FEMO0':'ADMINISTRADOR   /   FEMO0'
 document.querySelector('section .heading h1').textContent='Monitor da live'
 }
 let lastSeen=null
 function display(saved,now,offline=false){
 const stale=offline||!saved||now-saved.at>45000
 rankingSync(saved?.at,stale?'Sem atualização':'Recebido',stale)
 const base=account?.opening
 const data=saved?{...saved}:{...base,history:[],pending:0,connected:false}
 if(data.players)mergePlayers(data)
 if(!saved&&(!base||obs)){
 active=null
 $('status').textContent='Aguardando o painel do Femo0'
 info.textContent='Nenhum fechamento disponível.'
 return
 }
 const icons=[0,1,2,3,4].map(n=>'art/'+n+'.png')
 data.icons=icons
 if(saved&&saved.event)data.event={...saved.event,age:now-saved.event.start}
 if(offline||!saved||now-data.at>45000){data.event=null;data.pending=0;data.editable=false}
 if(obs){
 if(data.test)data.test={...data.test,age:now-data.test.start}
 const frame={...data,cue:stale?null:data.cue,cueNow:now,history:[]}
 render(remoteFrame(frame))
 sourceAck=frame.cue&&(!frame.event||frame.cue.target==='stop')?frame.cue.start:0
 return
 }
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
 info.textContent=summary+' · Somente leitura. O placar ao vivo aparece quando o painel do Femo0 se conecta.'
 }else{
 info.textContent=(data.editable?'Equipe · ':'Somente leitura · ')+summary+' · atualizado em '+new Date(data.at).toLocaleString('pt-BR')
 if(offline||now-data.at>45000)$('status').textContent='Último placar recebido · sem atualização'
 }
 if(offline&& !saved)info.textContent+=' Conexão ao vivo indisponível.'
 }
 if(!obs)$('status').textContent='Sincronizando placar…'
 let refreshTimer,loading=false
 async function refresh(){
 if(loading)return
 loading=true
 clearTimeout(refreshTimer)
 try{
 const query=overlayAccess?'overlay&version=2&source='+encodeURIComponent(obs)+'&ack='+sourceAck+'&shown='+(delivery?.last||0):'mirror'
 const r=await fetch('/api/auth?action='+query,{headers:overlayAccess?{'X-Overlay':overlayAccess}:{},cache:'no-store',signal:AbortSignal.timeout(8000)})
 if(r.status===401&&!obs)return location.replace('/?erro=sessao')
 if(!r.ok)throw Error()
 const {data,now,desk}=await r.json()
 if(data&&obs==='resumo')data.cueNow=now
 if(data&&(!lastSeen||data.at>=lastSeen.at))lastSeen=data
 if(!obs&&pendingEdit){
 if(data?.ack?.id===pendingEdit.id){
 $('notice').textContent=data.ack.error||(pendingEdit.removed?pendingEdit.removed+' removido da classificação.':'Alteração confirmada pelo painel do Femo0.')
 pendingEdit=null
 }else if(Date.now()-pendingEdit.time>35000){
 $('notice').textContent='Sem confirmação. Confira o saldo antes de tentar de novo.'
 pendingEdit=null
 }
 }
 display(lastSeen,now,!data&&!!lastSeen)
 if(!obs)showDesk(desk)
 }catch{display(lastSeen,Date.now(),true)}
 finally{
 loading=false
 refreshTimer=setTimeout(refresh,obs==='alerta'||obs==='resumo'?850:!obs&&document.hidden?5000:1500)
 }
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
 window.addEventListener('online',refresh)
 refresh()
}

const overlayAccess=new URLSearchParams(location.hash.slice(1)).get('fonte')
function timing(){
 return {interval:60*(+localStorage.getItem('cass.minutes')||5),duration:+localStorage.getItem('cass.duration')||8}
}
const programNames={resumo:'Top 3',geral:'Classificação geral',ranking:'Ranking lateral',alerta:'Reexibir último dado'}
let deskTime=0,deskTimer
function showDesk(state){
 if(!$('deskState')||!state||state.now<deskTime)return
 deskTime=state.now
 clearTimeout(deskTimer)
 const cue=state.cue
 const label=$('deskState')
 const online=state.online||[]
 const health=$('alertHealth')
 const roll=latest?.history?.[0]
 if(health){
 health.textContent=!online.includes('alerta')?'Dado sem sinal':!roll?'Dado conectado':
 state.shown===roll.start?'Dado · resultado exibido na fonte':Date.now()-roll.start<18000?'Dado · aguardando exibição':'Dado · última exibição sem confirmação'
 health.classList.toggle('warning',!online.includes('alerta')||!!roll&&state.shown!==roll.start&&Date.now()-roll.start>=18000)
 }
 const status=$('rollDelivery')
 if(status){
 const confirmed=roll&&state.shown===roll.start
 const waiting=roll&&online.includes('alerta')&&Date.now()-roll.start<18000
 status.dataset.confirmed=String(!!confirmed)
 status.textContent=roll?'Último dado · '+roll.name+' · +'+roll.value+' · '+(confirmed?'Exibido na fonte':waiting?'Aguardando a fonte':'Sem confirmação de exibição'):'Nenhuma rodada registrada.'
 }
 for(const b of $('sources').querySelectorAll('button[data-target]')){
 const name=b.dataset.target
 if(name==='stop')continue
 const direct=online.includes(name)
 b.dataset.online=direct?'yes':'no'
 const badge=$('signal-'+name)
 if(badge){badge.textContent=direct?'Conectada':'Sem sinal';badge.dataset.ok=String(direct)}
 }
 label.textContent=!state.ready?(online.includes('legacy')?'Fonte antiga · atualize no OBS':'Nenhuma fonte identificada'):!cue?'Controle conectado':
 state.received!==cue.start?'Aguardando a fonte…':cue.target==='stop'?'Saída recebida':
 'Fonte recebeu · '+programNames[cue.target]+' · '+Math.max(0,Math.ceil((cue.until-state.now)/1000))+' s'
 label.classList.toggle('offline',!state.ready)
 deskTimer=setTimeout(()=>{
 label.textContent='Sem atualização da fonte';label.classList.add('offline')
 if(health){health.textContent='Dado · sem atualização';health.classList.add('warning')}
 },15000)
}
function setupDesk(){
 const box=document.createElement('div')
 box.id='desk'
 box.innerHTML='<div class="heading"><h2>Controle ao vivo</h2><span id="deskState">Consultando fontes…</span></div><p>Use o link privado de cada fonte no OBS. Cada botão controla somente a fonte correspondente. A repetição do dado dura 8,5 s e não soma pontos.</p><div class="row"><label>Exibir por <select id="cueTime"><option>8</option><option selected>15</option><option>30</option><option>60</option></select> s</label></div><p id="cueNote" role="status"></p>'
 $('sources').prepend(box)
 const health=document.createElement('span')
 health.id='alertHealth'
 health.textContent='Verificando dado…'
 document.querySelector('aside .heading').append(health)
 const row=box.querySelector('.row')
 box.querySelector('h2').textContent='Transmissão'
 box.querySelector('p').remove()
 const senders=document.createElement('div')
 senders.id='senders';senders.hidden=true;box.append(senders)
 const rollInfo=document.createElement('div')
 rollInfo.id='rollDelivery'
 box.append(rollInfo)
 for(const [target,title] of Object.entries({...programNames,stop:'Retirar da tela'})){
 const button=document.createElement('button')
 button.innerHTML=uiIcon(target==='stop'?'stop':'air')+(target==='stop'?title:target==='alerta'?'Reexibir último dado':'Exibir na live')
 button.dataset.target=target
 button.onclick=async()=>{
 const duration=Number($('cueTime').value)
 const note=$('cueNote')
 const roll=latest?.history?.[0]
 if(target==='alerta'&&!roll){note.textContent='Nenhuma rodada disponível para reprise.';return}
 $('sources').querySelectorAll('button[data-target]').forEach(b=>b.disabled=true)
 note.textContent='Enviando…'
 try{
 const r=await fetch('/api/auth?action=direct',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({target,duration,expectedRoll:target==='alerta'?roll.start:undefined}),signal:AbortSignal.timeout(8000)})
 const data=await r.json()
 if(!r.ok)throw Error(data.error||'Verifique seu acesso e a conexão do canal.')
 deskTime=data.now
 $('deskState').textContent='Aguardando a fonte…'
 note.textContent=target==='stop'?'Saída solicitada. O ciclo automático será mantido.':title+' solicitado por '+(target==='alerta'?'8,5':duration)+' s. Confira a cena ativa.'
 }catch(err){note.textContent=err.message}
 finally{$('sources').querySelectorAll('button[data-target]').forEach(b=>b.disabled=false)}
 }
 ;(target==='stop'?row:senders).append(button)
 }
}
function sourceArt(id){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 280 148')
 svg.setAttribute('aria-hidden','true')
 const bar=(x,y,w,h=5,c='currentColor')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+Math.min(h/2,6)+'" fill="'+c+'"/>'
 const circle=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="currentColor"/>'
 const rows=(x,y,n,w)=>Array.from({length:n},(_,i)=>bar(x,y+i*12,w,9,'#ffffff15')+bar(x+6,y+3+i*12,18+i%3*5,3,'#eeeaff')+bar(x+w-13,y+3+i*12,8,3)).join('')
 const podium=[2,1,3].map((n,i)=>{
 const x=80+i*40,y=n===1?38:49
 return bar(x,y,36,80-y,'#ffffff19')+circle(x+18,y,8)+'<text x="'+(x+18)+'" y="'+(y+22)+'" fill="#fff" font-size="12" font-weight="800" text-anchor="middle">'+n+'</text>'
 }).join('')
 svg.innerHTML='<g fill="none" stroke="currentColor" opacity=".4"><path d="M27 39V24H42 M238 24H253V39 M27 109V124H42 M238 124H253V109"/><path stroke-dasharray="2 5" opacity=".4" d="M27 74H253 M140 24V124"/></g>'+
 ({geral:bar(70,21,140,106, '#18172f')+podium+rows(80,86,3,57)+rows(142,86,3,54),
 resumo:bar(41,78,198,37,'#14182b')+bar(48,114,184,2)+[0,1,2].map(i=>circle(61+i*64,96,10)+bar(76+i*64,90,32,4,'#fff')+bar(76+i*64,99,17,5)).join('')+'<path d="M110 38l15 11 15-23 15 23 15-11-7 25h-46z M117 68h46" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>',
 ranking:bar(105,13,70,122,'#18152d')+'<g transform="translate(70 10) scale(.5)">'+podium+'</g>'+rows(110,55,6,60),
 alerta:bar(46,74,188,36,'#1a152d')+bar(115,84,58,5,'#fff')+bar(115,95,30,4)+bar(204,86,18,10)})[id]
 return svg
}
function sourceWorkspace(previewOnly){
 const root=$('sources'),tabs=document.createElement('div')
 tabs.id='sourceTabs'
 const options=[]
 if($('desk'))options.push(['live','Ao vivo','air'])
 if(!previewOnly&&live&&(local||account?.overlay))options.push(['obs','Links do OBS','copy'])
 options.push(['test','Testes','eye'])
 for(const [key,title,icon] of options){
 const button=document.createElement('button')
 button.innerHTML=uiIcon(icon)+title
 button.onclick=()=>{
 root.dataset.mode=key
 for(const b of tabs.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===button))
 $('linkNote').textContent=key==='obs'?'No OBS, adicione uma fonte de navegador para cada link. Mantenha os links privados.':key==='live'?'Um clique envia o conteúdo à fonte indicada. O sinal confirma a conexão, não a visibilidade da cena.':'A prévia usa dados de exemplo. Testar no OBS envia uma simulação à transmissão.'
 }
 tabs.append(button)
 }
 root.prepend(tabs)
 tabs.firstChild.click()
 const help=document.createElement('details')
 help.id='sourceHelp'
 help.innerHTML='<summary>Como conectar as fontes</summary><p>O streamer copia os links privados na aba Links do OBS. Para cada overlay, crie uma fonte de navegador com as dimensões indicadas e mantenha o ícone do olho ativado na cena. Desmarque a opção de desligar a fonte quando ela não estiver visível.</p><p>Use “Sob comando” para iniciar a classificação transparente. “Sempre visível” é para cenas dedicadas. Se aparecer “Sem sinal”, confira o endereço e atualize o cache da fonte. Um link de teste exibe exemplos.</p>'
 root.append(help)
}
function setupSources(previewOnly=false){
 $('sources').hidden=false
 $('minutes').value=timing().interval/60
 $('duration').value=timing().duration
 const remote=hosted&&account?.overlay
 const note=$('linkNote')
 const canSend=live&&!previewOnly&&(local||remote)
 const controls=document.createElement('div')
 controls.id='testControls'
 controls.innerHTML='<label>Dado de teste <select id="sampleDie">'+[4,6,8,10,12,20].map(n=>'<option value="'+n+'" '+(n===20?'selected':'')+'>D'+n+'</option>').join('')+'</select></label><button id="stopTest" hidden>Encerrar teste no OBS</button>'
 $('links').before(controls)
 const hint=document.createElement('p')
 hint.className='sourceHint'
 hint.textContent='Simular abre a prévia aqui. Copiar teste cria uma fonte em repetição, sem pontuar.'+(canSend?' Testar no OBS aparece na fonte real da cena.':'')
 controls.after(hint)
 if(previewOnly){
 $('sources').querySelector('h2').textContent='Simular overlays'
 note.textContent='Simular usa dados fictícios. O Controle ao vivo usa o ranking do canal.'
 $('minutes').parentElement.hidden=true
 }
 if(live&&hosted&&account)setupDesk()
 let stopTimer
 async function send(target,label){
 if(!canSend)return
 if(target&&!confirm('Mostrar “'+label+'” na fonte real do OBS? Quem estiver assistindo à cena verá o teste. A classificação não será alterada.'))return
 const test={target,sides:Number($('sampleDie').value),duration:timing().duration,start:Date.now()}
 const sent=()=>{
 note.textContent=target?'Teste enviado · '+label+'. Confira a fonte ativa no OBS.':'Teste encerrado.'
 $('stopTest').hidden=!target
 clearTimeout(stopTimer)
 if(target)stopTimer=setTimeout(()=>$('stopTest').hidden=true,3000+(target==='alerta'?8500:target==='resumo'?test.duration*1000:15000))
 }
 try{
 if(local){
 const r=await fetch('/overlay-test',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(test)})
 if(r.status===409)throw Error('Aguarde o fim da jogada real.')
 if(!r.ok)throw Error('Não foi possível enviar o teste.')
 sent()
 }else{
 if(!owner)throw Error('Envie pela aba principal do canal.')
 if(target==='alerta'&&latest?.queue?.length)throw Error('Aguarde o fim da jogada real.')
 overlayTest=target?test:null
 note.textContent='Enviando teste para a fonte…'
 if(!target)note.textContent='Encerrando teste…'
 sendTestStatus=sent
 }
 }catch(err){note.textContent=err.message}
 }
 $('stopTest').onclick=()=>send(null)
 async function copy(url,message){
 try{await navigator.clipboard.writeText(url);note.textContent=message}
 catch{prompt('Copie o endereço da fonte',url)}
 }
 function update(){
 const links=$('links')
 if($('senders'))for(const b of links.querySelectorAll('button[data-target]'))$('senders').append(b)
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
 a.href='#';a.textContent=label
 const testURL=()=>{
 const u=new URL(location.pathname,location.href)
 u.search=new URLSearchParams({obs:id,previa:'1',duracao:timing().duration,dado:$('sampleDie').value})
 return u.href
 }
 button.innerHTML=uiIcon('copy')+'Copiar link do OBS'
 button.className='obsCopy'
 button.setAttribute('aria-label','Copiar link do OBS · '+label)
 button.hidden=previewOnly
 button.onclick=()=>copy(url.href,'Link da fonte copiado · '+label)
 const sample=document.createElement('button')
 sample.textContent='Copiar teste'
 sample.onclick=()=>copy(testURL(),'Link de teste copiado · '+label+'. Adicione como fonte de navegador separada no OBS.')
 const trigger=document.createElement('button')
 trigger.textContent='Testar no OBS'
 trigger.hidden=!canSend
 trigger.onclick=()=>send(id,label)
 if(previewOnly&&account?.role==='admin'&&id==='resumo'){
 trigger.hidden=false
 trigger.textContent='Enviar Top 3 ao vivo · 8 s'
 trigger.onclick=async()=>{
 trigger.disabled=true
 try{
 const r=await fetch('/api/auth?action=top3',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})
 if(!r.ok)throw Error()
 const {start}=await r.json()
 note.textContent='Teste enviado. Aguardando a fonte…'
 await new Promise(resolve=>setTimeout(resolve,5000))
 const status=await fetch('/api/auth?action=mirror',{cache:'no-store'})
 note.textContent=(await status.json()).top3Received===start?'Teste recebido por uma fonte conectada. Confira a cena no OBS.':'Envio registrado sem confirmação da fonte.'
 }catch{note.textContent='Não foi possível confirmar o envio. Verifique a conexão e aguarde o fim de outras rodadas.'}
 finally{setTimeout(()=>trigger.disabled=false,15000)}
 }
 }
 const preview=document.createElement('button')
 preview.innerHTML=uiIcon('eye')+'Prévia'
 preview.className='previewSource'
 if(previewOnly)a.href=testURL()
 a.onclick=e=>{e.preventDefault();preview.click()}
 preview.onclick=()=>{
 const dialog=document.createElement('dialog')
 dialog.id='previewDialog'
 const close=document.createElement('button')
 close.textContent='Fechar ×'
 close.onclick=()=>dialog.close()
 const title=document.createElement('strong')
 title.textContent=label+' · '+(id==='ranking'?'460 × 900':'1920 × 1080')
 const frame=document.createElement('iframe')
 frame.title=label
 frame.src=testURL()
 const replay=document.createElement('button')
 replay.textContent='Repetir'
 replay.onclick=()=>frame.src=frame.src
 const open=document.createElement('a')
 open.href=testURL();open.target='_blank';open.rel='noopener';open.textContent='Abrir em outra aba ↗'
 const backdrop=document.createElement('button')
 backdrop.textContent='Trocar fundo'
 backdrop.onclick=()=>frame.classList.toggle('scene')
 dialog.append(title,close,replay,backdrop,frame,open)
 document.body.append(dialog)
 dialog.onclose=()=>dialog.remove()
 dialog.showModal()
 }
 const actions=document.createElement('div')
 actions.className='sourceActions'
 sample.className=trigger.className='testOnly'
 sample.textContent='Copiar prévia'
 actions.append(preview,sample,trigger)
 const liveButton=$('senders')?.querySelector('[data-target="'+id+'"]')
 if(liveButton)actions.append(liveButton)
 actions.append(button)
 if(remote&&['geral','ranking','resumo'].includes(id)){
 const controlled=document.createElement('select')
 controlled.className='obsCopy'
 controlled.setAttribute('aria-label','Exibição de '+label)
 controlled.innerHTML='<option value="1">Sob comando</option><option value="0">'+(id==='resumo'?'Periódico':'Sempre visível')+'</option>'
 controlled.value=localStorage.getItem('obs.mode.'+id)==='0'?'0':'1'
 controlled.onchange=()=>{
 localStorage.setItem('obs.mode.'+id,controlled.value)
 note.textContent='Copie o novo link de '+label+' e atualize essa fonte no OBS.'
 }
 button.onclick=()=>{
 const u=new URL(url.href)
 if(controlled.value==='1')u.searchParams.set('controle','1')
 copy(u.href,label+' · '+controlled.selectedOptions[0].textContent+' · link copiado.')
 }
 actions.prepend(controlled)
 }
 line.dataset.source=id
 const art=document.createElement('button')
 art.className='sourceArt'
 art.setAttribute('aria-label','Prévia de '+label)
 art.onclick=preview.onclick
 art.append(sourceArt(id))
 if(id==='alerta'){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=640
 art.append(canvas)
 drawDie(canvas,20,20,0)
 }
 const description=document.createElement('p')
 description.textContent=({geral:'Pódio e lista paginada',resumo:'Faixa inferior periódica',ranking:'Dez primeiros colocados',alerta:'Rodada automática e reprise'})[id]
 const size=document.createElement('span')
 size.className='dimensions'
 size.textContent=id==='ranking'?'460 × 900':'1920 × 1080'
 const signal=document.createElement('span')
 signal.className='sourceSignal';signal.id='signal-'+id;signal.textContent='Consultando'
 line.append(art,size,signal,a,description,actions);links.append(line)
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
 sourceWorkspace(previewOnly)
}

function setupPix(){
 const box=document.createElement('article')
 box.id='livePix'
 box.innerHTML='<div class="heading"><h2>LivePix</h2><small id="pixState">Verificando…</small></div><p>R$ 4, 6, 8, 10 ou 12 dão o dado correspondente. A partir de R$ 20, vale um D20.</p><div id="pixSetup" hidden></div><button id="pixRecover">Recuperar Pix · últimas 24 h</button><p id="pixNote" role="status"></p><div id="pixPending"></div>'
 $('sources').after(box)
 const note=$('pixNote'),setup=$('pixSetup'),list=$('pixPending')
 setup.innerHTML='<p>Em <a target="_blank" rel="noopener noreferrer" href="https://dashboard.livepix.gg/">LivePix ↗</a>, abra Configurações → API → Nova Aplicação. Use a conta do canal e a permissão messages:read.</p>'
 const post=async(path,body)=>{
 const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(!r.ok)throw Error()
 return r.json()
 }
 if(local){
 const form=document.createElement('form')
 form.autocomplete='off';form.method='post'
 form.innerHTML='<label>Client ID<input required autocomplete="off" name="clientId" maxlength="1024"></label><label>Client Secret<input required autocomplete="new-password" name="secret" type="password" maxlength="1024"></label><label><input type="checkbox" name="remember"> Lembrar neste PC em Dados/local.env (arquivo de texto privado)</label><button>Conectar LivePix</button>'
 setup.append(form)
 form.onsubmit=async e=>{
 e.preventDefault()
 const {clientId,secret,remember}=form.elements
 const button=form.querySelector('button')
 button.disabled=true
 note.textContent='Verificando acesso à LivePix…'
 try{
 await post('/pix-connect',{clientId:clientId.value.trim(),secret:secret.value.trim(),remember:remember.checked})
 form.reset()
 note.textContent='Conectada. Use Recuperar Pix para consultar doações anteriores.'
 setup.hidden=true
 }catch{note.textContent='Não foi possível conectar. Confira o ID, o segredo e a leitura de mensagens.'}
 finally{secret.value='';button.disabled=false}
 }
 }else setup.insertAdjacentHTML('beforeend','<p>Na Vercel, configure LIVEPIX_ID e LIVEPIX_SECRET em Production e publique novamente.</p>')
 $('pixRecover').onclick=async()=>{
 const button=$('pixRecover')
 if(!local&&!owner){note.textContent='Use a aba principal do canal.';return}
 button.disabled=true;list.replaceChildren()
 note.textContent='Consultando doações elegíveis ainda sem rodada…'
 try{
 const {events}=local?await post('/pix-recovery',{}):await (await fetch('/api/auth?action=pix&recover=1',{cache:'no-store'})).json()
 if(events===null){note.textContent='Conecte a LivePix para consultar as doações.';return}
 const seen=new Set(local?[]:openGame().snapshot().receipts||[])
 const pending=events.filter(e=>!seen.has(e.receipt))
 note.textContent=pending.length?'Confira o nome, o horário de Brasília e o valor antes de recuperar.':'Nenhum Pix elegível pendente nas últimas 24 horas.'
 for(const e of pending){
 const row=document.createElement('div'),description=document.createElement('span')
 row.className='rank'
 const date=new Date(e.createdAt).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})
 description.textContent=e.name+' · '+date+' · '+e.amount.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
 row.append(description)
 const player=pixPlayer(latest?.players||[],e.name)
 const matchLogin=!!player
 const action=document.createElement('button'),target=matchLogin?'@'+player.name:'Pix · '+e.name
 action.textContent='D'+pixDie(e.amount)+' para '+target
 action.onclick=async()=>{
 if(!confirm('Rodar uma vez para '+target+'? '+description.textContent+(matchLogin?' Confirme a identidade. O nome na LivePix é informado pelo doador.':'')))return
 const controls=row.querySelectorAll('button')
 controls.forEach(b=>b.disabled=true)
 try{
 const ok=local?(await post('/pix-recovery',{receipt:e.receipt,matchLogin})).ok:mutation((game,t)=>game.play({...e,matchLogin},t))
 if(!ok)throw Error()
 row.remove()
 note.textContent='D'+pixDie(e.amount)+' na fila para '+target+'.'
 }catch{note.textContent='Não foi possível recuperar. Consulte novamente para verificar se o Pix já foi processado.'}
 }
 row.append(action)
 list.append(row)
 }
 }catch{note.textContent='Não foi possível consultar a LivePix. Verifique a conexão.'}
 finally{button.disabled=false}
 }
}

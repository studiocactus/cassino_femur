const params=new URLSearchParams(location.search)
const full=obs==='geral',strip=obs==='resumo'
const started=Date.now()
if(full||strip){
 document.body.className=obs
 document.body.insertAdjacentHTML('beforeend','<div id="broadcast"><div id="brand"><img src="art/0.png"><div><small id="period"></small><h1>Ranking do !cass</h1></div><strong id="page"></strong></div><div id="leaders"></div><div id="others"></div></div>')
}
function broadcast(s){
 if(!full&&!strip)return
 const elapsed=Date.now()-started
 const cycle=Math.max(20,Number(params.get('intervalo'))||300)*1000
 const visible=full||elapsed%cycle<8000
 $('broadcast').hidden=!visible
 if(!visible)return
 const count=Math.max(1,Math.ceil((s.players.length-3)/12))
 const page=Math.floor(elapsed/10000)%count
 const key=JSON.stringify([s.month,s.players,page])
 if(previous===key)return
 previous=key
 $('period').textContent='FÊMUR   /   '+s.month.split('-').reverse().join(' · ')
 $('page').textContent=full?page+1+' / '+count:''
 function card(p,i){
 const div=document.createElement('div')
 div.className='slot'
 div.innerHTML='<small>'+(i+1)+'º</small><img src="'+s.icons[p.icon]+'"><b></b><strong>'+fmtPoints(p.score)+' <em>pts</em></strong>'
 div.querySelector('b').textContent=p.name
 return div
 }
 $('leaders').replaceChildren(...s.players.slice(0,3).map(card))
 if(!s.players.length)$('leaders').textContent='Aguardando o primeiro jackpot'
 const from=3+page*12
 if(full)$('others').replaceChildren(...s.players.slice(from,from+12).map((p,i)=>card(p,from+i)))
}
if(full||strip)document.querySelector('#brand img').src=asset('art/0.png')

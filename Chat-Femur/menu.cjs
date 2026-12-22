const fs=require('node:fs')
const fields={}
let group
function field(key,label,value,type='checkbox',extra={}){
 fields[key]={type,label,value,group,...extra}
}
const slide=(k,l,v,min,max)=>field(k,l,v,'slider',{min,max,step:1})
const color=(k,l,v)=>field(k,l,v,'colorpicker')
const select=(k,l,v,options)=>field(k,l,v,'dropdown',{options})
const test=(k,l)=>field(k,l,'Testar','button')
group='01 · Área e quantidade'
test('testChat','Simular conversa e cassino')
test('clearChat','Limpar prévia do chat')
slide('widthPct','Largura da área (%)',100,20,100)
slide('heightPct','Altura da área (%)',100,20,100)
select('anchor','Alinhamento horizontal','left',{left:'Esquerda',center:'Centro',right:'Direita'})
select('direction','Mensagens novas','bottom',{bottom:'Embaixo',top:'Em cima'})
slide('limit','Máximo de mensagens e eventos',30,1,100)
slide('spacing','Espaçamento vertical (px)',8,0,60)
slide('insetPx','Margem interna (px)',0,0,50)
field('hideAfter','Tempo na tela em segundos (0 mantém)',0,'number',{min:0,max:600,step:1})
group='02 · Fonte e texto'
field('chatFont','Fonte do chat · Google Fonts','Onest','googleFont')
slide('fontSize','Tamanho da letra (px)',15,10,64)
const weights={400:'Normal',500:'Médio',600:'Seminegrito',700:'Negrito',800:'Extranegrito',900:'Pesado'}
select('weight','Peso da mensagem','500',weights)
slide('leading','Altura da linha (%)',135,100,200)
color('ink','Texto da mensagem','#faf9ff')
color('mention','Menções com @','#a2faff')
color('mentionBg','Fundo das menções','#44316d')
field('shadow','Sombra do texto',true)
group='03 · Nomes e badges'
field('names','Mostrar nomes',true)
field('badges','Mostrar badges',true)
slide('badgeSize','Tamanho das badges (%)',108,50,220)
select('nameWeight','Peso dos nomes','800',weights)
select('nameMode','Cor dos nomes e da faixa','role',{role:'Cargo e paleta',twitch:'Cor da Twitch',fixed:'Cor única'})
for(const [k,l,v] of [['fixed','Cor única','#51edff'],['broadcaster','Dono do canal','#ffe47b'],['moderator','Moderadores','#6affbd'],['vip','VIPs','#ff91da'],['subscriber','Inscritos','#bca1ff']])color(k,l,v)
group='04 · Blocos de mensagem'
select('surface','Fundo','gradient',{gradient:'Degradê',solid:'Cor sólida',none:'Transparente'})
color('base','Cor inicial','#0a0b20')
color('end','Cor final','#110d26')
slide('opacity','Opacidade do fundo (%)',94,0,100)
slide('radius','Cantos arredondados (px)',7,0,40)
slide('stripe','Faixa lateral (px)',3,0,12)
slide('padX','Espaço horizontal (px)',10,0,40)
slide('padY','Espaço vertical (px)',4,0,30)
group='05 · Entrada e saída'
const moves={none:'Sem animação',fade:'Desvanecer',rise:'Por baixo',left:'Pela esquerda',right:'Pela direita',pop:'Zoom'}
for(const [k,l,v] of [['enter','Entrada','rise'],['leave','Saída','fade']]){
 select(k,l,v,moves)
 slide(k+'Ms','Duração da '+l.toLowerCase()+' (ms)',280,50,1500)
}
group='06 · Emotes e efeitos'
slide('large','Um emote (px)',112,24,180)
slide('medium','Dois ou três (px)',56,16,112)
slide('small','Com texto ou quatro e mais (px)',28,12,80)
field('floating','Animar emojis e emotes',true)
field('eventMotion','Animar ícones dos eventos',true)
slide('particles','Máximo de ícones flutuantes',9,2,16)
slide('seconds','Duração do efeito (s)',3,1,6)
group='07 · Filtros'
field('messages','Exibir mensagens do chat',true)
field('hideCommands','Ocultar comandos, exceto !cass',false)
field('blocked','Ocultar contas (separe por vírgulas)','','text')
group='08 · Eventos e áudio'
field('showEvents','Exibir eventos',true)
field('icons','Mostrar ícones',true)
color('eventBg','Fundo dos eventos','#14112b')
color('eventInk','Texto dos eventos','#faf9ff')
slide('eventOpacity','Opacidade do fundo (%)',100,0,100)
slide('eventRadius','Cantos dos eventos (px)',8,0,40)
slide('eventBorder','Borda dos eventos (px)',1,0,8)
slide('eventSize','Tamanho do texto (%)',100,65,180)
field('audio','Ativar sons dos eventos',false)
slide('volume','Volume geral (%)',65,0,100)
const events=[
 ['follow','Seguidores','NOVO SEGUIDOR','#ff84cb'],
 ['sub','Novos subs','NOVO SUB','#bc9aff'],
 ['renew','Renovações','SUB RENOVADO','#bc9aff'],
 ['gift','Sub presenteado','SUB DE PRESENTE','#ffd75d'],
 ['bulk','Pacotes de subs','SUBS PARA A COMUNIDADE','#ffd75d'],
 ['bits','Bits','BITS','#79ffc0'],
 ['raid','Raids','RAID NA ÁREA','#55f6ff'],
 ['tip','Doações','DOAÇÃO','#ffad72']
]
events.forEach(([k,l,t,c],i)=>{
 group=String(i+9).padStart(2,'0')+' · '+l
 field(k+'On','Mostrar evento',true)
 field(k+'Label','Título',t,'text')
 color(k+'Color','Cor de destaque',c)
 if(k==='tip')select('tipCurrency','Moeda de exibição (sem conversão)','BRL',{
  BRL:'Real brasileiro (R$)',auto:'Automática · StreamElements',USD:'Dólar americano (US$)',EUR:'Euro (€)',GBP:'Libra esterlina (£)',CAD:'Dólar canadense (CA$)',ARS:'Peso argentino (ARS)',JPY:'Iene japonês (JPY)'
 })
 if(i>=4)field(k+'Min','Quantidade mínima',0,'number',{min:0,step:k==='tip'?0.01:1})
 field(k+'Sound','Som da biblioteca','','sound-input')
 slide(k+'Volume','Volume do evento (%)',100,0,100)
 test(k+'Test','Simular evento')
})
const data=Object.fromEntries(Object.entries(fields).filter(([,f])=>f.type!=='button').map(([k,f])=>[k,f.value]))
for(const [name,obj] of Object.entries({Fields:fields,Data:data}))fs.writeFileSync(__dirname+'/'+name+'.json',JSON.stringify(obj,null,2)+'\n')
const js=__dirname+'/JS.js'
fs.writeFileSync(js,fs.readFileSync(js,'utf8').replace(/^const defaults=.*$/m,()=> 'const defaults='+JSON.stringify(data)))

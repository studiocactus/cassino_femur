const fs=require('fs')
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8')
const png=f=>'data:image/png;base64,'+fs.readFileSync(__dirname+'/../Arquivos/'+f+'.png').toString('base64')
const imgs=['Femo0/Badge/Femo0-36','Femo0/Emote/Femo0-112','Live/Amor-112','Live/CRAC-112','Live/Toxico-112'].map(png)
const page=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Chat Fêmur • Prévia</title>
<style>${read('CSS.css')}
body{display:grid;place-items:center;background:#0d0c19}
#stage{position:relative;width:min(416px,100vw);height:min(440px,100vh)}
</style>
<main id="stage">${read('HTML.html')}</main><script>window.femurPreview=true;
${read('JS.js')}
const art=${JSON.stringify(imgs)}
const send=(listener,event)=>window.dispatchEvent(new CustomEvent('onEventReceived',{detail:{listener,event}}))
function badge(type){
 const marks={moderator:['#04ad66','M2 14 6 10 4 8 5 7 7 8 12 2H15V5L9 10 10 12 9 13 7 11 4 15Z'],vip:['#ed238c','M2 6 5 3H11L14 6 8 13Z'],broadcaster:['#ed3044','M2 4 6 7 8 3 10 7 14 4 12 12H4Z']}
 if(!marks[type])return {type,url:art[0]}
 const [color,path]=marks[type]
 return {type,url:'data:image/svg+xml;base64,'+btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect width="16" height="16" rx="3" fill="'+color+'"/><path d="'+path+'" fill="white"/></svg>')}
}
function msg(displayName,text,role,emote){
 const badges=role?[badge(role)]:[];if(role==='moderator'||role==='vip')badges.push(badge('subscriber'))
 const emotes=emote?[{name:'Femo',start:text.indexOf('Femo'),end:text.indexOf('Femo')+3,url:art[emote]}]:[]
 send('message',{data:{displayName,text,badges,emotes}})
}
function group(n){
 const names=['Amor','Crac','Femo','Toxo'].slice(0,n)
 let start=0
 const emotes=names.map((name,i)=>{
 const em={name,start,end:start+name.length-1,url:art[[2,3,1,4][i]]}
 start+=name.length+1
 return em
 })
 send('message',{displayName:['','Guay','Thenees','Vau','Paula'][n],text:names.join(' '),badges:[badge('subscriber')],emotes})
}
const events={
 '1 emote':()=>group(1),'2 emotes':()=>group(2),'3 emotes':()=>group(3),'4 emotes':()=>group(4),
 'Emoji único':()=>msg('Bluezin','😍','vip'),'Par de emojis':()=>msg('Vau','🔥👏🏽','subscriber'),
 'Mensagem':()=>msg('Thenees','Quem vai de !cass hoje? Femo','moderator',1),
 'Seguidor':()=>send('follower-latest',{name:'Bluezin'}),
 'Novo sub':()=>send('subscriber-latest',{name:'Guay',amount:1}),
 'Renovação':()=>send('subscriber-latest',{name:'JoaoDeBarco',amount:12}),
 'Subgift':()=>send('subscriber-latest',{gifted:true,sender:'Paula',name:'Vau'}),
 'Pacote de subs':()=>send('subscriber-latest',{bulkGifted:true,sender:'Blackzera',amount:6}),
 'Bits':()=>send('cheer-latest',{name:'Patonyyy',amount:500}),
 'Raid':()=>send('raid-latest',{name:'Ferrrrzoka',amount:42}),
 'Doação':()=>send('tip-latest',{name:'Riokão',amount:20}),
 'Limpar':()=>document.querySelectorAll('#feed,.trail').forEach(x=>x.replaceChildren())
}
const setMotion=floating=>window.dispatchEvent(new CustomEvent('onWidgetLoad',{detail:{fieldData:{floating,chatFont:new URLSearchParams(location.search).get('fonte')||'Onest'}}}))
setMotion(false)
events.Mensagem()
msg('JoaoDeBarco','Hoje sai o 20, confia!','vip')
events.Seguidor()
msg('victoria_na_derrota_','Bem-vindo, @Bluezin! Femo','subscriber',2)
group(3)
events.Raid()
msg('femo0','Salve, galera da raid! Femo','broadcaster',1)
setMotion(true)
const loop=[()=>msg('StreamElements','Thenees puxou a alavanca e saiu >| femo0Amimir | femo0Tabaquin | DinoDance |<'),()=>msg('RRioki','RiokiJoia WAJAJA ffzCursed'),()=>group(1),events.Mensagem,events.Bits,()=>group(2),events['Novo sub'],()=>msg('Paula','Que live boa! Femo','subscriber',2),events['Pacote de subs'],()=>group(4),events.Raid,()=>msg('Guay','Bora, @Thenees!','vip'),events.Seguidor,()=>group(3),events.Subgift,events['Par de emojis'],events['Renovação']]
let step=0
function next(){if(!document.hidden)loop[step++%loop.length]()}
next()
setInterval(next,2400)
document.addEventListener('visibilitychange',next)
</script>`
fs.writeFileSync(__dirname+'/Previa.html',page)

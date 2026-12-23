const http=require('node:http'),fs=require('node:fs'),{randomInt:r}=require('node:crypto')
process.chdir(__dirname)
function loadGame(name,live){
 const store=require('./storage.cjs')(__dirname,name)
 const game=require('./public/game.js')(store.read,store.write,r,live)
 game.save()
 return game
}
let game,live,chat,icons,pix
const activity=[]
let overlayTest=null
function report(name,text){
 const item={time:Date.now(),name,text}
 activity.unshift(item);activity.length=Math.min(20,activity.length)
 fs.appendFileSync('Dados/cassino-'+new Date().toISOString().slice(0,10)+'.jsonl',JSON.stringify(item)+'\n')
}
if(process.send)process.on('disconnect',()=>process.exit(0))
const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 try{
 const url=req.url.split('?')[0],now=Date.now()
 if(['/', '/app.js','/Onest.ttf','/admin.js','/twitch.js','/broadcast.js','/dice.js','/style.css','/game.js','/capa.png','/entrada.png',...icons.map(i=>'/'+i)].includes(url)){
 const path=url==='/'?'index.html':url.slice(1)
 res.setHeader('Content-Type',path.endsWith('ttf')?'font/ttf':path.endsWith('png')?'image/png':'text/'+(path.endsWith('js')?'javascript':path.split('.').pop())+'; charset=utf-8')
 return res.end(fs.readFileSync('public/'+path))
 }
 res.setHeader('Content-Type','application/json')
 if(url==='/play'&&req.method==='POST'&&req.headers['content-type']==='application/json'){
 let body='';for await(const chunk of req){body+=chunk;if(body.length>1024)throw Error()}
 game.state(Date.now());return res.end(JSON.stringify(game.play(JSON.parse(body),Date.now())))
 }
 if(url==='/participant'&&req.method==='POST'&&req.headers.host==='127.0.0.1:4174'&&req.headers.origin==='http://127.0.0.1:4174'&&req.headers['content-type']==='application/json'){
 let body='';for await(const chunk of req){body+=chunk;if(body.length>2048)throw Error()}
 try{live.editParticipant(JSON.parse(body),Date.now(),'Painel local');return res.end('{"ok":true}')}
 catch(e){res.writeHead(409);return res.end(JSON.stringify({error:e.message}))}
 }
 if(url==='/overlay-test'&&req.method==='POST'&&req.headers.host==='127.0.0.1:4174'&&req.headers.origin==='http://127.0.0.1:4174'&&req.headers['content-type']==='application/json'){
 let body='';for await(const chunk of req){body+=chunk;if(body.length>512)throw Error()}
 const {target,sides,duration}=JSON.parse(body)
 if(target&&!['alerta','resumo','geral','ranking'].includes(target))throw Error()
 if(target==='alerta'&&live.state(now).event){res.writeHead(409);return res.end('{}')}
 overlayTest=target?{target,sides,duration,start:now}:null
 return res.end('{"ok":true}')
 }
 if(url==='/live')return res.end(JSON.stringify({...live.state(now),test:overlayTest&&now-overlayTest.start<46000?{...overlayTest,age:now-overlayTest.start}:null,picks:live.snapshot().picks,log:live.snapshot().log,connected:chat.connected,pix:pix.state,activity}))
 if(url!=='/state')throw Error()
 res.end(JSON.stringify(game.state(now)))
 }catch{res.writeHead(400);res.end('{}')}
}).listen(4174,'127.0.0.1',()=>{
 game=loadGame('simulacao',false)
 live=loadGame('ranking',true)
 icons=game.state(Date.now()).icons
 if(fs.existsSync('Dados/local.env'))process.loadEnvFile('Dados/local.env')
 const award=(event,now)=>{
 live.state(now)
 live.play({...event,flash:Date.parse(process.env.RELAMPAGO_ATE)>now},now)
 }
 const recover=receive=>{
 const path='Dados/transicao.jsonl'
 if(!fs.existsSync(path))return
 for(const raw of fs.readFileSync(path,'utf8').split('\n')){
 if(!raw.trim())continue
 const item=JSON.parse(raw)
 if(Date.now()-item.time<300000)receive(item.line,item.time)
 }
 fs.renameSync(path,'Dados/transicao-'+Date.now()+'.jsonl')
 }
 chat=require('./twitch.cjs').connect(award,live.command,report,recover,undefined,live.identify)
 pix=require('./livepix.cjs').connect(award)
 setInterval(()=>{live.state(Date.now());game.state(Date.now())},250)
})







server.on('error',e=>{if(e.code==='EADDRINUSE')process.exit(98);throw e})

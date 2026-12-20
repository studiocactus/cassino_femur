const http=require('node:http'),fs=require('node:fs'),{randomInt:r}=require('node:crypto')
process.chdir(__dirname)
function loadGame(name,live){
 const store=require('./storage.cjs')(__dirname,name)
 const game=require('./public/game.js')(store.read,store.write,r,live)
 game.save()
 return game
}
let game,live,chat,icons
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 try{
 const url=req.url.split('?')[0],now=Date.now()
 if(['/', '/app.js','/dice.js','/style.css','/game.js','/capa.png',...icons.map(i=>'/'+i)].includes(url)){
 const path=url==='/'?'index.html':url.slice(1)
 res.setHeader('Content-Type',path.endsWith('png')?'image/png':'text/'+(path.endsWith('js')?'javascript':path.split('.').pop())+'; charset=utf-8')
 return res.end(fs.readFileSync('public/'+path))
 }
 res.setHeader('Content-Type','application/json')
 if(url==='/play'&&req.method==='POST'&&req.headers['content-type']==='application/json'){
 let body='';for await(const chunk of req){body+=chunk;if(body.length>1024)throw Error()}
 game.state(Date.now());return res.end(JSON.stringify(game.play(JSON.parse(body),Date.now())))
 }
 if(url==='/live')return res.end(JSON.stringify({...live.state(now),connected:chat.connected}))
 if(url!=='/state')throw Error()
 res.end(JSON.stringify(game.state(now)))
 }catch{res.writeHead(400);res.end('{}')}
}).listen(4174,'127.0.0.1',()=>{
 game=loadGame('simulacao',false)
 live=loadGame('ranking',true)
 icons=game.state(Date.now()).icons
 chat=require('./twitch.cjs').connect((event,now)=>{live.state(now);live.play(event,now)})
 setInterval(()=>{live.state(Date.now());game.state(Date.now())},250)
})





const fs=require('node:fs')
const read=f=>fs.readFileSync('public/'+f,'utf8')
const image=f=>'data:image/png;base64,'+fs.readFileSync('public/'+f).toString('base64')
const images=Object.fromEntries([0,1,2,3,4].map(i=>['art/'+i+'.png',image('art/'+i+'.png')]))
const initial=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2],'utf8')):null
const html=read('index.html').replace('src="art/0.png"','src="'+images['art/0.png']+'"')
 .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css').replace('url(entrada.png)','url('+image('entrada.png')+')').replace('url(Onest.ttf)','url(data:font/ttf;base64,'+fs.readFileSync('public/Onest.ttf').toString('base64')+')').replaceAll('url(capa.png)','url('+image('capa.png')+')')+'</style><script>window.images='+JSON.stringify(images)+';window.initialRanking='+JSON.stringify(initial).replaceAll('<','\\u003c')+'</script>')
 .replace(/<script src="(.+?)"><\/script>/g,(_,file)=>'<script>\n'+read(file)+'\n</script>')
fs.writeFileSync('Cassino-Femur.html',html)

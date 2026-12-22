const fs=require('node:fs'),path=require('node:path')
function atomic(file,data){
 fs.writeFileSync(file+'.tmp',data,{flush:true})
 fs.renameSync(file+'.tmp',file)
}
module.exports=function storage(root,name){
 const dir=path.join(root,'Dados'),backup=path.join(dir,'Backup')
 fs.mkdirSync(backup,{recursive:true})
 const file=path.join(dir,name+'.json'),legacy=path.join(root,name+'.json')
 const copy=path.join(backup,name+'.json')
 function valid(data){
 const d=JSON.parse(data)
 if(!d||!/^\d{4}-\d\d$/.test(d.month)||!['players','history','queue'].every(k=>Array.isArray(d[k]))||!d.cool)throw Error('Dados inválidos')
 return d
 }
 function read(){
 if(!fs.existsSync(file)&&!fs.existsSync(copy)&&fs.existsSync(legacy)){
 const data=fs.readFileSync(legacy,'utf8')
 valid(data);atomic(file,data)
 }
 if(!fs.existsSync(file)&&!fs.existsSync(copy))return null
 try{
 const data=fs.readFileSync(file,'utf8')
 valid(data);return data
 }catch(err){
 if(!fs.existsSync(copy))throw err
 const data=fs.readFileSync(copy,'utf8')
 valid(data)
 if(fs.existsSync(file))fs.copyFileSync(file,file+'.danificado-'+Date.now())
 atomic(file,data)
 return data
 }
 }
 function write(data,month){
 const d=valid(data),json=JSON.stringify(d,null,2)
 const base=path.join(dir,month?name+'-'+month:name)
 if(!month)atomic(copy,fs.existsSync(file)?fs.readFileSync(file):json)
 atomic(base+'.json',json)
 if(name==='ranking'){
 const lines=d.players.map(({name,score},i)=>(i+1)+'. '+name+' - '+String(score).replace('.',',')+' pts')
 atomic(base+'.txt',['Cassino Femur | '+d.month,...lines].join('\r\n'))
 }
 }
 return {read,write}
}

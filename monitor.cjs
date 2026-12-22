const {fork}=require('node:child_process')
const fs=require('node:fs')
process.chdir(__dirname)
fs.mkdirSync('Dados',{recursive:true})
function launch(){
 const log=fs.openSync('Dados/servico.log','a')
 const child=fork('./server.cjs',[],{stdio:['ignore',log,log,'ipc'],windowsHide:true})
 fs.closeSync(log)
 child.once('exit',(code,signal)=>{
 if(code===0||code===98)return process.exit()
 fs.appendFileSync('Dados/servico.log',new Date().toISOString()+' reiniciando '+code+' '+signal+'\n')
 setTimeout(launch,3000)
 })
}
launch()

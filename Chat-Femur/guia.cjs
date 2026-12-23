const fs=require('fs')
const files=Object.fromEntries(['HTML.html','CSS.css','JS.js','Fields.json','Data.json'].map(file=>[file.split('.')[0],fs.readFileSync(file,'utf8').trim()]))
JSON.parse(files.Fields)
fs.writeFileSync('Instalar.html',`<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Femo0 • Instalar chat</title>
<style>
body{background:#0c0b19;color:#eeeefa;font:17px/1.55 system-ui;max-width:660px;margin:7vh auto;padding:22px}small,a{color:#78f5ff}small{font-weight:bold;letter-spacing:2px}h1{font-size:36px;margin:8px 0}p{color:#ccccde}button{cursor:pointer;font:bold 16px system-ui;background:#282442;color:white;border:1px solid #7366ac;padding:14px;border-radius:9px}button:hover{background:#4d407e}button.done{border-color:#67ffce;color:#67ffce}div{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}textarea{width:100%;height:110px}strong{color:white}
</style><small>Femo0 &nbsp; / &nbsp; CHAT</small><h1>Instalar no StreamElements</h1>
<p>1. Abra <a href="https://streamelements.com/dashboard/overlays" target="_blank" rel="noopener">Meus overlays</a> na sua conta. Edite uma cópia da cena e adicione um <strong>Custom Widget</strong>. Clique em <strong>Open Editor</strong>.</p>
<p>2. Clique em um botão abaixo e cole o conteúdo na aba de mesmo nome, substituindo o exemplo. Cole HTML, CSS, JS e Fields. Em uma instalação nova, cole também <strong>Data</strong> para iniciar com o tema Femo0. Se já personalizou, guarde uma cópia de Data antes de substituir os valores.</p>
<div></div><p role="status"></p><textarea hidden readonly></textarea>
<p>3. Salve e ajuste o chat à moldura. Comece com 416 × 440 px. No painel do widget, escolha a fonte em <strong>Fonte do chat · Google Fonts</strong> (padrão Onest), ajuste o espaçamento vertical e ative ou desative os efeitos de emojis e eventos separadamente. Use <strong>Simular conversa</strong> no grupo 01. Para áudio, ative os sons no grupo 08 e escolha um arquivo na biblioteca de cada evento.</p>
<p>4. Oculte o chat antigo e salve a cena. Se preferir copiar manualmente, os cinco arquivos também estão no ZIP.</p>
<script>
const files=${JSON.stringify(files).replaceAll('<','\\u003c')}
const statusBox=document.querySelector('[role=status]'),area=document.querySelector('textarea')
for(const [key,code] of Object.entries(files)){
 const btn=document.createElement('button')
 btn.textContent='Copiar '+key
 btn.onclick=async()=>{
 area.hidden=true
 try{await navigator.clipboard.writeText(code);btn.className='done';statusBox.textContent=key+' copiado. Cole na aba '+key+' do StreamElements.'}
 catch{area.hidden=false;area.value=code;area.select();statusBox.textContent='Pressione Ctrl+C e cole na aba '+key+'.'}
 }
 document.querySelector('div').append(btn)
}
</script></html>`)

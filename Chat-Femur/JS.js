(()=>{
const root=document.getElementById('fchat'),feed=document.getElementById('feed')
let options={},currency='BRL'
const palette=['#51edff','#ff91da','#ffe47b','#bca1ff','#89f5b3','#ffae80']
const paths={
 heart:'M12 21 3 12C-3 4 7-1 12 6 17-1 27 4 21 12Z',
 star:'M12 1 15 8 23 9 17 15 19 23 12 19 5 23 7 15 1 9 9 8Z',
 gift:'M2 7H6C1 1 9-2 12 5 15-2 23 1 18 7H22V11H13V7H11V11H2ZM3 13H11V22H3ZM13 13H21V22H13ZM10 7Q6 1 7 5L8 7ZM14 7Q18 1 17 5L16 7Z',
 gem:'M12 1 22 14 12 10 2 14ZM2 16 12 12 22 16 12 23Z',
 bolt:'M11 1H22L14 10H21L5 24 10 14H3Z',
 crown:'M1 5 7 10 12 2 17 10 23 5 20 18H4ZM4 20H20V22H4Z'
}
function node(parent,tag,cls,text){
 const el=document.createElement(tag)
 if(cls)el.className=cls
 if(text!=null)el.textContent=text
 parent.append(el);return el
}
function picture(parent,url,cls,alt){
 if(!/^https:\/\//i.test(url)&&!(window.femurPreview&&/^data:image\/(png|svg\+xml);base64,/.test(url)))return false
 const img=node(parent,'img',cls)
 img.onload=trim;img.alt=alt;img.onerror=()=>img.replaceWith(document.createTextNode(cls==='emote'?alt:''));img.src=url
 return true
}
function trim(){
 if(!feed.clientHeight)return
 const gap=parseFloat(getComputedStyle(feed).rowGap)||0
 let used=-gap
 for(const row of [...feed.children].reverse()){
 used+=row.getBoundingClientRect().height+gap
 if(used>feed.clientHeight+1&&row!==feed.lastChild)row.remove()
 }
}
new ResizeObserver(trim).observe(feed)
function finish(row){
 if(row.getBoundingClientRect().height>feed.clientHeight){row.style.maxHeight=feed.clientHeight+'px';row.style.overflow='hidden'}
 trim()
 if(+options.hideAfter>0)setTimeout(()=>row.remove(),1000*options.hideAfter)
}
const trail=node(root,'div','trail')
trail.setAttribute('aria-hidden','true')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function floatUp(items,n,color){
 const enabled=color?options.eventMotion:options.floating
 if(!items.length||[false,'false',0,'0'].includes(enabled)||reduced.matches)return
 const h=trail.clientHeight,w=trail.clientWidth
 if(!h||!w)return
 const cap=Math.min(16,Math.max(2,Number(options.particles)||9))
 const duration=Math.min(6,Math.max(1,Number(options.seconds)||3))*1000
 for(let i=0;i<n&&trail.childElementCount<cap;i++){
 const item=items[i%items.length],el=node(trail,'div','spark')
 const size=Math.max(21,Math.min(w*.14,parseFloat(getComputedStyle(root).fontSize)*(1.98+Math.random()*.78)))
 el.style.width=el.style.height=size+'px'
 el.style.fontSize=size*.85+'px'
 el.style.setProperty('--tone',color||'#fff')
 if(item.tagName==='IMG'||item.tagName.toLowerCase()==='svg')el.append(item.cloneNode(true))
 else el.textContent=item.textContent
 const phase=Math.random()*6.28,drift=w*(.025+.085*Math.random())
 const frames=Array.from({length:19},(_,j)=>{
 const t=j/18
 const x=-drift+Math.sin(t*8+phase)*w*.034
 const y=size*.6-t*(h+size)
 const scale=.57+.47*Math.sin(Math.PI*t)
 return {transform:'translate3d('+x+'px,'+y+'px,0) rotate('+Math.sin(t*9+phase)*13+'deg) scale('+scale+')',opacity:Math.min(1,t*6,(1-t)*5)*.94}
 })
 const motion=el.animate(frames,{duration:duration*(.86+.23*Math.random()),delay:i*135,easing:'linear'})
 motion.onfinish=motion.oncancel=()=>el.remove()
 }
}


function rich(parent,text){
 for(const token of text.split(/(@\w+|!cass\b)/ig)){
 if(/^(@\w+|!cass)$/i.test(token))node(parent,'mark','',token)
 else parent.append(document.createTextNode(token))
 }
}
const segmenter=new Intl.Segmenter('pt',{granularity:'grapheme'})
function chat(d){
 const text=String(d.text||''),name=d.displayName||d.nick||'Chat'
 if(!text||options.hideCommands&&/^!(?!cass\b)/i.test(text))return
 const row=node(feed,'div','line')
 row.dataset.msg=d.msgId||'';row.dataset.user=d.userId||''
 const badges=Array.isArray(d.badges)?d.badges:[]
 const roles=badges.map(x=>x.type)
 const tone=roles.includes('broadcaster')?'#ffe47b':roles.includes('moderator')?'#6affbd':roles.includes('vip')?'#ff91da':palette[Array.from(name).reduce((h,c)=>h+c.codePointAt(0),0)%palette.length]
 row.style.setProperty('--tone',tone)
 for(const b of badges)picture(row,b.url,'badge',b.description||b.type)
 node(row,'span','nick',name)
 const parts=[],chars=Array.from(text)
 let cursor=0,count=0,only=true
 function plain(str){
 if(!str)return
 const tokens=Array.from(segmenter.segment(str),x=>x.segment)
 for(const t of tokens){
 if(/^\s+$/.test(t))continue
 if(!/\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3|\p{Emoji_Presentation}/u.test(t))only=false
 else count++
 }
 parts.push({str,tokens})
 }
 for(const em of [...(d.emotes||[])].sort((a,b)=>a.start-b.start)){
 let from=Number(em.start),to=Number(em.end)+1
 if(!Number.isInteger(from)||!Number.isInteger(to)||from<cursor||to<=from)continue
 if(em.name&&chars.slice(from,to).join('')!==em.name&&text.slice(from,to)===em.name){
 from=Array.from(text.slice(0,from)).length
 to=from+Array.from(em.name).length
 }
 const raw=chars.slice(from,to).join('')
 if(from<cursor||to>chars.length||(em.name&&em.name!==raw))continue
 plain(chars.slice(cursor,from).join(''))
 parts.push({em,raw});count++;cursor=to
 }
 plain(chars.slice(cursor).join(''))
 const size=only&&count===1?112:only&&count<=3&&count>0?56:28
 row.style.setProperty('--emote',size+'px')
 if(only&&count)row.classList.add('emotes-only')
 for(const part of parts){
 const {em,raw}=part
 if(em){
 const urls=em.urls||{}
 const url=urls[size/28]||urls[4]||urls[2]||urls[1]||em.url
 if(!picture(row,url,'emote',raw))rich(row,raw)
 }else if(only&&count){
 for(const t of part.tokens)if(t.trim())node(row,'span','emoji',t)
 }else rich(row,part.str)
 }
 if(count)floatUp([...row.querySelectorAll('.emote,.emoji')],Math.min(6,count+2))
 finish(row)
}
function banner(icon,color,label,who,value){
 const row=node(feed,'div','event')
 row.style.setProperty('--tone',color)
 row.style.setProperty('--wash','color-mix(in srgb,'+color+' 25%,#100d29)')
 row.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="'+paths[icon]+'"/></svg>'
 const body=node(row,'div')
 node(body,'small','',label);node(body,'b','',who)
 if(value)node(row,'strong','',value)
 floatUp([row.querySelector('svg')],icon==='gift'?6:4,color)
 finish(row)
}
function receive({listener,event:e={}}){
 if(listener==='message')return chat(e.data||e)
 if(listener==='delete-message'||listener==='delete-messages'){
 const one=listener==='delete-message',id=one?e.msgId:e.userId
 for(const row of [...feed.children])if(id&&row.dataset[one?'msg':'user']===String(id))row.remove()
 return
 }
 if(listener==='event:test'||listener==='widget-button'||e.listener==='widget-button'){
 if((e.field||e.data?.field)==='testChat')sample()
 return
 }
 if(options.showEvents===false)return
 const n=Number(e.amount)||1,name=e.name||'Anônimo'
 switch(listener){
 case 'follower-latest':return banner('heart','#ff84cb','NOVO SEGUIDOR',name)
 case 'subscriber-latest':
 if(e.bulkGifted)return banner('gift','#ffd75d','SUBS PARA A COMUNIDADE',e.sender||name,n+'×')
 if(e.isCommunityGift)return
 if(e.gifted)return banner('gift','#ffd75d','SUB DE PRESENTE',(e.sender||'Anônimo')+' → '+name)
 return banner('star','#bc9aff',n>1?'SUB RENOVADO':'NOVO SUB',name,n>1?n+' meses':'')
 case 'raid-latest':return banner('bolt','#55f6ff','RAID NA ÁREA',name,'+'+n)
 case 'cheer-latest':return banner('gem','#79ffc0','BITS',name,n.toLocaleString('pt-BR'))
 case 'tip-latest':return banner('crown','#ffad72','DOAÇÃO',name,new Intl.NumberFormat('pt-BR',{style:'currency',currency}).format(n))
 }
}
function sample(){
 chat({displayName:'Thenees',text:'Bora pro !cass? 🦴'})
 receive({listener:'subscriber-latest',event:{name:'Guay',amount:6}})
 chat({displayName:'JoaoDeBarco',text:'Hoje sai um vinte!'})
 receive({listener:'raid-latest',event:{name:'Blackzera',amount:42}})
}
let currentFont='',fontLink
function applyFont(value){
 const family=String(value||'Onest').trim().replace(/\+/g,' ')
 if(!/^[a-zA-Z0-9 ._-]{1,100}$/.test(family)||currentFont===family)return
 currentFont=family
 root.style.setProperty('--chat-font','"'+family+'"')
 fontLink?.remove()
 const link=document.createElement('link')
 fontLink=link
 link.rel='stylesheet'
 const url='https://fonts.googleapis.com/css2?family='+encodeURIComponent(family).replace(/%20/g,'+')
 link.onload=async()=>{
 if(link!==fontLink)return
 try{await Promise.all([400,700].map(weight=>document.fonts.load(weight+' 16px "'+family+'"')))}catch{}
 requestAnimationFrame(trim)
 }
 link.onerror=()=>{
 if(link!==fontLink)return
 link.onerror=null
 link.href=url+'&display=swap'
 }
 link.href=url+(family==='Onest'?':wght@400..900':':wght@400;700')+'&display=swap'
 document.head.append(link)
}
window.addEventListener('onWidgetLoad',({detail})=>{
 options=detail.fieldData||{}
 applyFont(options.chatFont)
 root.style.setProperty('--size',(+options.fontSize||15)+'px')
 root.style.setProperty('--spacing',Math.min(32,Math.max(0,Number(options.spacing??8)))+'px')
 trim()
 if(/^[A-Z]{3}$/.test(detail.currency?.code))currency=detail.currency.code
})
window.addEventListener('onEventReceived',e=>receive(e.detail))
})()





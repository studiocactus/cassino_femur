(()=>{
const root=document.getElementById('fchat'),feed=document.getElementById('feed')
const defaults={"widthPct":100,"heightPct":100,"anchor":"left","direction":"bottom","limit":30,"spacing":8,"insetPx":0,"hideAfter":0,"chatFont":"Onest","fontSize":15,"weight":"500","leading":135,"ink":"#faf9ff","mention":"#a2faff","mentionBg":"#44316d","shadow":true,"names":true,"badges":true,"badgeSize":108,"nameWeight":"800","nameMode":"role","fixed":"#51edff","broadcaster":"#ffe47b","moderator":"#6affbd","vip":"#ff91da","subscriber":"#bca1ff","surface":"gradient","base":"#0a0b20","end":"#110d26","opacity":94,"radius":7,"stripe":3,"padX":10,"padY":4,"enter":"rise","enterMs":280,"leave":"fade","leaveMs":280,"large":112,"medium":56,"small":28,"floating":true,"eventMotion":true,"particles":9,"seconds":3,"messages":true,"hideCommands":false,"blocked":"","showEvents":true,"icons":true,"eventBg":"#14112b","eventInk":"#faf9ff","eventOpacity":100,"eventRadius":8,"eventBorder":1,"eventSize":100,"audio":false,"volume":65,"followOn":true,"followLabel":"NOVO SEGUIDOR","followColor":"#ff84cb","followSound":"","followVolume":100,"subOn":true,"subLabel":"NOVO SUB","subColor":"#bc9aff","subSound":"","subVolume":100,"renewOn":true,"renewLabel":"SUB RENOVADO","renewColor":"#bc9aff","renewSound":"","renewVolume":100,"giftOn":true,"giftLabel":"SUB DE PRESENTE","giftColor":"#ffd75d","giftSound":"","giftVolume":100,"bulkOn":true,"bulkLabel":"SUBS PARA A COMUNIDADE","bulkColor":"#ffd75d","bulkMin":0,"bulkSound":"","bulkVolume":100,"bitsOn":true,"bitsLabel":"BITS","bitsColor":"#79ffc0","bitsMin":0,"bitsSound":"","bitsVolume":100,"raidOn":true,"raidLabel":"RAID NA ÁREA","raidColor":"#55f6ff","raidMin":0,"raidSound":"","raidVolume":100,"tipOn":true,"tipLabel":"DOAÇÃO","tipColor":"#ffad72","tipCurrency":"BRL","tipMin":0,"tipSound":"","tipVolume":100}
let options={...defaults},currency='BRL'
const motions={fade:'none',rise:'translateY(16px)',left:'translateX(-50px)',right:'translateX(50px)',pop:'scale(.75)'}
function motion(row,exit){
 const key=exit?'leave':'enter',transform=motions[options[key]]
 if(!transform||reduced.matches)return
 const frames=[{opacity:0,transform},{opacity:1,transform:'none'}]
 return row.animate(exit?frames.reverse():frames,{duration:+options[key+'Ms'],easing:exit?'ease-in':'ease-out'})
}
function dismiss(row){
 if(!row.isConnected||row.dataset.leaving)return
 clearTimeout(row.timer)
 const anim=motion(row,true)
 if(!anim)return row.remove()
 row.dataset.leaving='1'
 anim.onfinish=()=>row.remove()
}
function configure(data){
 options={...defaults}
 for(const [k,v] of Object.entries(data)){
 if(v==null)continue
 options[k]=typeof defaults[k]==='boolean'?[true,'true',1,'1'].includes(v):v
 }
 const o=options,s=root.style
 const mix=(c,n)=>'color-mix(in srgb,'+c+' '+n+'%,transparent)'
 const bg=mix(o.base,o.opacity)
 s.width=o.widthPct+'%';s.height=o.heightPct+'%'
 s.marginLeft=o.anchor==='left'?'0':'auto'
 s.marginRight=o.anchor==='right'?'0':'auto'
 s.marginTop=o.direction==='top'?'0':'auto'
 s.padding=o.insetPx+'px'
 feed.style.flexDirection=o.direction==='top'?'column-reverse':'column'
 s.fontWeight=o.weight;s.lineHeight=o.leading/100;s.color=o.ink
 s.setProperty('--block',o.surface==='none'?'transparent':o.surface==='solid'?bg:'linear-gradient(95deg,'+bg+','+mix(o.end,o.opacity*.45)+')')
 for(const k of ['spacing','radius','stripe','padX','padY','eventRadius','eventBorder'])s.setProperty('--'+k,o[k]+'px')
 for(const k of ['mention','mentionBg','nameWeight','eventInk'])s.setProperty('--'+k,o[k])
 s.setProperty('--eventBg',mix(o.eventBg,o.eventOpacity))
 s.setProperty('--badgeSize',o.badgeSize/100+'em')
 s.setProperty('--eventSize',o.eventSize+'%')
 s.setProperty('--shadow',o.shadow?'0 1px 2px #000':'none')
}
const tests={
 follow:['follower-latest',{}],sub:['subscriber-latest',{}],renew:['subscriber-latest',{amount:6}],
 gift:['subscriber-latest',{gifted:true,sender:'Paula'}],bulk:['subscriber-latest',{bulkGifted:true,amount:10}],
 bits:['cheer-latest',{amount:500}],raid:['raid-latest',{amount:42}],tip:['tip-latest',{amount:20}]
}
function playSound(key){
 const url=options[key+'Sound']
 if(!options.audio||!/^https:\/\//i.test(url))return
 const sound=new Audio(url)
 sound.volume=Math.min(1,Math.max(0,options.volume*options[key+'Volume']/10000))
 sound.play().catch(()=>console.warn('Som indisponível',key))
}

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
const unavailable='data:image/png;base64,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'
function picture(parent,url,cls,alt){
 const sources=(Array.isArray(url)?url:[url]).filter(x=>typeof x==='string'&&(x.startsWith('https://')||window.femurPreview&&/^data:image\/(png|svg\+xml);base64,/.test(x)))
 if(!sources.length&&cls!=='emote')return false
 const img=node(parent,'img',cls)
 img.alt='';img.setAttribute('aria-label',alt||'')
 img.onload=trim
 const attempt=()=>{
 if(sources.length){img.src=sources.shift();return}
 if(cls!=='emote'){img.remove();return}
 img.onerror=null
 img.dataset.unavailable=alt
 img.src=unavailable
 }
 img.onerror=attempt
 attempt()
 return true
}
function trim(){
 if(!feed.clientHeight)return
 const gap=parseFloat(getComputedStyle(feed).rowGap)||0
 let used=-gap,total=0
 for(const row of [...feed.children].reverse()){
 if(row.dataset.leaving)continue
 total++;used+=row.offsetHeight+gap
 if((total>options.limit||used>feed.clientHeight+1)&&row!==feed.lastChild)dismiss(row)
 }
}
new ResizeObserver(trim).observe(feed)
function finish(row){
 if(row.getBoundingClientRect().height>feed.clientHeight){row.style.maxHeight=feed.clientHeight+'px';row.style.overflow='hidden'}
 trim()
 motion(row,false)
 if(+options.hideAfter>0)row.timer=setTimeout(()=>dismiss(row),1000*options.hideAfter)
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
 if(item.tagName==='IMG'){
 const clone=item.cloneNode(true)
 clone.onerror=()=>el.remove()
 el.append(clone)
 }else if(item.tagName.toLowerCase()==='svg')el.append(item.cloneNode(true))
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


const catalog=new Map()
function register(entries){
 for(const [name,type,id,animated] of entries){
 if(name&&/^[\w-]+$/.test(id))catalog.set(name,{name,type,id,animated})
 }
}
register([["SteerR","7tv","01FHPDFPMG000DWASEV07BSCYM"],["gachiGASM","7tv","01FAKVAFMR0002EV4FV3363QF2"],["BasedGod","7tv","01GF45RANR000BJ4F8N4T65B56"],["FeelsDankMan","7tv","01GCVYQFF00002V2TK95VWTGZJ"],["GuitarTime","7tv","01GFB08JM800048HXB8RN3PMP7"],["WAYTOODANK","7tv","01F6SNN2NG00084KDG590K6YRK"],["PartyParrot","7tv","01FKXHN0JR0008TM5NY9QEGD84"],["AYAYA","7tv","01FA841T9R000F2KCFA5ASYWAG"],["RoxyPotato","7tv","01GF404SJ00003T6Y8KR7ZM4MK"],["Stare","7tv","01GG6EVR5R000B459ANBH4M6FV"],["ppL","7tv","01GGAMJWSG0001NC1SF5SDCFW9"],["FeelsWeirdMan","7tv","01GGAKCS280008AF0TWTNXK2SH"],["RebeccaBlack","7tv","01GGAKN5M000098X2GFGCJZ597"],["AlienDance","7tv","01GGA4YJ1R000BT5S1SGB5R6SH"],["ApuApustaja","7tv","01GGADZG4R000CAJR0D0T9BH4T"],["peepoHappy","7tv","01GCW60HF80003A7ECGBKF859Y"],["TeaTime","7tv","01G9AGGDRG0006S00GNJ9A7QGV"],["nymnCorn","7tv","01GG9WP44G000FWPXTYK1WDBBX"],["Gayge","7tv","01GFTWJ7KG00022FWD35EPD4HV"],["RareParrot","7tv","01GGD25D78000E68Y0SMG8N3NP"],["reckH","7tv","01GGDBRS58000860W7SB7T2V97"],["FeelsOkayMan","7tv","01GGDZV0XG0001ENW3ENFENBF2"],["EZ","7tv","01GCVYNF0G000D8RDSXFWM2E0J"],["Clap","7tv","01GHE0JD4G000AV9TSJ0TJ6D67"],["Clap2","7tv","01GHE0M4SR00034HG5MZR2X7BV"],["NogTime","7tv","01GGDACQ08000FBB7GE29WW7TH"],["FeelsStrongMan","7tv","01FM1BBX9R0004X8QJ9S80KVB7"],["PianoTime","7tv","01GHHBXA4800011SVJZ1B014HF"],["forsenPls","7tv","01HG96VEBG000ATKRE5Q3CJMDE"],["(7TV)","7tv","01GGD3K71G0004EJF7M2PNQQJJ"],["PETPET","7tv","01HFZ67YMR000DHPKFNKZQA9FD"],["CookieTime","7tv","01GGDQVTX0000EN77774EBYXYP"],["PepePls","7tv","01HEGSR5HR0006REJ2K5EANG13"],["peepoPls","7tv","01HEB5S9C0000CZHS2ZR11AF3Z"],["BillyApprove","7tv","01GJMSXETR000B7KWN3FNPZGDK"],["SnowTime","7tv","01GHV49NXG00005FMK0N2AHBQM"],["gachiBASS","7tv","01GJ2V6YQR0003D82R4NK44ZSA"],["BibleThump","7tv","01JDPVJQV0FSGYTB7TRRHW9HTZ"],["nanaAYAYA","7tv","01JDPY755RN8B56VVECR9213J8"],["sevenTV","7tv","01JDPVG2J5ASWJ89GZWSMAM9BF"],["aceStare","7tv","01KB0GW16Z65FFJZ6FJD1RW4ZH"],["glorp","7tv","01JBHV8XW010J41MMEJ0HEVXGE"],["peepoSad","7tv","01KBFPZS043H70H5DQ7W1PA6XQ"],["7Cinema","7tv","01M7E6AF64KKE728WCMJQ8M9R1"],["xdx","7tv","01M6CBXQYS7YZ9DSBPC9RXQ6MR"],[":tf:","bttv","54fa8f1401e468494b85b537"],["CiGrip","bttv","54fa8fce01e468494b85b53c"],["DatSauce","bttv","54fa903b01e468494b85b53f"],["ForeverAlone","bttv","54fa909b01e468494b85b542"],["GabeN","bttv","54fa90ba01e468494b85b543"],["HailHelix","bttv","54fa90f201e468494b85b545"],["ShoopDaWhoop","bttv","54fa932201e468494b85b555"],["M&Mjc","bttv","54fab45f633595ca4c713abc"],["bttvNice","bttv","54fab7d2633595ca4c713abf"],["TwaT","bttv","54fa935601e468494b85b557"],["WatChuSay","bttv","54fa99b601e468494b85b55d"],["tehPoleCat","bttv","566ca11a65dbbdab32ec0558"],["AngelThump","bttv","566ca1a365dbbdab32ec055b"],["TaxiBro","bttv","54fbefeb01abde735115de5b"],["BroBalt","bttv","54fbf00a01abde735115de5c"],["CandianRage","bttv","54fbf09c01abde735115de61"],["D:","bttv","55028cd2135896936880fdd7"],["VisLaud","bttv","550352766f86a5b26c281ba2"],["KaRappa","bttv","550b344bff8ecee922d2a3c1"],["FishMoley","bttv","566ca00f65dbbdab32ec0544"],["Hhhehehe","bttv","566ca02865dbbdab32ec0547"],["KKona","bttv","566ca04265dbbdab32ec054a"],["PoleDoge","bttv","566ca09365dbbdab32ec0555"],["sosGame","bttv","553b48a21f145f087fc15ca6"],["CruW","bttv","55471c2789d53f2d12781713"],["RarePepe","bttv","555015b77676617e17dd2e8e"],["haHAA","bttv","555981336ba1901877765555"],["FeelsBirthdayMan","bttv","55b6524154eefd53777b2580"],["RonSmug","bttv","55f324c47f08be9f0a63cce0"],["KappaCool","bttv","560577560874de34757d2dc0"],["FeelsBadMan","bttv","566c9fc265dbbdab32ec053b"],["bUrself","bttv","566c9f3b65dbbdab32ec052e"],["ConcernDoge","bttv","566c9f6365dbbdab32ec0532"],["FeelsGoodMan","bttv","566c9fde65dbbdab32ec053e"],["FireSpeed","bttv","566c9ff365dbbdab32ec0541"],["NaM","bttv","566ca06065dbbdab32ec054e"],["SourPls","bttv","566ca38765dbbdab32ec0560"],["FeelsSnowMan","bttv","566dde0e65dbbdab32ec068f"],["FeelsSnowyMan","bttv","566decae65dbbdab32ec0699"],["LuL","bttv","567b00c61ddbe1786688a633"],["SaltyCorn","bttv","56901914991f200c34ffa656"],["monkaS","bttv","56e9f494fff3cc5c35e5287e"],["VapeNation","bttv","56f5be00d48006ba34f530a4"],["ariW","bttv","56fa09f18eff3b595e93ac26"],["notsquishY","bttv","5709ab688eff3b595e93c595"],["FeelsAmazingMan","bttv","5733ff12e72c3c0814233e20"],["DuckerZ","bttv","573d38b50ffbf6cc5cc38dc9"],["FeelsPumpkinMan","bttv","580e438942170bfd57189866"],["SqShy","bttv","59cf182fcbe2693d59d7bf46"],["Wowee","bttv","58d2e73058d8950a875ad027"],["WubTF","bttv","5dc36a8db537d747e37ac187"],["cvR","bttv","5e76d2ab8c0f5c3723a9a87d"],["cvL","bttv","5e76d2d2d112fc372574d222"],["cvHazmat","bttv","5e76d338d6581c3724c0f0b2"],["cvMask","bttv","5e76d399d6581c3724c0f0b8"],["DogChamp","bttv","5ffdf28dc96152314ad63960"],["c!","bttv","6468f7acaee1f7f47567708e"],["h!","bttv","6468f845aee1f7f47567709b"],["l!","bttv","6468f869aee1f7f4756770a8"],["r!","bttv","6468f883aee1f7f4756770b5"],["v!","bttv","6468f89caee1f7f4756770c2"],["z!","bttv","6468f8d1aee1f7f4756770cf"],["w!","bttv","64e3b31920cb0d25d950a9f9"],["p!","bttv","65cbe7dbaed093b2eaf87c65"],["s!","bttv","662953eeea369c0ece39eb93"],["ZrehplaR","ffz","9",false],["YooHoo","ffz","6",false],["ManChicken","ffz","4",false],["BeanieHipster","ffz","3",false],["CatBag","ffz","25927",false],["ZreknarF","ffz","27081",false],["LilZ","ffz","28136",false],["ZliL","ffz","28138",false],["LaterSooner","ffz","149346",false],["BORT","ffz","142673",false],["BibleThump","ffz","757384",false],["ffzW","ffz","723890",false],["ffzX","ffz","720508",false],["ffzY","ffz","720509",false],["ffzCursed","ffz","720729",false],["PaoBanana","7tv","01H56FWFQG0001KZFCFR2TRNPW"],["BUSSERS","7tv","01GAM9C110000D2Y1HG0HWYBB0"],["vaitomando","7tv","01JXXDV1YDMJB86090V30DPJZY"],["anotado","7tv","01GGKTPDQR000DQKCJFXQTB73N"],["pantsGrab","7tv","01G1F7D2Y80007V6BGFK48PV7K"],["NOOO","7tv","01F6MKTFTG0009C9ZSNZTFV2ZF"],["OOOO","7tv","01FAT85DER000C0Z8TR69W70Z2"],["WAJAJA","7tv","01GYREQH3G00014254X4ET60D9"],["EuSemEntenderPorraNenhuma","7tv","01HADZCHKR000CK4GBCA21BE2T"],["Cheergi","7tv","01G6RGHK980004RPYH3C4AN7SV"],["bonkCatMiope","7tv","01F6Q2AHJ8000A6S4F82DDK5JS"],["MLADY","7tv","01F6PYVPP80005CV1Y3Z4X4V4K"],["PEDRADA","7tv","01G0B335DG000B1QY5NTR41DSM"],["OVAL","7tv","01KQZ5QQK76Y3HVR008DXTKEWG"],["KEKW","7tv","01F61B1440000991F7SWQNMVX7"],["HYPERSALAMI","7tv","01F71X06MG000F7ZM31E7SWXW6"],["Sadge","7tv","01FER5EZD80005F8W3D6FPGFR8"],["FLASHBANG","7tv","01F7CTADRG000351ERP2WA0ME9"],["mosh","7tv","01FSAZWH0G0004YH5SBWT6C6Z7"],["BOOTI","7tv","01FE4R8WS0000A9M29W5WQA6VS"],["contexto","7tv","01JPB5KG84EYCF3QQ1M2A71CT4"],["clt","7tv","01H2K18D2G0005E03FYEKBRGM8"],["Lee","7tv","01HWZ6DGN800081V200YKSWCAJ"],["Bota","7tv","01FATJ41R0000FFZEHGR5BTYXR"],["RiokiJoia","7tv","01M7WWE60QRZZ20HS8WG582675"],["chaos","7tv","01G2R1H6H00004JR3T5PESPGBA"],["sumSmash","bttv","5af84b9e766af63db43bf6b9"],["iron95Pls","bttv","5b220a44d4fa7c69415f38e7"],["BoneZone","bttv","5b6c5efadd8fb0185163bd4f"],["DESKCHAN","bttv","5c85dc4075a4790417d03fdb"],["peepoLeave","bttv","5d324913ff6ed36801311fd2"],["peepoLeave","bttv","5d9be805d2458468c1f4dbb3"],["OOOO","bttv","5e5300e6751afe7d553e4351"],["KEKW","bttv","5e9c6c187e090362f8b0b9e8"],["KEKW","bttv","5ea831f074046462f768097a"],["monkaSTEER","bttv","5ed0fd17f54be95e2a835054"],["peepoLeaveFinger","bttv","5ef66641f58ddc0de988acfd"],["catJAM","bttv","5f1b0186cf6d2144653d2970"],["BONKTHEMODS","bttv","5f7abba6e016be4a882f1b6b"],["Sadge","bttv","60a072de67644f1d67e86ee1"],["vibePls","bttv","61526b8cb63cc97ee6d3aadf"],["SEXO","bttv","617dcc751f8ff7628e6bb477"],["OOOO","bttv","61e64a4106fd6a9f5be1242b"],["VIBE","bttv","6228bfe606fd6a9f5be69c39"],["Cheergi","bttv","62d1552dd991a3e26c128eaa"],["WAJAJA","bttv","63f40299d4a15946cd2e61dc"],["Ruffles","bttv","650101c6582767c9127b312f"],["FamilyFriendly","twitch","emotesv2_b146c0188c6d4a5081543938394d2390"],["MyBad","twitch","emotesv2_46d3c66a10be4c12b007933fbee554c9"],["TrustNoOne","twitch","emotesv2_186c139761c74c3a8e42cae76486e149"],["SawThat","twitch","emotesv2_29eb26cf7c154bb9ab6ae0a65e0121f0"],["UnInstalled","twitch","emotesv2_a3ae70fe6d3048928c6fea2ce4f72e31"],["UNOWild","twitch","emotesv2_78e97af8c91b4564b67dfb44bd4fe2cb"],["UNOReverse","twitch","emotesv2_42bfaeaef5524da18a103fb556ead0f9"],["YappingDuck","twitch","emotesv2_bea88a2caa044e409c1b32ee0850b825"],["HmmFace","twitch","emotesv2_e455cf70a96e44db9da533b89d40f062"],["WhoaFace","twitch","emotesv2_688a35afcf564c7597940322074c73dd"],["ClapHands","twitch","emotesv2_cb4c93c8bef44ae6888cf239f98754b7"],["EWCcrush","twitch","emotesv2_91417441b2f24a5299ed7b2a1ce8e7b9"],["Yagoo","twitch","emotesv2_de2cc5fc92c645a29d0a4f40a9e7cde5"],["SipTime","twitch","emotesv2_ba5ae4be5c724ca59d649fa713ff0730"],["EleGiggle","twitch","emotesv2_cb0cec2c9975497fa093be1c3276dd92"],["FeverFighter","twitch","emotesv2_fc2f39b6a62c4d7e832993eab17547d2"],["WeDidThat","twitch","emotesv2_a7ab2c184e334d4a9784e6e5d51947f7"],["PewPewPew","twitch","emotesv2_587405136a8147148c77df74baaa1bf4"],["JinxLUL","twitch","emotesv2_4e1c5651219a462894aefa8b6720efc5"],["FeelsVi","twitch","emotesv2_4b51b45f35df4dd8ad45a611c9a9ec35"],["AmbessaLove","twitch","emotesv2_a829c76ca15f49a2bf71e1270f83fe83"],["EkkoChest","twitch","emotesv2_db169cf5364e4634b529eef8b0616d94"],["CaitThinking","twitch","emotesv2_50b3304bc0884c6792f13615db072a5c"],["Cinheimer","twitch","emotesv2_d351c5d5e9084402b30bc39eaa3d92ae"],["BratChat","twitch","emotesv2_f2fd474fbe964964b2570671575b39ea"],["BigSad","twitch","emotesv2_db3cd788399347a8b2ebfb8a85f5badb"],["GRASSLORD","twitch","emotesv2_973cf33af6e14a92b7c5b970a9d55afd"],["TWITH","twitch","emotesv2_5fa0f9da251941988f31b6d7632c021c"],["SUBtember","twitch","emotesv2_bfb533e2253044f3a77d0032b2354c0b"],["AnotherRecord","twitch","emotesv2_9eade28238d64e83b0219a9025d4692d"],["GoatEmotey","twitch","emotesv2_e41e4d6808224f25ae1fb625aa26de63"],["GoldPLZ","twitch","emotesv2_c1f4899e65cf4f53b2fd98e15733973a"],["TwitchConHYPE","twitch","emotesv2_13b6dd7f3a3146ef8dc10f66d8b42a96"],["PopNemo","twitch","emotesv2_5d523adb8bbb4786821cd7091e47da21"],["DinoDance","twitch","emotesv2_dcd06b30a5c24f6eb871e8f5edbd44f7"],["NewRecord","twitch","emotesv2_53f6a6af8b0e453d874bbefee49b3e73"],["SUBprise","twitch","emotesv2_fcbeed664f7c47d6ba3b57691275ef51"],["ImTyping","twitch","emotesv2_b0c6ccb3b12b4f99a9cc83af365a09f1"],["Shush","twitch","emotesv2_819621bcb8f44566a1bd8ea63d06c58f"],["MyAvatar","twitch","emotesv2_c0c9c932c82244ff920ad2134be90afb"],["PizzaTime","twitch","emotesv2_f202746ed88f4e7c872b50b1f7fd78cc"],["LaundryBasket","twitch","emotesv2_ecb0bfd49b3c4325864b948d46c8152b"],["ModLove","twitch","emotesv2_a2dfbbbbf66f4a75b0f53db841523e6c"],["Jebasted","twitch","emotesv2_031bf329c21040a897d55ef471da3dd3"],["TransgenderPride","twitch","307827377"],["PansexualPride","twitch","307827370"],["NonbinaryPride","twitch","307827356"],["LesbianPride","twitch","307827340"],["IntersexPride","twitch","307827332"],["GenderFluidPride","twitch","307827326"],["GayPride","twitch","307827321"],["BisexualPride","twitch","307827313"],["AsexualPride","twitch","307827267"],["PogChamp","twitch","305954156"],["GlitchNRG","twitch","304489309"],["GlitchLit","twitch","304489128"],["StinkyGlitch","twitch","304486324"],["GlitchCat","twitch","304486301"],["FootGoal","twitch","302628617"],["FootYellow","twitch","302628613"],["FootBall","twitch","302628600"],["BlackLivesMatter","twitch","302537250"],["ExtraLife","twitch","302426269"],["VirtualHug","twitch","301696583"],["R-)","twitch","555555600"],["R)","twitch","555555599"],[";-p","twitch","555555598"],[";p","twitch","555555597"],[";-P","twitch","555555596"],[";P","twitch","555555595"],[":-p","twitch","555555594"],[":p","twitch","555555593"],[":-P","twitch","555555592"],[":P","twitch","555555591"],[";-)","twitch","555555590"],[";)","twitch","555555589"],[":-\\","twitch","555555588"],[":\\","twitch","555555587"],[":-/","twitch","555555586"],[":/","twitch","555555585"],["\u003c3","twitch","555555584"],[":-o","twitch","555555583"],[":o","twitch","555555582"],[":-O","twitch","555555581"],[":O","twitch","555555580"],["8-)","twitch","555555579"],["B-)","twitch","555555578"],["B)","twitch","555555577"],["o.o","twitch","555555576"],["o_o","twitch","555555575"],["o.O","twitch","555555574"],["o_O","twitch","555555573"],["O.O","twitch","555555572"],["O_O","twitch","555555571"],["O.o","twitch","555555570"],["O_o","twitch","555555569"],[":-Z","twitch","555555568"],[":Z","twitch","555555567"],[":-z","twitch","555555566"],[":z","twitch","555555565"],[":-|","twitch","555555564"],[":|","twitch","555555563"],[">(","twitch","555555562"],[":-D","twitch","555555561"],[":D","twitch","555555560"],[":-(","twitch","555555559"],[":(","twitch","555555558"],[":-)","twitch","555555557"],["BOP","twitch","301428702"],["SingsNote","twitch","300116350"],["SingsMic","twitch","300116349"],["TwitchSings","twitch","300116344"],["SoonerLater","twitch","2113050"],["HolidayTree","twitch","1713825"],["HolidaySanta","twitch","1713822"],["HolidayPresent","twitch","1713819"],["HolidayLog","twitch","1713816"],["HolidayCookie","twitch","1713813"],["PixelBob","twitch","1547903"],["FBPenalty","twitch","1441289"],["FBChallenge","twitch","1441285"],["FBCatch","twitch","1441281"],["FBBlock","twitch","1441276"],["FBSpiral","twitch","1441273"],["FBPass","twitch","1441271"],["FBRun","twitch","1441261"],["MaxLOL","twitch","1290325"],["TwitchRPG","twitch","1220086"],["PinkMercy","twitch","1003190"],["MercyWing2","twitch","1003189"],["MercyWing1","twitch","1003187"],["PartyHat","twitch","965738"],["EarthDay","twitch","959018"],["TombRaid","twitch","864205"],["PopCorn","twitch","724216"],["FBtouchdown","twitch","626795"],["TPFufun","twitch","508650"],["TwitchVotes","twitch","479745"],["DarkMode","twitch","461298"],["HSWP","twitch","446979"],["HSCheers","twitch","444572"],["PowerUpL","twitch","425688"],["PowerUpR","twitch","425671"],["LUL","twitch","425618"],["EntropyWins","twitch","376765"],["TPcrunchyroll","twitch","323914"],["TwitchUnity","twitch","196892"],["Squid4","twitch","191767"],["Squid3","twitch","191764"],["Squid2","twitch","191763"],["Squid1","twitch","191762"],["CrreamAwk","twitch","191313"],["CarlSmile","twitch","166266"],["TwitchLit","twitch","166263"],["TehePelo","twitch","160404"],["TearGlove","twitch","160403"],["SabaPing","twitch","160402"],["PunOko","twitch","160401"],["KonCha","twitch","160400"],["Kappu","twitch","160397"],["InuyoFace","twitch","160396"],["BigPhish","twitch","160395"],["BegWan","twitch","160394"],["ThankEgg","twitch","160392"],["MorphinTime","twitch","156787"],["TheIlluminati","twitch","145315"],["TBAngel","twitch","143490"],["MVGame","twitch","142140"],["NinjaGrumpy","twitch","138325"],["PartyTime","twitch","135393"],["RlyTho","twitch","134256"],["UWot","twitch","134255"],["YouDontSay","twitch","134254"],["KAPOW","twitch","133537"],["ItsBoshyTime","twitch","133468"],["CoolStoryBob","twitch","123171"],["TriHard","twitch","120232"],["SuperVinlin","twitch","118772"],["FreakinStinkin","twitch","117701"],["Poooound","twitch","117484"],["CurseLit","twitch","116625"],["BatChest","twitch","115234"],["BrainSlug","twitch","115233"],["PrimeMe","twitch","115075"],["StrawBeary","twitch","114876"],["RaccAttack","twitch","114870"],["UncleNox","twitch","114856"],["WTRuck","twitch","114847"],["TooSpicy","twitch","114846"],["Jebaited","twitch","114836"],["DogFace","twitch","114835"],["BlargNaut","twitch","114738"],["TakeNRG","twitch","112292"],["GivePLZ","twitch","112291"],["imGlitch","twitch","112290"],["pastaThat","twitch","112289"],["copyThis","twitch","112288"],["UnSane","twitch","111792"],["DatSheffy","twitch","111700"],["TheTarFu","twitch","111351"],["PicoMause","twitch","111300"],["TinyFace","twitch","111119"],["DxCat","twitch","110734"],["RuleFive","twitch","107030"],["VoteNay","twitch","106294"],["VoteYea","twitch","106293"],["PJSugar","twitch","102556"],["DoritosChip","twitch","102242"],["OpieOP","twitch","100590"],["FutureMan","twitch","98562"],["ChefFrank","twitch","90129"],["StinkyCheese","twitch","90076"],["NomNom","twitch","90075"],["SmoocherZ","twitch","89945"],["cmonBruh","twitch","84608"],["KappaWealth","twitch","81997"],["MikeHogu","twitch","81636"],["VoHiYo","twitch","81274"],["KomodoHype","twitch","81273"],["SeriousSloth","twitch","81249"],["OSFrog","twitch","81248"],["OhMyDog","twitch","81103"],["KappaClaus","twitch","74510"],["KappaRoss","twitch","70433"],["MingLee","twitch","68856"],["SeemsGood","twitch","64138"],["twitchRaid","twitch","62836"],["bleedPurple","twitch","62835"],["duDudu","twitch","62834"],["riPepperonis","twitch","62833"],["NotLikeThis","twitch","58765"],["DendiFace","twitch","58135"],["CoolCat","twitch","58127"],["KappaPride","twitch","55338"],["ShadyLulu","twitch","52492"],["ArgieB8","twitch","51838"],["CorgiDerp","twitch","49106"],["PraiseIt","twitch","38586"],["TTours","twitch","38436"],["mcaT","twitch","35063"],["NotATK","twitch","34875"],["HeyGuys","twitch","30259"],["Mau5","twitch","30134"],["PRChase","twitch","28328"],["WutFace","twitch","28087"],["BuddhaBar","twitch","27602"],["PermaSmug","twitch","27509"],["panicBasket","twitch","22998"],["BabyRage","twitch","22639"],["HassaanChop","twitch","20225"],["TheThing","twitch","7427"],["RitzMitz","twitch","4338"],["YouWHY","twitch","4337"],["PipeHype","twitch","4240"],["BrokeBack","twitch","4057"],["ANELE","twitch","3792"],["PanicVis","twitch","3668"],["GrammarKing","twitch","3632"],["PeoplesChamp","twitch","3412"],["SoBayed","twitch","1906"],["BigBrother","twitch","1904"],["Keepo","twitch","1902"],["Kippa","twitch","1901"],["RalpherZ","twitch","1900"],["TF2John","twitch","1899"],["ThunBeast","twitch","1898"],["WholeWheat","twitch","1896"],["DAESuppy","twitch","973"],["FailFish","twitch","360"],["HotPokket","twitch","357"],["4Head","twitch","354"],["ResidentSleeper","twitch","245"],["FUNgineer","twitch","244"],["PMSTwin","twitch","92"],["ShazBotstix","twitch","87"],["AsianGlow","twitch","74"],["DBstyle","twitch","73"],["BloodTrail","twitch","69"],["OneHand","twitch","66"],["FrankerZ","twitch","65"],["SMOrc","twitch","52"],["ArsonNoSexy","twitch","50"],["PunchTrees","twitch","47"],["SSSsss","twitch","46"],["Kreygasm","twitch","41"],["KevinTurtle","twitch","40"],["PJSalt","twitch","36"],["SwiftRage","twitch","34"],["DansGame","twitch","33"],["GingerPower","twitch","32"],["BCWarrior","twitch","30"],["MrDestructoid","twitch","28"],["JonCarnage","twitch","26"],["Kappa","twitch","25"],["RedCoat","twitch","22"],["TheRinger","twitch","18"],["StoneLightning","twitch","17"],["OptimizePrime","twitch","16"],["JKanStyle","twitch","15"],["R)","twitch","14"],[";P","twitch","13"],[":P","twitch","12"],[";)","twitch","11"],[":/","twitch","10"],["\u003c3","twitch","9"],[":O","twitch","8"],["B)","twitch","7"],["O_o","twitch","6"],[":|","twitch","5"],[">(","twitch","4"],[":D","twitch","3"],[":(","twitch","2"],[":)","twitch","1"],["femo0Bora","twitch","emotesv2_a5c807a3ff1a459c82fe6f515769587d"],["femo0HAHAHA","twitch","emotesv2_7e5bdb7315ee4310b6da59a3aacb72e6"],["femo0Vam","twitch","emotesv2_6f63cd2faad2437695baa969cdc27cbc"],["femo0COMENU","twitch","emotesv2_60db01f7aa1742c294ddec1c3938e931"],["femo0Pedala","twitch","emotesv2_e09d41d19aea444daf03924e0008afa1"],["femo0AAAAAAAAAA","twitch","emotesv2_bc74bb1140e64f38b4306c9d2c44a6cd"],["femo0Rage","twitch","emotesv2_a481e524bc2240739d6e166d9b5bc8f5"],["femo0Amimir","twitch","emotesv2_74405b5d633d4f48a453be5ce62b410d"],["femo0Ihcarai","twitch","emotesv2_30104eecff0f4e6e92cf61da368ded38"],["femo0TAPORRA","twitch","emotesv2_7bb84a9e3eac4835b17a4d0ffcc75f52"],["femo0Socorro","twitch","emotesv2_1f38dd30bd1b4a1680030f4b7bdd3e85"],["femo0HM","twitch","emotesv2_d737e25f07ab4441a4bd475ef9dcf485"],["femo0DIGITANU","twitch","emotesv2_201bbd7aff4440b390377bb203ea4559"],["femo0AAAAA","twitch","emotesv2_7c74306459b7486d88a6373d631098c6"],["femo0Brisado","twitch","emotesv2_e41f7400730e497797cae05bf0671b45"],["femo0Tabaquin","twitch","emotesv2_1b41f468098e48dd89089704649765bf"]])
async function refreshCatalog(){
 try{
 const res=await fetch('https://cassinofemur.vercel.app/api/emotes',{credentials:'omit'})
 if(res.ok){
 register((await res.json()).emotes)
 for(const img of feed.querySelectorAll('[data-unavailable]')){
 const code=img.dataset.unavailable,em=catalog.get(code)
 if(!em)continue
 const slot=document.createDocumentFragment()
 picture(slot,images(em,112,code),'emote',code)
 img.replaceWith(slot)
 }
 }
 }catch{}
}
refreshCatalog()
setInterval(refreshCatalog,1800000)
function images(em,size,raw){
 const result=[]
 function add(url){
 if(typeof url!=='string')return
 if(url.startsWith('//'))url='https:'+url
 if(url.startsWith('http://'))url='https://'+url.slice(7)
 if((/^https:\/\//i.test(url)||window.femurPreview&&/^data:image\//.test(url))&&!result.includes(url))result.push(url)
 }
 function sources(e){
 if(!e)return
 const urls=e.urls||e.images||{}
 const scale=size/28
 for(const key of [scale,4,3,2,1,'url_4x','url_2x','url_1x'])add(urls[key])
 add(e.url);add(e.src);add(e.imageUrl);add(e.imageURL)
 for(const item of Object.values(urls))add(item?.url||item)
 const id=e.id||e.emoteId
 if(!id||!(/^[\w-]+$/).test(id))return
 const type=String(e.type||e.provider||'twitch').toLowerCase()
 for(const n of new Set([scale,4,2,1])){
 if(/7tv|seventv/.test(type))add('https://cdn.7tv.app/emote/'+id+'/'+n+'x.webp')
 else if(/bttv|betterttv/.test(type))add('https://cdn.betterttv.net/emote/'+id+'/'+Math.min(3,n)+'x')
 else if(/ffz|frankerfacez/.test(type)){
 if(e.animated)add('https://cdn.frankerfacez.com/emote/'+id+'/animated/'+n)
 add('https://cdn.frankerfacez.com/emote/'+id+'/'+n)
 }else{
 const path='https://static-cdn.jtvnw.net/emoticons/v2/'+id+'/'
 add(path+'default/dark/'+(n===4?3:n)+'.0')
 }
 }
 }
 sources(em);sources(catalog.get(raw))
 return result
}
function spans(d,text,chars){
 const found=[],byName=new Map(),tags=d.tags?.emotes
 if(typeof d.renderedText==='string'&&d.renderedText.includes('<img')){
 const tpl=document.createElement('template')
 tpl.innerHTML=d.renderedText
 for(const img of tpl.content.querySelectorAll('img')){
 const name=img.alt||img.title
 const url=img.getAttribute('src')
 if(name&&/^https:\/\/([a-z0-9-]+\.)*(jtvnw.net|twitch.tv|7tv.app|betterttv.net|frankerfacez.com|streamelements.com)\//i.test(url))byName.set(name,{name,url})
 }
 }
 for(const f of d.fragments||d.message?.fragments||[]){
 if(f.emote?.id&&f.text)byName.set(f.text,{id:f.emote.id,type:'twitch'})
 }
 function collect(e){
 if(!e||typeof e!=='object')return
 if(!e.name&&e.code)e={...e,name:e.code}
 if(e.name)byName.set(e.name,e)
 let start=Number(e.start),end=Number(e.end)+1
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<=start)return
 if(e.name&&chars.slice(start,end).join('')!==e.name){
 if(text.slice(start,end)===e.name)start=Array.from(text.slice(0,start)).length
 else if(chars.slice(start,end-1).join('')!==e.name)return
 end=start+Array.from(e.name).length
 }
 if(end<=chars.length)found.push({start,end,em:e})
 }
 function ranges(id,values){
 for(const range of values){
 const match=String(range).match(/^(\d+)-(\d+)$/)
 if(match)collect({id,type:'twitch',start:+match[1],end:+match[2]})
 }
 }
 for(const source of [d.emotes,tags]){
 if(Array.isArray(source))source.forEach(collect)
 else if(typeof source==='string'){
 for(const record of source.split('/')){
 const [id,positions]=record.split(':')
 if(positions)ranges(id,positions.split(','))
 }
 }else if(source&&typeof source==='object'){
 for(const [id,values] of Object.entries(source)){
 if(Array.isArray(values))ranges(id,values)
 else if(values&&typeof values==="object")collect({name:id,...values})
 }
 }
 }
 found.sort((a,b)=>a.start-b.start)
 return {found,byName}
}

function rich(parent,text){
 for(const token of text.split(/(@\w+|!cass\b)/ig)){
 if(/^(@\w+|!cass)$/i.test(token))node(parent,'mark','',token)
 else parent.append(document.createTextNode(token))
 }
}
const segmenter=Intl.Segmenter?new Intl.Segmenter('pt',{granularity:'grapheme'}):{segment:s=>Array.from(s,segment=>({segment}))}
function chat(d){
 const text=String(d.text||d.message?.text||''),name=d.displayName||d.nick||'Chat'
 if(!options.messages||String(options.blocked).toLowerCase().split(',').some(x=>x.trim().replace(/^@/,'')===String(d.nick||name).toLowerCase()))return
 if(!text||options.hideCommands&&/^!(?!cass\b)/i.test(text))return
 const row=node(feed,'div','line')
 row.dataset.msg=d.msgId||'';row.dataset.user=d.userId||''
 const badges=Array.isArray(d.badges)?d.badges:[]
 const roles=badges.map(x=>x.type)
 const role=['broadcaster','moderator','vip','subscriber'].find(r=>roles.includes(r))
 const twitch=d.displayColor||d.color||d.tags?.color
 const tone=options.nameMode==='fixed'?options.fixed:options.nameMode==='twitch'&&/^#[a-f0-9]{6}$/i.test(twitch)?twitch:role?options[role]:palette[Array.from(name).reduce((h,c)=>h+c.codePointAt(0),0)%palette.length]
 row.style.setProperty('--tone',tone)
 if(options.badges)for(const b of badges)picture(row,b.url,'badge',b.description||b.type)
 if(options.names)node(row,'span','nick',name)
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
 const {found,byName}=spans(d,text,chars)
 function lookup(str){
 let last=0
 for(const m of str.matchAll(/[^\s|]+/gu)){
 let raw=m[0],em=byName.get(raw)||catalog.get(raw)
 if(!em){
 raw=raw.replace(/[!?,.;:]+$/u,'')
 em=byName.get(raw)||catalog.get(raw)
 }
 if(!em)continue
 plain(str.slice(last,m.index))
 parts.push({em,raw});count++
 last=m.index+raw.length
 }
 plain(str.slice(last))
 }
 for(const {em,start,end} of found){
 if(start<cursor)continue
 lookup(chars.slice(cursor,start).join(''))
 parts.push({em,raw:chars.slice(start,end).join('')});count++;cursor=end
 }
 lookup(chars.slice(cursor).join(''))
 const size=only&&count===1?+options.large:only&&count<=3&&count>0?+options.medium:+options.small
 row.style.setProperty('--emote',size+'px')
 if(only&&count)row.classList.add('emotes-only')
 for(const part of parts){
 const {em,raw}=part
 if(em){
 const url=images(em,size,raw)
 picture(row,url,'emote',raw)
 }else if(only&&count){
 for(const t of part.tokens)if(t.trim())node(row,'span','emoji',t)
 }else rich(row,part.str)
 }
 if(count)floatUp([...row.querySelectorAll('.emote,.emoji')],Math.min(6,count+2))
 finish(row)
}
function banner(key,icon,who,value){
 if(!options[key+'On'])return
 const color=options[key+'Color'],label=options[key+'Label']
 playSound(key)
 const row=node(feed,'div','event')
 row.style.setProperty('--tone',color)
 row.style.setProperty('--wash','color-mix(in srgb,color-mix(in srgb,'+color+' 25%,'+options.eventBg+') '+options.eventOpacity+'%,transparent)')
 row.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="'+paths[icon]+'"/></svg>'
 const body=node(row,'div')
 node(body,'small','',label);node(body,'b','',who)
 if(value)node(row,'strong','',value)
 if(!options.icons)row.querySelector('svg').remove()
 else floatUp([row.querySelector('svg')],icon==='gift'?6:4,color)
 finish(row)
}
function receive({listener,event:e={}}){
 if(listener==='message')return chat(e.data?{...e,...e.data}:e)
 if(listener==='delete-message'||listener==='delete-messages'){
 const one=listener==='delete-message',id=one?e.msgId:e.userId
 for(const row of [...feed.children])if(id&&row.dataset[one?'msg':'user']===String(id))row.remove()
 return
 }
 if(listener==='event:test'||listener==='widget-button'||e.listener==='widget-button'){
 const field=e.field||e.data?.field||''
 if(field==='testChat')sample()
 if(field==='clearChat'){feed.replaceChildren();trail.replaceChildren()}
 const key=field.slice(0,-4)
 if(field.endsWith('Test')&&Object.hasOwn(tests,key)){
 const [listener,event]=tests[key]
 receive({listener,event:{name:'Thenees',...event,amount:Math.max(event.amount||1,options[key+'Min']||0)}})
 }
 return
 }
 if(options.showEvents===false)return
 const n=Number(e.amount)||1,name=e.name||'Anônimo'
 const key=listener==='subscriber-latest'?(e.bulkGifted?'bulk':e.isCommunityGift?null:e.gifted?'gift':n>1?'renew':'sub'):
 {'follower-latest':'follow','raid-latest':'raid','cheer-latest':'bits','tip-latest':'tip'}[listener]
 if(!key||n<options[key+'Min'])return
 switch(key){
 case 'follow':return banner(key,'heart',name)
 case 'bulk':return banner(key,'gift',e.sender||name,n+'×')
 case 'gift':return banner(key,'gift',(e.sender||'Anônimo')+' → '+name)
 case 'sub':case 'renew':return banner(key,'star',name,n>1?n+' meses':'')
 case 'raid':return banner(key,'bolt',name,'+'+n)
 case 'bits':return banner(key,'gem',name,n.toLocaleString('pt-BR'))
 case 'tip':return banner(key,'crown',name,new Intl.NumberFormat('pt-BR',{style:'currency',currency}).format(n))
 }
}
function sample(){
 chat({displayName:'Thenees',text:'Bora pro !cass? 🦴'})
 receive({listener:'subscriber-latest',event:{name:'Guay',amount:6}})
 chat({displayName:'StreamElements',text:'Thenees puxou a alavanca e saiu >| femo0Amimir | femo0Tabaquin | DinoDance |<'})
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
 configure(detail.fieldData||{})
 applyFont(options.chatFont)
 root.style.setProperty('--size',(+options.fontSize||15)+'px')

 trim()
 const code=options.tipCurrency==='auto'?detail.currency?.code:options.tipCurrency
 currency=/^[A-Z]{3}$/.test(code)?code:'BRL'
})
window.addEventListener('onEventReceived',e=>receive(e.detail))
})()





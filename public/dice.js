const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),scale=(a,k)=>a.map(x=>x*k),unit=a=>scale(a,1/Math.sqrt(dot(a,a))),subV=(a,b)=>a.map((x,i)=>x-b[i]),cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
function hull(v){
 const faces=new Map()
 for(let i=0;i<v.length;i++)for(let j=i+1;j<v.length;j++)for(let k=j+1;k<v.length;k++){
 let n=unit(cross(subV(v[j],v[i]),subV(v[k],v[i])))
 if(dot(n,v[i])<0)n=scale(n,-1)
 let d=dot(n,v[i])
 if(!(d>0)||v.some(p=>dot(n,p)>d+.0001))continue
 let f=v.filter(p=>Math.abs(dot(n,p)-d)<.0001)
 let x=unit(subV(f[0],scale(n,d))),y=cross(n,x),angle=p=>Math.atan2(dot(y,p),dot(x,p))
 faces.set(f.map(p=>v.indexOf(p)).join(),{n,d,f:f.sort((a,b)=>angle(a)-angle(b))})
 }
 return [...faces.values()]
}
function model(s){
 let v=[],g=1.61803398875
 for(let a of [-1,1])for(let b of [-1,1]){
 if(s===4)v.push([a,b,a*b])
 else if(s===6)v.push([a,b,1],[a,b,-1])
 else if(s===8){if(a===1)v.push([b,0,0],[0,b,0],[0,0,b])}
 else v.push([0,a,b*g],[a,b*g,0],[b*g,0,a])
 }
 if(s===10)v=Array.from({length:10},(_,i)=>[Math.cos(i*Math.PI/5),Math.sin(i*Math.PI/5),i%2?.83:-.83])
 if(s===10||s===12)v=hull(v).map(({n,d})=>scale(n,1/d))
 const m=Math.max(...v.map(p=>Math.sqrt(dot(p,p))))
 return hull(v.map(p=>scale(p,1/m)))
}
const models={}
function drawDie(canvas,s,value,t){
 const c=canvas.getContext('2d'),faces=models[s]??=model(s),n=faces[0].n
 const x=unit(cross(Math.abs(n[1])>.9?[1,0,0]:[0,1,0],n)),y=cross(n,x)
 const tilt=s===4?.52:s===6?.36:.105
 const a=t*1.27+tilt,b=t-tilt*1.14,C=Math.cos,S=Math.sin
 function rotate(p){
 const u=dot(p,x),v=dot(p,y),w=dot(p,n),h=u*S(a)+w*C(a)
 return [u*C(a)-w*S(a),v*C(b)-h*S(b),v*S(b)+h*C(b)]
 }
 c.setTransform(canvas.width/320,0,0,canvas.height/320,0,0)
 c.clearRect(0,0,320,320)
 const bounce=Math.min(1,t)*Math.abs(S(t*2.4))
 c.translate(160,164-bounce*12)
 const shade=c.createRadialGradient(0,123,0,0,123,104)
 shade.addColorStop(0,'#050119b0');shade.addColorStop(1,'#05011900')
 c.save();c.translate(0,100);c.scale(1,.24);c.fillStyle=shade;c.fillRect(-110,10,220,220);c.restore()
 const camera=5
 const project=([x,y,z])=>[x*139*camera/(camera-z),y*139*camera/(camera-z)]
 const edge=c.createLinearGradient(-85,-135,85,135)
 ;['#fff','#91f6ff','#8274e6','#fff2ff','#965bdd'].forEach((v,i)=>edge.addColorStop(i/4,v))
 c.lineJoin='round'
 faces.forEach(({n,f,d},i)=>{
 const normal=rotate(n)
 if(normal[2]*camera<=d)return
 const pts=f.map(rotate),flat=pts.map(project)
 const light=dot(normal,[-.46,-.62,.63])
 const gloss=Math.pow(Math.max(0,dot(normal,[-.24,-.33,.91])),12)
 const center=[0,1,2].map(j=>pts.reduce((a,p)=>a+p[j],0)/pts.length)
 const [cx,cy]=project(center)
 const r=Math.min(...flat.map(([x,y],j)=>{
 const [u,v]=flat[(j+1)%flat.length]
 return Math.abs((x-cx)*(v-y)-(y-cy)*(u-x))/Math.hypot(u-x,v-y)
 }))
 const g=c.createLinearGradient(cx-50,cy-65,cx+40,cy+65)
 const L=26+light*22
 g.addColorStop(0,'hsl(246 95% '+(L+19+30*gloss)+'%)')
 g.addColorStop(.48,'hsl(262 87% '+(L+7+17*gloss)+'%)')
 g.addColorStop(1,'hsl(271 88% '+Math.max(7,L-15)+'%)')
 c.beginPath();flat.forEach(p=>c.lineTo(...p));c.closePath()
 c.fillStyle=g;c.fill()
 c.strokeStyle='#150744';c.lineWidth=5;c.stroke()
 c.strokeStyle=edge;c.lineWidth=2.7;c.stroke()
 if(normal[2]<.31||r<6)return
 c.save();c.clip()
 const axis=unit(subV(pts[1],pts[0]))
 const right=i?axis:rotate(x),down=i?cross(normal,right):rotate(y)
 c.transform(right[0],right[1],down[0],down[1],cx,cy)
 const number=(value+i-1)%s+1
 const font=Math.min(92,Math.max(18,r*(number>9?1.18:1.52)/Math.sqrt(normal[2])))
 c.font='900 '+font+'px Onest, Arial';c.textAlign='center';c.textBaseline='middle'
 c.fillStyle='#16062d';c.fillText(number,0,3)
 c.fillStyle=i?'#ddd7ff':'#fff';c.fillText(number,0,0)
 if(number===6||number===9)c.fillRect(-font*.14,font*.41,font*.28,2)
 c.restore()
 })
}

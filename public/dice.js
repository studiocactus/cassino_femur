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
 if(s===10)v=Array.from({length:10},(_,i)=>[Math.cos(i*Math.PI/5),Math.sin(i*Math.PI/5),i%2?.36:-.36])
 if(s===10||s===12)v=hull(v).map(({n,d})=>scale(n,1/d))
 const m=Math.max(...v.map(p=>Math.sqrt(dot(p,p))))
 return hull(v.map(p=>scale(p,1/m)))
}
const models={}
function drawDie(canvas,s,value,t){
 const c=canvas.getContext('2d'),faces=models[s]??=model(s),n=faces[0].n
 const x=unit(cross(Math.abs(n[1])>.9?[1,0,0]:[0,1,0],n)),y=cross(n,x)
 const a=t*1.27+.19,b=t-.22,C=Math.cos,S=Math.sin
 function rotate(p){
 const u=dot(p,x),v=dot(p,y),w=dot(p,n),h=u*S(a)+w*C(a)
 return [u*C(a)-w*S(a),v*C(b)-h*S(b),v*S(b)+h*C(b)]
 }
 c.clearRect(0,0,320,320)
 faces.forEach(({n,f},i)=>{
 const normal=rotate(n)
 if(normal[2]<=0)return
 const pts=f.map(rotate),light=dot(normal,[-.38,-.65,.45])
 c.beginPath();pts.forEach(([x,y])=>c.lineTo(160+x*151,160+y*151));c.closePath()
 c.fillStyle='hsl('+(260+light*22)+' 86% '+(39+light*29)+'%)';c.fill()
 c.lineWidth=4;c.strokeStyle='#dfbeff';c.stroke()
 if(normal[2]>.48){
 c.fillStyle='white';c.font='900 '+(i?34:62)+'px Onest, Arial';c.textAlign='center';c.textBaseline='middle'
 const avg=j=>160+151*pts.reduce((sum,p)=>sum+p[j],0)/pts.length
 c.fillText((value+i-1)%s+1,avg(0),avg(1))
 }
 })
}


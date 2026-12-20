const assert=require('node:assert/strict')
const create=require('./public/game.js')
let saved
const init=()=>create(()=>saved,x=>saved=x,(a,b)=>b?b-1:0)
let g=init(),t=Date.now()
const event={name:'Teste',mode:'!cass',sub:true}
g.play(event,t)
assert.match(g.play(event,t+1).msg,/Aguarde/)
g.play({...event,mode:'LivePix',amount:4},t+1)
assert.equal(g.state(t).pending,1)
assert.equal(g.state(t).event.value,null)
assert.equal(g.state(t+3500).event.total,20)
g=init()
assert.equal(g.state(t+9000).event.sides,4)
assert.equal(g.state(t+13000).event.total,24)
assert.equal(g.state(t+20000).history.length,2)
assert.throws(()=>g.play({...event,mode:'LivePix',amount:5},t))
g.play({...event,sub:false},t+300000)
assert.equal(g.state(t+303500).event.total,34)
for(const amount of [4,6,8,10,12,20]){
 t+=400000
 g.play({...event,mode:'LivePix',amount},t)
 assert.equal(g.state(t+4000).event.value,amount)
}

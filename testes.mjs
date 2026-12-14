import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const db=new DatabaseSync(':memory:')
for(const file of fs.readdirSync('drizzle').filter(x=>x.endsWith('.sql')).sort())db.exec(fs.readFileSync('drizzle/'+file,'utf8'))
globalThis.env={DB:{prepare:s=>{let p=db.prepare(s),args=[];return {bind(...v){args=v;return this},all:()=>({results:p.all(...args)}),first:()=>p.get(...args),run:()=>({meta:p.run(...args)})}},batch:l=>l.map(x=>x.run())},BUCKET:{put:async()=>{}}}
let src=fs.readFileSync('app/api/route.ts','utf8').replace("import {env} from 'cloudflare:workers'",'').replace('req:Request','req')
const {POST}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
async function call(action,obj={},admin=false){
let f=new FormData();for(let [k,v] of Object.entries({action,...obj}))f.set(k,v)
let r=await POST(new Request('https://test.invalid',{method:'POST',headers:{'x-festival':'1',...admin?{'oai-authenticated-user-id':'owner'}:{}},body:f}));return r.json()}
assert.ok((await call('setup',{},true)).error)
db.exec("insert into sandbox_config(id,owner) values(1,'owner')")
assert.ok((await call('info',{},true)).admin)
assert.equal((await call('info')).admin,false)
assert.ok((await call('panel')).error)
const details={phone:'31000000000',pin:'0142',names:'["Teste A","Teste B"]'}
const {id}=await call('buy',details)
assert.ok(id)
const {proof}=(await call('panel',{},true)).orders[0]
assert.ok((await call('approve',{proof,id})).error)
assert.equal(await call('approve',{proof,id},true),true)
assert.ok((await call('approve',{proof,id},true)).error)
assert.ok((await call('lookup',{...details,pin:'9999'})).error)
const {tickets}=await call('order',{id,...details})
assert.equal(tickets.length,2)
const t=tickets[0]
for(let category of ['Doce','Salgada'])await call('add',{name:'teste',category},true)
await call('phase',{phase:'Aberta'},true)
const pies=(await call('panel',{},true)).pies
const vote=i=>call('vote',{id:t.id,pie:pies[i].id})
assert.ok((await vote(0)).error)
assert.ok((await call('enter',{id:t.code},true)).message)
assert.ok((await call('enter',{id:t.code},true)).error)
assert.equal((await vote(0)).votes.length,1)
assert.ok((await vote(0)).error)
assert.equal((await vote(1)).votes.length,2)
assert.ok((await call('scores')).error)
await call('phase',{phase:'Encerrada'},true)
assert.equal((await call('scores')).pies[0].total,1)
assert.equal(await call('restart',{},true),true)
assert.ok((await call('cash',details)).id)
assert.equal((await call('lookup',details)).length,2)
assert.equal(db.prepare('select count(*) n from orders').get().n,0)
console.log('PASS')
env.FESTIVAL_TEST_PIN='0573'
env.FESTIVAL_TEST_UNTIL=new Date(Date.now()+60000).toISOString()
const staffPin=env.FESTIVAL_TEST_PIN
assert.ok((await call('panel',{staffPin:'0000'})).error)
const dashboard=await call('panel',{staffPin})
assert.equal(dashboard.tester,true)
assert.ok(dashboard.orders.length)
assert.equal(dashboard.orders[0].phone,undefined)
assert.ok((await call('issue',{staffPin,phone:details.phone})).error)
assert.ok((await call('editPhone',{staffPin,phone:details.phone})).error)
assert.ok((await call('restart',{staffPin})).error)
const pending=dashboard.orders.find(o=>o.status==='Pendente')
assert.equal(await call('approve',{staffPin,id:pending.id,proof:''}),true)
assert.ok((await call('enter',{staffPin,id:tickets[1].code})).message)
assert.equal(await call('add',{staffPin,category:'Doce',name:'Teste'}),true)
env.FESTIVAL_TEST_UNTIL=new Date(0).toISOString()
assert.ok((await call('panel',{staffPin})).error)
console.log('TEST STAFF PASS')

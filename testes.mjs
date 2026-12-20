import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const db=new DatabaseSync(':memory:')
for(const file of fs.readdirSync('drizzle').filter(x=>x.endsWith('.sql')).sort())db.exec(fs.readFileSync('drizzle/'+file,'utf8'))
const files=new Map()
const staffPassword=crypto.randomUUID()
globalThis.env={FESTIVAL_TEAM_PASSWORD:staffPassword,...{DB:{prepare:s=>{let p=db.prepare(s),args=[];return {bind(...v){args=v;return this},all:()=>({results:p.all(...args)}),first:()=>p.get(...args),run:()=>({meta:p.run(...args)})}},batch:l=>l.map(x=>x.run())},BUCKET:{put:async(k,body,meta)=>files.set(k,{body,...meta}),get:async k=>files.get(k),head:async k=>files.has(k),delete:async k=>files.delete(k)}}}
let src=fs.readFileSync('app/api/route.ts','utf8').replace("import {env} from 'cloudflare:workers'",'').replace('req:Request','req')
const {POST}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
async function call(action,obj={},admin=false){
let f=new FormData();for(let [k,v] of Object.entries({action,...obj}))f.set(k,v)
if(admin)f.set('staffPassword',staffPassword)
let r=await POST(new Request('https://test.invalid',{method:'POST',headers:{'x-festival':'1','x-festival-mode':'oficial-2027',...admin?{'oai-authenticated-user-id':'owner'}:{}},body:f}));return r.headers.get('content-type').includes('json')?r.json():r.text()}
assert.ok((await call('setup',{},true)).error)
db.exec("insert into sandbox_config(id,owner) values(1,'owner')")
assert.ok((await call('info',{},true)).admin)
assert.equal((await call('info')).admin,false)
assert.ok((await call('panel')).error)
const details={phone:'31000000000',pin:'0142',names:'["Teste A","Teste B"]'}

const pix={pix:'teste@example.invalid',recipient:'Exemplo'}
const file=new File(['%PDF-1.7 exemplo A'], 'a.pdf',{type:'application/pdf'})
assert.ok((await call('buy',{...details,file})).error)
assert.ok((await call('config',pix)).error)
assert.equal(await call('config',pix,true),true)
assert.deepEqual(await call('verify',details),pix)
assert.ok((await call('buy',details)).error)
assert.ok((await call('buy',{...details,file:new File(['abc'],'a.pdf',{type:'application/pdf'})})).error)
assert.ok((await call('buy',{...details,file:new File([new Uint8Array(5000001)],'b.png',{type:'image/png'})})).error)
assert.equal((await call('panel',{},true)).orders.length,0)
const {id}=await call('buy',{...details,file})
assert.ok(id)
const {proof}=(await call('panel',{},true)).orders[0]
assert.equal(await call('proof',{id:proof},true),await file.text())
assert.ok((await call('proof',{id:proof})).error)
const other={...details,phone:'31000000001',names:'["Outra pessoa"]'}
const otherId=(await call('buy',{...other,file:new File(['%PDF-1.7 exemplo B'],'b.pdf',{type:'application/pdf'})})).id
const second=(await call('panel',{},true)).orders.find(o=>o.id===otherId)
assert.equal(await call('proof',{id:second.proof},true),'%PDF-1.7 exemplo B')
assert.ok((await call('order',{...details,id:otherId})).error)
assert.equal(await call('resend',{id:otherId},true),true)
assert.ok((await call('retry',{...details,id:otherId,file})).error)
assert.equal((await call('retry',{...other,id:otherId,file})).id,otherId)
assert.ok((await call('approve',{id:otherId,proof:second.proof},true)).error)
assert.equal((await call('order',{id,...details})).tickets.length,0)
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

const cash=await call('cash',details)
assert.ok(cash.id)
assert.equal(await call('approve',{id:cash.id,proof:''},true),true)
assert.equal((await call('lookup',details)).length,2)
assert.equal(db.prepare('select count(*) n from orders').get().n,0)
assert.equal(db.prepare('select count(*) n from sandbox_orders').get().n,0)
assert.ok((await call('panel',{staffPassword:'1234'})).error)
assert.equal(await call('recover',details),true)
const secret=(await call('issue',details,true)).secret
assert.equal(await call('reset',{...details,token:secret,pin:'1935'}),true)
assert.ok((await call('lookup',details)).error)
assert.equal((await call('lookup',{...details,pin:'1935'})).length,2)
console.log('PASS • Pix, anexos, reenvio, aprovação, dinheiro, acesso, QR, votos, isolamento')

// @ts-nocheck
import {env} from 'cloudflare:workers'
const uid=()=>crypto.randomUUID()
function check(ok,msg="Acesso restrito."){if(!ok)throw new Error(msg)}
const json=x=>Response.json(x,{headers:{'Cache-Control':'no-store'}})
export async function POST(req:Request){
try{
check(req.headers.get('x-festival')==='1')
const demo=true
check(Number(req.headers.get('content-length')||0)<64000,'Use apenas dados de teste.')
const db=env.DB,q=(sql,...args)=>{
const s=demo?sql.replace(/\b(config|orders|tickets|votes|pies|buyers|pin_limits)\b/g,'sandbox_$1'):sql
const stmt=db.prepare(s)
return args.length?stmt.bind(...args):stmt
},all=async(...args)=>(await q(...args).all()).results
const user=req.headers.get('oai-authenticated-user-id')
const f=await req.formData(),{action:a,id,names,pix,recipient,phase,category,name,file}=Object.fromEntries(f)
const cfg=await q('select * from config where id=1').first(),admin=!!user&&user===cfg?.owner
const now=Date.now()
const staffPassword=f.get('staffPassword')
let tester=false
if(!admin&&demo&&staffPassword){
check(!!env.FESTIVAL_TEAM_PASSWORD,'Acesso da equipe indisponível.')
const origin=req.headers.get('cf-connecting-ip')||user||'local'
const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(origin))
const key='staff-'+btoa(String.fromCharCode(...new Uint8Array(digest)))
const counter=await q('insert into pin_limits values(?,1,?) on conflict(phone) do update set attempts=case when until_ms<=? then 1 else attempts+1 end,until_ms=case when until_ms<=? then excluded.until_ms else until_ms end returning attempts',key,now+300000,now,now).first()
check(counter.attempts<=5,'Muitas tentativas. Aguarde cinco minutos.')
check(typeof staffPassword==='string'&&staffPassword===env.FESTIVAL_TEAM_PASSWORD,'Senha administrativa incorreta.')
await q('delete from pin_limits where phone=?',key).run()
tester=true
}
const staff=admin||tester
const phone=String(f.get('phone')||'').replace(/[\s()+.-]/g,'').replace(/^55(?=\d{10,11}$)/,'')
const pin=f.get('pin'),token=f.get('token')
const validPhone=()=>check(typeof phone==='string'&&/^\d{10,11}$/.test(phone),'Informe o WhatsApp com DDD.')
const validPin=()=>check(typeof pin==='string'&&/^\d{4}$/.test(pin),'Use quatro números no PIN.')
const hash=async(value,salt)=>{
const enc=new TextEncoder()
const key=await crypto.subtle.importKey('raw',enc.encode(value),'PBKDF2',false,['deriveBits'])
const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations:100000},key,256)
return btoa(String.fromCharCode(...new Uint8Array(bits)))
}
const auth=async(mode)=>{
validPhone();validPin()
const limit=await q('insert into pin_limits values(?,1,?) on conflict(phone) do update set attempts=case when until_ms<=? then 1 else attempts+1 end,until_ms=case when until_ms<=? then excluded.until_ms else until_ms end returning attempts',phone,now+900000,now,now).first()
check(limit.attempts<=5,'Muitas tentativas. Aguarde 15 minutos ou solicite a recuperação.')
const buyer=await q('select salt,digest from buyers where phone=?',phone).first()
const salt=buyer?.salt||uid(),digest=await hash(pin,salt)
const msg='Confira o WhatsApp com DDD e o PIN. Se precisar, solicite um novo PIN ou procure a liderança jovem.'
if(buyer?.digest)check(buyer.digest===digest,msg)
else{
check((mode==='verify'||mode==='create')&&!await q('select 1 from orders where phone=? limit 1',phone).first(),msg)
if(mode==='create'){
const created=await q('insert or ignore into buyers(phone,salt,digest) select ?,?,? where not exists(select 1 from orders where phone=?)',phone,salt,digest,phone).run()
check(created.meta.changes,msg)
}
}
await q('delete from pin_limits where phone=?',phone).run()
}
if(['lookup','recover','cash','buy','verify','retry'].includes(a)){
const origin=req.headers.get('cf-connecting-ip')||user||'local'
const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(origin+'-'+Math.floor(now/600000)))
const key='lookup-'+btoa(String.fromCharCode(...new Uint8Array(digest)))
const limit=await q('insert into pin_limits values(?,1,?) on conflict(phone) do update set attempts=attempts+1 returning attempts',key,now+600000).first()
check(limit.attempts<=90,'Muitas consultas. Aguarde dez minutos ou procure a liderança jovem.')
if(limit.attempts===1)await q("delete from pin_limits where until_ms<?",now).run()
}
if(a==='lookup'||a==='verify'){
await auth(a)
if(a==='verify')return json(true)
return json(await all('select id,status,created,json_array_length(names) as amount from orders where phone=? order by created desc',phone))
}
if(a==='recover'){
validPhone()
await q('insert into buyers(phone,requested) select ?,? where exists(select 1 from orders where phone=?) on conflict(phone) do update set requested=coalesce(requested,excluded.requested)',phone,now,phone).run()
return json(true)
}
if(a==='issue'){
check(admin);validPhone()
const secret=uid()
const result=await q('update buyers set token=?,expires=? where phone=? and requested is not null',await hash(secret,phone),now+1800000,phone).run()
check(result.meta.changes,'Solicitação não encontrada.')
return json({secret})
}
if(a==='reset'){
validPhone();validPin()
check(typeof token==='string'&&token.length===36,'Link inválido.')
const salt=uid()
const result=await q('update buyers set salt=?,digest=?,token=null,requested=null,expires=null where phone=? and token=? and expires>?',salt,await hash(pin,salt),phone,await hash(token,phone),now).run()
check(result.meta.changes,'Link inválido ou expirado. Solicite outro à equipe.')
await q('delete from pin_limits where phone=?',phone).run()
return json(true)
}
if(a==='editPhone'){
check(admin);validPhone()
const saved=await q("update orders set phone=? where id=? and phone=?",phone,id,f.get('previous')).run()
check(saved.meta.changes,'Atualize os pedidos e tente novamente.')
return json(true)
}
if(a==='info')return json({admin,signedIn:!!user,pix:'SIMULACAO',phase:cfg?.phase||'Fechada'})
if(a==='order'){
if(!staff||phone)await auth('lookup')
const o=await q("select id,status,names,method from orders where id=? and (phone=? or ?=1)",id,phone,staff&&!phone?1:0).first()
check(o,'Pedido não encontrado.')
return json({...o,tickets:await all('select * from tickets where oid=?',id)})
}
if(a==='ticket'||a==='vote'){
const t=await q('select id,name,entered,code from tickets where id=?',id).first()
check(t,'Ingresso não encontrado.')
if(a==='vote'){
const r=await q("insert or ignore into votes select t.id,p.category,p.id from tickets t,pies p,config c where t.id=? and t.entered is not null and c.phase='Aberta' and p.id=?",id,f.get('pie')).run()
check(r.meta.changes,'Voto indisponível ou já registrado.')
}
return json({...t,phase:cfg.phase,pies:await all('select * from pies'),votes:await all('select * from votes where ticket=?',id)})
}
if(a==='scores'||a==='panel'){
check(staff||a==='scores'&&cfg?.phase==='Encerrada')
const pies=await all("select p.*,count(v.ticket) total from pies p left join votes v on v.pie=p.id group by p.id order by total desc,p.name")
if(a==='scores')return json({pies})
if(tester)return json({tester:true,requests:[],pies,orders:await all("select id,names,status,created,method,case when proof like 'teste-%' then proof else '' end proof from orders order by created desc"),tickets:await all('select oid,name,entered,code from tickets')})
return json({requests:await all('select phone,requested,expires from buyers where requested is not null order by requested'),pies,orders:await all('select * from orders order by created desc'),tickets:await all('select * from tickets')})
}
if(a==='cash'||a==='buy'||a==='manual'||a==='retry'){
const cash=a==='cash',manual=a==='manual',retry=a==='retry',oid=retry?id:uid()
if(manual)check(staff)
else if(cash)check(cfg,'A equipe ainda precisa ativar a administração.')
else{
check(cfg,'Ambiente de teste indisponível.')
if(!demo)check(file?.size>0&&file.size<=5000000&&['image/jpeg','image/png','application/pdf','image/webp'].includes(file.type),'Envie imagem ou PDF de até 5 MB.')
}
let list=[]
if(!retry){
list=JSON.parse(names)
check(Array.isArray(list)&&list.length&&list.length<=20&&list.every(n=>typeof n==='string'&&n.trim().length>=2&&n.length<=90),'Confira os nomes.')
check(manual||/^\d{10,11}$/.test(phone),'Confira o WhatsApp.')
}
if(manual&&phone)validPhone()
if(!manual&&!retry)await auth('create')
if(retry&&!admin){await auth('lookup');check(await q('select id from orders where id=? and phone=?',oid,phone).first())}
const proof=manual||cash?'':demo?'teste-'+uid():uid()
if(!demo&&!manual&&!cash)await env.BUCKET.put(proof,await file.arrayBuffer(),{httpMetadata:{contentType:file.type}})
if(retry){
const r=await q("update orders set proof=?,status='Pendente' where id=? and status='Reenviar' and (phone=? or ?=1)",proof,oid,phone,admin?1:0).run()
check(r.meta.changes)
}else{
await db.batch([q("insert into orders(id,phone,names,status,created,proof,method) values(?,?,?,?,?,?,?)",oid,phone||'',names,manual?'Confirmado':'Pendente',Date.now(),proof,cash||manual?'Dinheiro':'Pix'),...manual?list.map(n=>q('insert into tickets values(?,?,?,?,null)',uid(),uid(),oid,n)):[]])
}
return json({id:oid})
}
check(admin||tester&&['approve','reject','resend','enter','add','remove','phase','proof'].includes(a))
if(a==='restart'&&demo){
await db.batch([q("delete from votes"),q("delete from pies"),q("update config set phase='Fechada'")])
}else if(a==='config'){
check(!demo)
check(pix?.trim()&&recipient?.trim(),'Preencha os dois campos.')
await q('update config set pix=?,recipient=?',pix.trim(),recipient.trim()).run()
}else if(a==='proof'){
check(await q('select id from orders where proof=?',id).first())
if(id.startsWith('teste-'))return new Response('IBN • Festival de Tortas • Simulação de Pix sem valor financeiro.',{headers:{'Content-Type':'text/plain','Cache-Control':'no-store'}})
check(admin)
const obj=await env.BUCKET.get(id)
check(obj,'Arquivo não encontrado.')
return new Response(obj.body,{headers:{'Content-Type':obj.httpMetadata.contentType,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Disposition':'attachment'}})
}else if(a==='approve'){
const o=await q("select * from orders where id=? and status='Pendente'",id).first()
check(o,'Pedido já processado.')
const r=await db.batch([...JSON.parse(o.names).map(n=>q("insert into tickets select ?,?,id,?,null from orders where id=? and status='Pendente' and proof=?",uid(),uid(),n,id,f.get('proof'))),q("update orders set status='Confirmado' where id=? and status='Pendente' and proof=?",id,f.get('proof'))])
check(r[0].meta.changes,'Atualize o pedido.')
}else if(a==='reject'||a==='resend'){
if(a==='resend')check(await q("select id from orders where id=? and proof<>''",id).first(),'Pedido sem comprovante Pix.')
await q("update orders set status=? where id=? and status='Pendente'",a==='reject'?'Recusado':'Reenviar',id).run()
}else if(a==='enter'){
const r=await q('update tickets set entered=? where code=? and entered is null returning name',Date.now(),id).first()
check(r,(await q('select name from tickets where code=?',id).first())?'Entrada já registrada.':'Ingresso inválido.')
return json({message:'Entrada autorizada • '+r.name})
}else if(a==='add'){
check(['Doce','Salgada'].includes(category)&&name?.trim()&&cfg.phase==='Fechada','Cadastre antes da abertura.')
await q('insert into pies values(?,?,?)',uid(),category,name.trim()).run()
}else if(a==='remove'){
await q("delete from pies where id=? and exists(select 1 from config where phase='Fechada')",id).run()
}else if(a==='phase'){
check((phase==='Aberta'&&cfg.phase==='Fechada'&&(await all('select distinct category from pies')).length===2)||(phase==='Encerrada'&&cfg.phase==='Aberta'),'Cadastre as duas categorias e confira a fase.')
await q('update config set phase=? where phase=?',phase,cfg.phase).run()
}else check(false)
return json(true)
}catch(e){return json({error:/D1|R2|SQL|TypeError/.test(e.message)?'Não foi possível salvar. Confira os dados e tente novamente.':e.message})}
}

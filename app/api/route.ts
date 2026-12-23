// @ts-nocheck
import {env} from 'cloudflare:workers'
const uid=()=>crypto.randomUUID()
function check(ok,msg="Acesso restrito."){if(!ok)throw new Error(msg)}
const json=x=>Response.json(x,{headers:{'Cache-Control':'no-store'}})
export async function POST(req:Request){
try{
check(req.headers.get('x-festival')==='1')
check(req.headers.get('x-festival-mode')==='oficial-2027','Atualize a página para acessar a versão oficial.')
check(Number(req.headers.get('content-length')||0)<5100000,'Envie um comprovante de até 5 MB.')
const db=env.DB,q=(sql,...args)=>{
const s=sql.replace(/\b(config|orders|tickets|votes|pies|buyers|pin_limits)\b/g,'festival27_$1')
const stmt=db.prepare(s)
return args.length?stmt.bind(...args):stmt
},all=async(...args)=>(await q(...args).all()).results
const user=req.headers.get('oai-authenticated-user-id')
const f=await req.formData(),{action:a,id,names,pix,recipient,phase,category,name,file}=Object.fromEntries(f)
let cfg=await q('select * from config where id=1').first()
if(!cfg){
 await q('insert or ignore into config(id) values(1)').run()
 cfg=await q('select * from config where id=1').first()
}
const now=Date.now()
const staffPassword=f.get('staffPassword')
let admin=false
if(staffPassword){
check(!!env.FESTIVAL_TEAM_PASSWORD,'Acesso da equipe indisponível.')
const origin=req.headers.get('cf-connecting-ip')||user||'local'
const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(origin))
const key='staff-'+btoa(String.fromCharCode(...new Uint8Array(digest)))
const counter=await q('insert into pin_limits values(?,1,?) on conflict(phone) do update set attempts=case when until_ms<=? then 1 else attempts+1 end,until_ms=case when until_ms<=? then excluded.until_ms else until_ms end returning attempts',key,now+300000,now,now).first()
check(counter.attempts<=5,'Muitas tentativas. Aguarde cinco minutos.')
check(typeof staffPassword==='string'&&staffPassword===env.FESTIVAL_TEAM_PASSWORD,'Senha administrativa incorreta.')
await q('delete from pin_limits where phone=?',key).run()
admin=true
}
const staff=admin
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
if(a==='verify')return json({pix:cfg.pix,recipient:cfg.recipient})
return json(await all('select id,status,issuance,created,json_array_length(names) as amount from orders where phone=? order by created desc',phone))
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
if(a==='info')return json({admin,signedIn:!!user,phase:cfg?.phase||'Fechada'})
if(a==='order'){
if(!staff||phone)await auth('lookup')
const o=await q("select id,status,names,method,issuance from orders where id=? and (phone=? or ?=1)",id,phone,staff&&!phone?1:0).first()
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
return json({pix:cfg.pix,recipient:cfg.recipient,requests:await all('select phone,requested,expires from buyers where requested is not null order by requested'),pies,orders:await all('select * from orders order by created desc'),tickets:await all('select * from tickets')})
}
if(a==='cash'||a==='buy'||a==='manual'||a==='retry'){
const cash=a==='cash',manual=a==='manual',retry=a==='retry',oid=retry?id:uid()
if(manual)check(staff)
else if(cash)check(cfg,'A equipe ainda precisa ativar a administração.')
else{
check(retry||cfg?.pix&&cfg.recipient,'O Pix ainda não está disponível.')
check(file?.size>0&&file.size<=5000000&&['image/jpeg','image/png','application/pdf','image/webp'].includes(file.type),'Envie imagem ou PDF de até 5 MB.')
const header=new Uint8Array(await file.slice(0,12).arrayBuffer())
const starts=(...bytes)=>bytes.every((v,i)=>header[i]===v)
check(file.type==='image/jpeg'?starts(255,216,255):file.type==='image/png'?starts(137,80,78,71,13,10,26,10):file.type==='application/pdf'?starts(37,80,68,70,45):starts(82,73,70,70)&&String.fromCharCode(...header.slice(8))==='WEBP','Selecione um comprovante em PDF, JPG, PNG ou WebP.')
}
let list=[]
if(!retry){
list=JSON.parse(names)
check(Array.isArray(list)&&list.length&&list.length<=20&&list.every(n=>typeof n==='string'&&n.trim().length>=2&&n.length<=90),'Confira os nomes.')
check(manual||/^\d{10,11}$/.test(phone),'Confira o WhatsApp.')
}
if(manual){
 validPhone()
 const issuance=f.get('issuance')||'Venda'
 const method=issuance==='Cortesia'?'Cortesia':f.get('method')||'Dinheiro'
 check(['Venda','Doação','Cortesia'].includes(issuance)&&
  (issuance==='Cortesia'||['Pix','Dinheiro'].includes(method)),'Confira o tipo de emissão e o pagamento.')
 const chosen=f.get('initialPin')
 check(!chosen||typeof chosen==='string'&&/^\d{4}$/.test(chosen),'Escolha um PIN de quatro números.')
 const code=chosen||String(crypto.getRandomValues(new Uint32Array(1))[0]%10000).padStart(4,'0')
 const salt=uid(),digest=await hash(code,salt)
 const results=await db.batch([
  q("insert into buyers(phone,salt,digest) values(?,?,?) on conflict(phone) do update set salt=excluded.salt,digest=excluded.digest,requested=null,token=null,expires=null where digest is null",phone,salt,digest),
  q("insert into orders(id,phone,names,status,created,proof,method,issuance) values(?,?,?,'Confirmado',?,'',?,?)",oid,phone,names,now,method,issuance),
  ...list.map(n=>q('insert into tickets values(?,?,?,?,null)',uid(),uid(),oid,n.trim()))
 ])
 return json({id:oid,initialPin:results[0].meta.changes?code:null})
}
if(!retry)await auth('create')
if(retry){
check(!admin);await auth('lookup')
check(await q("select id from orders where id=? and phone=? and status='Reenviar' and method='Pix'",oid,phone).first(),'Atualize seu pedido.')
}
const proof=cash?'':'festival27/'+oid+'/'+uid()
if(proof){
 const stored=await env.BUCKET.put(proof,await file.arrayBuffer(),{httpMetadata:{contentType:file.type}})
 check(stored,'Não foi possível salvar o comprovante. Tente novamente.')
}
try{
if(retry){
const r=await q("update orders set proof=?,status='Pendente' where id=? and status='Reenviar' and (phone=? or ?=1)",proof,oid,phone,admin?1:0).run()
check(r.meta.changes)
}else{
await q("insert into orders(id,phone,names,status,created,proof,method) values(?,?,?,'Pendente',?,?,?)",oid,phone,names,now,proof,cash?'Dinheiro':'Pix').run()
}
}catch(err){
 if(proof && !await q('select 1 from orders where proof=?',proof).first())await env.BUCKET.delete(proof)
 throw err
}
return json({id:oid})
}
check(admin)
if(a==='config'){
check(typeof pix==='string'&&typeof recipient==='string'&&pix.trim()&&recipient.trim()&&pix.length<=150&&recipient.length<=160,'Preencha os dois campos.')
const probe='checks/'+uid()
try{
 await env.BUCKET.put(probe,new Uint8Array([73,66,78]))
 const saved=await env.BUCKET.get(probe)
 check(saved && await new Response(saved.body).text()==='IBN')
} catch {throw Error('Não foi possível verificar o armazenamento dos comprovantes. Pix não alterado.')}
finally{await env.BUCKET.delete(probe)}
await q('update config set pix=?,recipient=?',pix.trim(),recipient.trim()).run()
}else if(a==='proof'){
check(await q('select id from orders where proof=?',id).first())
check(id.startsWith('festival27/'))
const obj=await env.BUCKET.get(id)
check(obj,'Arquivo não encontrado.')
return new Response(obj.body,{headers:{'Content-Type':obj.httpMetadata.contentType,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Disposition':'attachment'}})
}else if(a==='approve'){
const o=await q("select * from orders where id=? and status='Pendente'",id).first()
check(o,'Pedido já processado.')
if(o.method==='Pix')check(o.proof && await env.BUCKET.head(o.proof),'Comprovante indisponível. Solicite o reenvio.')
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

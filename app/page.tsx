// @ts-nocheck
'use client'
import {useState as state,useEffect,useRef} from 'react'
import {Banknote,QrCode,Ticket,MapPin,Clock3,CalendarDays,Minus,Plus,X,Menu,Copy,ChevronDown,LockKeyhole,ScanLine,Trophy,Heart,MessageCircle,Download,RefreshCw,Mail} from 'lucide-react'
import {Comprovante} from './Comprovante'
import {Emissao} from './Emissao'
import {Tutorial} from './Tutorial'
import {Bilhete} from './bilhete'


const addr='Rua Guaraciaba Passos, 1005, Centro • Mateus Leme, MG'
const cats=['Doce','Salgada']
const link=(kind,id)=>location.origin+'/#'+kind+'='+id
async function api(action,data={}){
let f=new FormData()
Object.entries({...data,action}).forEach(([k,v])=>f.set(k,v))
const r=await fetch('/api',{method:'POST',headers:{'x-festival':'1','x-festival-mode':'oficial-2027'},body:f})
if(!r.ok)throw Error('Falha de conexão. Tente novamente.')
if(action==='proof'&&!r.headers.get('content-type')?.includes('json')){
const b=await r.blob()
if(data.preview)return b
const a=document.createElement('a')
a.href=URL.createObjectURL(b);a.download='comprovante.'+(b.type.startsWith('text/plain')?'txt':b.type.split('/')[1]);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);return
}
const v=await r.json();if(v.error)throw Error(v.error);return v
}
function Scanner({onCode}){
const video=useRef(null),[err,E]=state('')
useEffect(()=>{let stop=false,stream
async function scan(){
try{
stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
const read=(await import('jsqr')).default
if(stop){stream.getTracks().forEach(t=>t.stop());return}
const v=video.current,c=document.createElement('canvas'),ctx=c.getContext('2d',{willReadFrequently:true})
v.srcObject=stream;await v.play()
function frame(){if(stop)return;if(!v.videoWidth||!v.videoHeight){setTimeout(frame,150);return}c.width=600;c.height=600*v.videoHeight/v.videoWidth;ctx.drawImage(v,0,0,c.width,c.height)
const code=read(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height)
if(code)onCode(code.data);else setTimeout(frame,180)}
frame()
}catch(e){stream?.getTracks().forEach(t=>t.stop());E(e.name==='NotAllowedError'?'Permita a câmera no navegador ou envie uma foto do QR Code.':'Câmera indisponível. Use uma foto do QR Code ou busque pelo nome.')}}
scan();return()=>{stop=true;stream?.getTracks().forEach(t=>t.stop())}},[])
return err?<p>{err}</p>:<video autoPlay muted playsInline ref={video}/>
}
function Star(){return <svg viewBox="0 0 60 70" className="star"><path d="M30 0Q33 33 60 35Q33 37 30 70Q27 37 0 35Q27 33 30 0" fill="currentColor"/></svg>}
export default function Home(){
const staffKey=useRef('')
const [receipt,view]=state(null)
const [issuedAccess,showAccess]=state(null)
const staffApi=(action,params={})=>api(action,{...params,staffPassword:staffKey.current})
const [n,N]=state(1),[page,P]=state(''),[info,I]=state({}),[names,A]=state([]),[phone,H]=state(''),[data,D]=state({}),[message,M]=state(''),[busy,B]=state(false),[query,Q]=state(''),[scan,S]=state(false),[tab,T]=state('Pedidos'),[menu,U]=state(false),dlg=useRef(null)
const [pin,setPin]=state(''),[issued,setIssued]=state({}),[secret,setSecret]=state('')
const [repeat,R]=state(''),[list,setList]=state([])
const normalize=value=>value.replace(/[\s()+.-]/g,'').replace(/^55(?=\d{10,11}$)/,'')
const digits=()=>normalize(phone)
const credentials=()=>({phone:digits(),pin})
const phoneInput=<label>WhatsApp com DDD<input required type="tel" autoComplete="tel" placeholder="(31) 99999-9999" value={phone} onChange={e=>H(e.target.value)}/></label>
const pinInput=title=><label>{title}<input required type="password" inputMode="numeric" autoComplete={page==='Meus ingressos'?'current-password':'new-password'} pattern="[0-9]{4}" maxLength={4} value={pin} placeholder="••••" onChange={e=>setPin(e.target.value.replace(/\D/g,''))}/></label>
const steps=['Participantes','Pagamento','Confirmação','Pedido']
const step=['Participantes','Pagamento','Dinheiro','Pagamento via Pix','Pedido'].includes(page)?(page==='Dinheiro'||page==='Pagamento via Pix'?2:steps.indexOf(page)):-1
const nav=p=>{view(null);if(p!=='Pedido')showAccess(null);if(!p||p==='Meus ingressos'||p==='Recuperar PIN')setPin('')
if(!p){I(i=>({...i,pix:'',recipient:''}));staffKey.current='';T('Pedidos');setSecret('');setIssued({});setList([]);H('');R('');A([]);D({})}
M('');P(p);S(false);U(false)}
async function run(fn){if(busy)return;B(true);M('');try{await fn()}catch(e){M(e.message)}finally{B(false)}}
const refresh=async()=>{const i=await api('info');I(i);return i}
const order=async id=>{D(await staffApi('order',staffKey.current?{id}:{id,...credentials()}));nav('Pedido')}
const ticket=async id=>{D(await api('ticket',{id}));nav('Ingresso')}
const panel=async()=>{await refresh();if(staffKey.current){D(await staffApi('panel'));nav('Equipe')}else nav('Administração')}
const team=(action,params={},msg='')=>run(async()=>{const r=await staffApi(action,params);await panel();M(r.message||msg)})
useEffect(()=>{run(async()=>{const [k,id]=location.hash.slice(1).split('=');await refresh();if(k==='redefinir'&&id){setSecret(id);history.replaceState(null,'','/');nav('Novo PIN')}if(k==='pedido'&&id)mine();if(k==='ingresso'&&id)await ticket(id)})},[])
useEffect(()=>{if(page){dlg.current?.showModal();dlg.current.scrollTop=0}else dlg.current?.close()},[page,tab])
useEffect(()=>{
 if(page!=='Pedido'||data.status!=='Pendente')return
 let active=true
 const timer=setInterval(async()=>{
 if(document.hidden)return
 try{const fresh=await staffApi('order',{id:data.id,...credentials()})
 if(active&&fresh.status!=='Pendente')D(fresh)}catch{}
 },10000)
 return()=>{active=false;clearInterval(timer)}
},[page,data.status,data.id])
const mine=()=>{nav('Meus ingressos');Q('')}
const voting=()=>run(async()=>{const i=await refresh();if(i.phase==='Encerrada'){D(await api('scores'));nav('Resultado')}else nav('Votação')})
const copy=text=>run(async()=>{await navigator.clipboard.writeText(text);M('Copiado!')})
const share=(kind,id,number='')=>{
const url=link(kind,id),text=encodeURIComponent('Festival de Tortas • '+url)
return <div className="actions"><button onClick={()=>copy(url)}><Copy/>Copiar link</button><a href={'https://wa.me/'+(number?'55'+number:'')+'?text='+text} target="_blank"><MessageCircle/>WhatsApp</a><a href={'mailto:?subject=Festival%20de%20Tortas&body='+text}><Mail/>E-mail</a></div>}
const ranking=()=>cats.map(c=><section key={c}><h3>Melhor torta {c.toLowerCase()}</h3>{data.pies?.filter(p=>p.category===c).map(p=><p className="line" key={p.id}>{p.name} <b>{p.total} votos</b>{page==='Equipe'&&info.phase==='Fechada'&&<button onClick={()=>team('remove',{id:p.id})}>Excluir</button>}</p>)}</section>)
const cashOrder=()=>run(async()=>{
const r=await api('cash',{names:JSON.stringify(names),...credentials()})

D({id:r.id,status:'Pendente',names:JSON.stringify(names),method:'Dinheiro',tickets:[]});nav('Pedido')
})
const payment=o=>o.method||(o.proof?'Pix':'Presencial')
const checkout=()=>{A(Array.from({length:n},(_,i)=>names[i]||''));nav('Participantes')}
const upload=retry=><form onSubmit={e=>{
e.preventDefault()
const file=e.currentTarget.elements.namedItem('proof').files[0]
run(async()=>{
if(!file||file.size>5000000||!file.size)throw Error('Selecione um comprovante de até 5 MB.')
const r=await api(retry?'retry':'buy',{file,id:data.id||'',names:JSON.stringify(names),...credentials()})
D({id:r.id,status:'Pendente',names:retry?data.names:JSON.stringify(names),method:'Pix',tickets:[]});nav('Pedido')
})}}>
<label>Comprovante do Pix<input type="file" name="proof" required accept="image/jpeg,image/png,image/webp,application/pdf" /></label>
<small>PDF, JPG, PNG ou WebP de até 5 MB. Envie um comprovante para o total do pedido.</small>
<button className="red" disabled={busy}>{busy?'Enviando…':'Enviar comprovante'}</button></form>
const faq=[['O que está incluso no ingresso?','Tortas doces e salgadas à vontade. Refrigerantes serão vendidos à parte.'],['Como recebo meu ingresso?','Pague via Pix ou em dinheiro. Abra “Meus ingressos” e informe o WhatsApp do comprador com DDD e o PIN de 4 dígitos. Após a confirmação, cada participante terá seu QR Code.'],['Podemos chegar em horários diferentes?','Sim. Cada participante recebe um QR Code individual, válido para uma única entrada.'],['Como funciona a votação?','Após a entrada, abra seu ingresso em “Meus ingressos”. Durante a votação, você pode escolher uma torta doce e uma salgada.'],['Para onde vai a arrecadação?','A arrecadação será destinada ao Acampamento 2027.']]
async function scanPhoto(file){
if(!file)return
try{
const read=(await import('jsqr')).default
const pic=await createImageBitmap(file)
const c=document.createElement('canvas'),scale=Math.min(1,1800/Math.max(pic.width,pic.height))
c.width=pic.width*scale;c.height=pic.height*scale
const ctx=c.getContext('2d');ctx.drawImage(pic,0,0,c.width,c.height);pic.close()
const code=read(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height)
if(!code)throw Error()
enter(code.data)
}catch{M('QR Code não encontrado. Aproxime a imagem ou pesquise o nome.')}
}
const enter=id=>{S(false);team('enter',{id})}
const tickets=data.tickets||[],orders=data.orders||[]
const units=kind=>orders.filter(o=>o.status==='Confirmado'&&o.issuance===kind).reduce((sum,o)=>sum+JSON.parse(o.names).length,0)
const free=units('Cortesia'),sponsored=units('Doação')
const gift=data.issuance==='Cortesia'||data.issuance==='Doação'
return <>
<header><div className="wrap bar"><a className="brand" href="#inicio"><img src="/farol-ibn.svg" className="farol" alt=""/>IBN Eventos</a>
<nav className={menu?'open':''}><a href="#inicio" onClick={()=>U(false)}>Início</a><button onClick={voting}>Votação</button><a href="#duvidas" onClick={()=>U(false)}>Dúvidas</a></nav>
<button className="outline" onClick={mine}><Ticket/>Meus ingressos</button><button className="menu" aria-label="Menu" onClick={()=>U(!menu)}><Menu/></button></div></header>
<main id="inicio" className="wrap">
<div className="hero"><div className="intro"><div className="date"><CalendarDays/>30 JAN 2027 <i/> <Clock3/>19H</div>
<h1>Festival de<br/><span>Tortas</span><Star/></h1>
<p className="lead">Tortas doces e salgadas à vontade!</p>
<a className="place" target="_blank" href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(addr)}><MapPin/><div><b>Igreja Batista Nacional</b><small>{addr}</small></div></a><Tutorial label="Tutorial • Como comprar e usar o ingresso" finish={checkout}/></div>
<div className="art"><div className="pratos"><img src="/tortas.webp" alt="Fatias de torta de morango e de frango sobre guardanapo xadrez"/><svg className="vapor" aria-hidden="true" viewBox="0 0 180 160">
{[36,87,136].map((x,i)=><g key={x} transform={'translate('+x+' '+[15,0,18][i]+')'}><path d="M0 135 C-30 103 29 91 4 58 S-6 22 1 8"/></g>)}
</svg></div><div className="badge"><b><sup>R$</sup>20</b>por pessoa</div></div></div>
<section className="buy"><div className="buytitle"><Ticket/><div><h2>Ingresso individual</h2><small>R$ 20,00 por pessoa</small></div></div>
<div className="quantity"><button disabled={n===1} aria-label="Diminuir quantidade" onClick={()=>N(n-1)}><Minus/></button><b key={n}>{n}</b><button aria-label="Aumentar quantidade" disabled={n===20} onClick={()=>N(n+1)}><Plus/></button></div>
<div className="total" aria-live="polite"><small>Total</small><strong>R$ {n*20},00</strong></div>
<button className="red" onClick={checkout}>Comprar {n===1?'ingresso':'ingressos'}</button></section>
<div className="benefit"><Heart/>Em prol do Acampamento 2027</div>
</main><div className="checks"/>
<section id="duvidas"><h2>Dúvidas frequentes</h2>{faq.map(([q,a])=><details key={q}><summary>{q}<ChevronDown/></summary><p>{a}</p></details>)}</section>
<footer><b>IBN Mateus Leme • LEDS</b><button onClick={()=>run(panel)}><LockKeyhole/>Área da equipe</button></footer>
{message&&!page&&<button className="toast" onClick={()=>M('')}>{message} ×</button>}
<dialog ref={dlg} onCancel={e=>{e.preventDefault();if(!busy)nav('')}} onClick={e=>{if(!busy&&e.target===dlg.current)nav('')}}><div className="inside">
<div className="line"><h2>{page}</h2><button aria-label="Fechar" disabled={busy} onClick={()=>nav('')}><X/></button></div>
{step>=0&&<div className="track" aria-label={'Etapa '+(step+1)+' de 4'}>{steps.map((label,i)=><span aria-current={i===step?'step':undefined} className={step>=i?'done':''} key={i}>{label}</span>)}</div>}
<div key={page} className="stage">
{message&&<p role="status">{message}</p>}
{page==='Participantes'&&<form onSubmit={e=>{e.preventDefault();run(async()=>{if(!/^\d{10,11}$/.test(digits()))throw Error('Informe o WhatsApp com DDD.');if(digits()!==normalize(repeat))throw Error('Os números não conferem. Confira o DDD e o WhatsApp.');const paymentInfo=await api('verify',credentials());I({...info,...paymentInfo});nav('Pagamento')})}}>
<b>{n} × R$ 20,00 • Total R$ {20*n},00</b>
{names.map((v,i)=><label key={i}>Nome completo • {i+1}<input required value={v} pattern=".*\S.*\S.*" maxLength={90} onChange={e=>A(names.map((x,j)=>j===i?e.target.value:x))}/></label>)}
{phoneInput}<label>Confirme o WhatsApp<input required type="tel" autoComplete="off" placeholder="Digite o número novamente" value={repeat} onChange={e=>R(e.target.value)}/></label>
{pinInput('PIN de 4 dígitos')}
<small>Na primeira compra, crie sua senha de 4 números. Use a mesma nas próximas compras.</small><Tutorial start={1} label="Entenda o WhatsApp e o PIN"/>
<button type="button" onClick={()=>nav('Recuperar PIN')}>Esqueci ou ainda não tenho PIN</button>
<button className="red" disabled={busy}>Escolher pagamento</button></form>}
{page==='Pagamento'&&<>
<h3>Total R$ {n*20},00</h3>
<button className="pay" disabled={!info.pix} onClick={()=>nav('Pagamento via Pix')}><QrCode/><span>Pix<small>{info.pix?'Pague e anexe o comprovante':'Indisponível no momento'}</small></span></button>
<button className="pay" onClick={()=>nav('Dinheiro')}><Banknote/><span>Dinheiro<small>Pague à liderança jovem</small></span></button>
<button onClick={checkout}>Editar participantes</button></>}
{page==='Dinheiro'&&<><h3>Total R$ {n*20},00</h3><p>{names.join(' • ')}</p><p>Entregue o valor à equipe do festival. Os ingressos serão liberados assim que a equipe confirmar o recebimento.</p><button className="red" disabled={busy} onClick={cashOrder}>Registrar pedido em dinheiro</button><button disabled={busy} onClick={()=>nav('Pagamento')}>Trocar forma de pagamento</button></>}
{page==='Pagamento via Pix'&&<><h3>Total R$ {n*20},00</h3>{info.pix?<><p>Beneficiário • {info.recipient}</p><small>Confira o nome no aplicativo do banco antes de pagar.</small><p className="box">{info.pix}</p><button onClick={()=>copy(info.pix)}><Copy/>Copiar chave Pix</button>{upload(false)}</>:<p>As vendas ainda não abriram. A equipe está preparando o Pix.</p>}<button disabled={busy} onClick={()=>nav('Pagamento')}>Trocar forma de pagamento</button></>}
{page==='Meus ingressos'&&<form onSubmit={e=>{e.preventDefault();run(async()=>{
const found=await api('lookup',credentials())
if(!found.length)throw Error('Nenhum pedido encontrado. Confira o WhatsApp e o DDD. Se o número foi cadastrado errado, entre em contato com a liderança jovem para corrigir.')
setList(found)
if(found.length===1)await order(found[0].id)
else nav('Meus pedidos')
})}}>
<Tutorial start={2} label="O que é o PIN?"/>{phoneInput}{pinInput('PIN de 4 dígitos')}
<button className="red" disabled={busy}>{busy?'Buscando…':'Buscar ingressos'}</button>
<button type="button" onClick={()=>nav('Recuperar PIN')}>Esqueci ou ainda não tenho PIN</button>
</form>}
{page==='Meus pedidos'&&<>{list.map(o=><button className="pay" key={o.id} onClick={()=>run(()=>order(o.id))}><Ticket/><span>{o.issuance&&o.issuance!=='Venda'?o.issuance+' • ':''}{o.amount} {o.amount===1?'ingresso':'ingressos'} • {o.status}<small>{new Date(o.created).toLocaleString('pt-BR')}</small></span></button>)}<button onClick={mine}>Consultar outro número</button></>}
{page==='Recuperar PIN'&&<form onSubmit={e=>{e.preventDefault();run(async()=>{await api('recover',{phone:digits()});nav('Solicitação enviada')})}}>
<p>Informe o WhatsApp usado na compra. A equipe enviará um link para criar um novo PIN se houver pedidos nesse número.</p>
{phoneInput}<button disabled={busy} className="red">Pedir link à equipe</button><button type="button" onClick={mine}>Voltar</button></form>}
{page==='Solicitação enviada'&&<><p>Se o número estiver cadastrado, aguarde o contato da equipe pelo WhatsApp. O envio é manual.</p><button onClick={mine}>Voltar aos ingressos</button></>}
{page==='Novo PIN'&&<form onSubmit={e=>{e.preventDefault();const repeat=e.target.repeat.value;run(async()=>{
if(pin!==repeat)throw Error('Os PINs precisam ser iguais.')
await api('reset',{...credentials(),token:secret});setSecret('');mine();M('PIN salvo. Entre com seu novo PIN.')})}}>
{phoneInput}{pinInput('Novo PIN de 4 dígitos')}<label>Confirme o PIN<input required type="password" autoComplete="new-password" inputMode="numeric" name="repeat" pattern="[0-9]{4}" maxLength={4}/></label>
<button className="red" disabled={busy}>Salvar PIN</button></form>}
{page==='Pedido'&&<>
{staffKey.current&&<button className="outline" onClick={()=>run(async()=>{T('Pedidos');await panel()})}>Voltar ao painel</button>}
{issuedAccess?.id===data.id&&<section className="box"><b>WhatsApp • {issuedAccess.phone}</b>
{issuedAccess.initialPin?<><h3>PIN • {issuedAccess.initialPin}</h3><p>Este PIN aparece apenas agora. Informe-o em particular ao titular do número.</p></>:<p>O PIN desse número foi mantido. Se a pessoa esqueceu, use a recuperação de PIN.</p>}
<p>Para consultar, abra “Meus ingressos” com o WhatsApp e o PIN.</p>
<button onClick={()=>showAccess(null)}>Ocultar dados de acesso</button></section>}
<h3>{gift?data.issuance+' • Ingressos liberados':data.status==='Pendente'?'Aguardando confirmação':data.status==='Reenviar'?'Envie outro comprovante':data.status==='Confirmado'?'Pagamento confirmado':data.status}</h3>
{!gift&&['Pendente','Confirmado'].includes(data.status)&&<div className="progress-order"><span>✓ Pedido recebido</span><span>{data.status==='Confirmado'?'✓ Pagamento confirmado':'2. Em análise'}</span><span>{data.status==='Confirmado'?'✓ Ingressos liberados':'3. Liberação'}</span></div>}
{data.status==='Pendente'&&<div className="stub">
{data.method==='Pix'&&<p>Recebemos seu comprovante! A liderança jovem vai conferir o pagamento e liberar seus ingressos.</p>}
{data.method==='Dinheiro'&&<p><b>Pagamento em dinheiro • R$ {JSON.parse(data.names).length*20},00</b><br/>Entregue o valor à equipe e informe seu nome.</p>}
<b>Acompanhe em “Meus ingressos” com o WhatsApp e o PIN da compra.</b>
<p>Após a confirmação do pagamento, os ingressos aparecerão aqui automaticamente.</p>
</div>}
{!tickets.length&&<p>{JSON.parse(data.names).join(' • ')}</p>}
{data.status==='Reenviar'&&!staffKey.current&&upload(true)}
{tickets.map(t=><section key={t.id}><Bilhete item={t}/>
<button className="outline" onClick={()=>run(()=>ticket(t.id))}><Ticket/>Abrir ingresso e votação</button>
{share('ingresso',t.id)}</section>)}
<hr/><div className="actions">{list.length>1&&<button onClick={()=>nav('Meus pedidos')}>Voltar aos pedidos</button>}<button onClick={()=>run(()=>order(data.id))}><RefreshCw/>Atualizar</button></div>
</>}
{page==='Ingresso'&&<><Bilhete item={data}/>{share('ingresso',data.id)}<button onClick={()=>run(()=>ticket(data.id))}><RefreshCw/>Atualizar ingresso</button>
{data.phase==='Encerrada'?<button onClick={voting}>Ver resultado</button>:!data.entered?<p>Votação disponível após a entrada e a abertura pela equipe.</p>:data.phase!=='Aberta'?<p>Votação ainda fechada.</p>:cats.map(c=><section key={c}><h3>Melhor torta {c.toLowerCase()}</h3>{data.votes.some(v=>v.category===c)?'Voto registrado':data.pies.filter(p=>p.category===c).map(p=><button key={p.id} onClick={()=>confirm('Confirmar voto em '+p.name+'?')&&run(async()=>D(await api('vote',{id:data.id,pie:p.id})))}>{p.name}</button>)}</section>)}</>}
{page==='Votação'&&<><h3>{info.phase==='Aberta'?'Votação aberta':'A votação ainda não começou'}</h3><p>Após entrar no evento, abra seu ingresso para votar em uma torta doce e uma salgada.</p><button className="red" onClick={mine}>Meus ingressos</button></>}
{page==='Resultado'&&ranking()}
{page==='Administração'&&<>
<form onSubmit={e=>{e.preventDefault();const staffPassword=e.currentTarget.elements.namedItem('staffPassword').value
run(async()=>{const result=await api('panel',{staffPassword});staffKey.current=staffPassword;D(result);T('Pedidos');nav('Equipe')})}}>
<label>Senha administrativa<input autoFocus required type="password" name="staffPassword" autoCapitalize="none" spellCheck={false} placeholder="Digite a senha da equipe" autoComplete="current-password"/></label><small>O PIN de 4 números é exclusivo para os ingressos.</small>
<button type="submit" className="red" disabled={busy}>{busy?'Verificando…':'Entrar no painel'}</button></form>
</>}
{page==='Equipe'&&<>
<div className="line"><b>Administração</b><button className="outline" onClick={()=>nav('')}>Sair do painel</button></div>
<div className="actions tabs">{['Pedidos','Portaria','Emitir','Tortas','Pix','Acessos'].map(t=><button key={t} className={tab===t?'active':''} onClick={()=>{T(t);Q('');S(false);M('')}}>{t}{t==='Acessos'&&data.requests?.length>0?' ('+data.requests.length+')':''}</button>)}<button aria-label="Atualizar painel" onClick={()=>run(panel)}><RefreshCw/></button></div>
{tab==='Acessos'&&<>
<h3>Recuperação de PIN</h3>
<p>Envie o link somente para o WhatsApp cadastrado. Ele vale por 30 minutos e só pode ser usado uma vez.</p>
{!data.requests?.length&&<p>Nenhuma solicitação pendente.</p>}
{data.requests?.map(r=><section key={r.phone} className="box"><b>{r.phone}</b><small>Pedido em {new Date(r.requested).toLocaleString('pt-BR')}</small>
{issued.phone===r.phone&&issued.until>Date.now()?<a className="red" target="_blank" rel="noopener noreferrer" href={'https://wa.me/55'+r.phone+'?text='+encodeURIComponent('Festival de Tortas • Crie seu novo PIN em até 30 minutos. Não compartilhe este link. '+link('redefinir',issued.secret))}><MessageCircle/>Abrir WhatsApp</a>:
<button disabled={busy} onClick={()=>run(async()=>{const x=await staffApi('issue',{phone:r.phone});setIssued({...x,phone:r.phone,until:Date.now()+1800000})})}>{r.expires>Date.now()?'Substituir link anterior':'Gerar link de recuperação'}</button>}</section>)}
</>}
{tab==='Pix'&&<form onSubmit={e=>{e.preventDefault();team('config',Object.fromEntries(new FormData(e.target)),'Pix salvo. Armazenamento de comprovantes verificado.')}}><label>Chave Pix<input required name="pix" maxLength={150} defaultValue={data.pix}/></label><label>Beneficiário<input required name="recipient" maxLength={160} defaultValue={data.recipient}/></label><button className="red" disabled={busy}>Salvar Pix</button></form>}
{tab==='Emitir'&&<Emissao busy={busy} submit={params=>run(async()=>{
const result=await staffApi('manual',params)
showAccess({...result,phone:params.phone})
D({id:result.id,method:params.method,issuance:params.issuance,status:'Confirmado',names:params.names,tickets:[]})
nav('Pedido')
D(await staffApi('order',{id:result.id}))
})}/>}
{receipt&&<Comprovante {...receipt} close={()=>view(null)}/>}
{tab==='Pedidos'&&<>{!data.pix&&<button className="outline" onClick={()=>T('Pix')}>Cadastrar chave Pix para receber pagamentos</button>}<p><b>{tickets.length} emitidos • R$ {(tickets.length-free)*20},00 arrecadados</b></p><p>{tickets.length-free-sponsored} vendidos • {sponsored} doados com pagamento • {free} cortesias</p><p>{orders.filter(o=>o.status==='Pendente').length} pendentes • {orders.filter(o=>o.status==='Confirmado').length} confirmados • {tickets.filter(t=>t.entered).length} entradas</p>
<div className="box">{['Dinheiro','Pix','Presencial'].map(m=>{
const total=orders.filter(o=>o.status==='Confirmado'&&payment(o)===m).reduce((sum,o)=>sum+20*JSON.parse(o.names).length,0)
return m==='Presencial'&&!total?null:<div className="line" key={m}>{m}<b>R$ {total},00</b></div>})}</div>
{orders.map(o=><section key={o.id} className="box"><b>{JSON.parse(o.names).join(', ')}</b><p>{o.issuance==='Doação'?'Doação • ':''}{payment(o)} • {o.status} • R$ {o.issuance==='Cortesia'?0:JSON.parse(o.names).length*20}{' • '+(o.phone||'Presencial')}</p>
<div className="actions">{o.proof&&<><button disabled={busy} onClick={()=>run(async()=>view({file:await staffApi('proof',{id:o.proof,preview:'1'}),title:JSON.parse(o.names).join(' • ')+' • R$ '+JSON.parse(o.names).length*20+',00'}))}>Visualizar comprovante</button>
<button disabled={busy} onClick={()=>run(()=>staffApi('proof',{id:o.proof}))}><Download/>Baixar</button></>}
{o.status==='Pendente'&&<><button onClick={()=>confirm(payment(o)==='Dinheiro'?'Você recebeu R$ '+JSON.parse(o.names).length*20+',00 em dinheiro deste pedido?':'Conferiu o crédito na conta bancária?')&&team('approve',{id:o.id,proof:o.proof})}>{payment(o)==='Dinheiro'?'Confirmar recebimento':'Aprovar Pix'}</button>{o.proof&&<button onClick={()=>team('resend',{id:o.id})}>Pedir reenvio</button>}<button onClick={()=>confirm('Recusar pedido?')&&team('reject',{id:o.id})}>Recusar</button></>}
<button onClick={()=>run(()=>order(o.id))}>Ver pedido</button></div>{<details><summary>Corrigir WhatsApp<ChevronDown/></summary><form onSubmit={e=>{e.preventDefault();const next=normalize(e.target.elements.namedItem('number').value);if(confirm('Transferir a consulta deste pedido para '+next+'?'))team('editPhone',{id:o.id,phone:next,previous:o.phone},'WhatsApp atualizado.') }}>
<label>Novo WhatsApp com DDD<input required type="tel" name="number" defaultValue={o.phone}/></label><button className="outline" disabled={busy}>Salvar número</button></form></details>}</section>)}</>}
{tab==='Portaria'&&<><p>{tickets.filter(t=>t.entered).length} de {tickets.length} entradas</p><button className="red" onClick={()=>{M('');S(!scan)}}><ScanLine/>{scan?'Fechar câmera':'Ler QR Code'}</button>{scan&&<Scanner onCode={enter}/>}<label>Ou selecione uma foto do QR Code<input type="file" accept="image/*" onChange={e=>{S(false);scanPhoto(e.target.files[0]);e.target.value=''}}/></label><input placeholder="Buscar por nome" value={query} onChange={e=>Q(e.target.value)}/>{tickets.filter(t=>t.name.toLowerCase().includes(query.toLowerCase())).map(t=><p key={t.id} className="line">{t.name} • {t.oid.slice(0,6)}{t.entered?' ✓ Entrou':<button disabled={busy} onClick={()=>confirm('Registrar entrada de '+t.name+'?')&&enter(t.code)}>Validar</button>}</p>)}</>}
{tab==='Tortas'&&<><h3>Votação • {info.phase}</h3>{info.phase==='Fechada'&&<form onSubmit={e=>{e.preventDefault();team('add',Object.fromEntries(new FormData(e.target)));e.target.reset()}}><select name="category">{cats.map(c=><option key={c}>{c}</option>)}</select><input placeholder="Nome da torta" required name="name"/><button className="outline">Adicionar torta</button></form>}
{info.phase!=='Encerrada'&&<button className="red" onClick={()=>confirm(info.phase==='Fechada'?'Abrir votação e fechar inscrições de tortas?':'Encerrar definitivamente e revelar resultados?')&&team('phase',{phase:info.phase==='Fechada'?'Aberta':'Encerrada'})}>{info.phase==='Fechada'?'Abrir votação':'Encerrar e divulgar'}</button>}{ranking()}</>}
</>}
</div></div></dialog></>}

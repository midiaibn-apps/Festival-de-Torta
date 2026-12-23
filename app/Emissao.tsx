'use client'
import {useState} from 'react'

export function Emissao({busy,submit}:{busy:boolean,submit:(params:Record<string,string>)=>void}){
 const [count,setCount]=useState(1)
 const [kind,choose]=useState('Venda')
 const free=kind==='Cortesia'
 return <form onSubmit={e=>{
   e.preventDefault()
   const fields=new FormData(e.currentTarget)
   const phone=String(fields.get('phone')).replace(/[\s()+.-]/g,'').replace(/^55(?=\d{10,11}$)/,'')
   const list=fields.getAll('person').map(x=>String(x).trim())
   const method=free?'Cortesia':String(fields.get('method'))
   if(!/^\d{10,11}$/.test(phone))return alert('Confira o WhatsApp com DDD.')
   if(!confirm(kind+' • '+list.join(', ')+'\nWhatsApp '+phone+'\n'+(free?'Sem cobrança.':'R$ '+list.length*20+',00 já recebidos via '+method+'.')+'\nEmitir agora?'))return
   submit({issuance:kind,method,names:JSON.stringify(list),phone,initialPin:String(fields.get('initialPin')||'')})
 }}>
 <h3>Emissão manual</h3>
 <label>Tipo de ingresso<select value={kind} onChange={e=>choose(e.target.value)}>
 <option value="Venda">Venda já paga</option><option value="Doação">Doação paga por outra pessoa</option><option value="Cortesia">Cortesia sem cobrança</option>
 </select></label>
 {!free&&<label>Pagamento já recebido<select name="method"><option>Dinheiro</option><option>Pix</option></select></label>}
 <label>Quantidade<select value={count} onChange={e=>setCount(Number(e.target.value))}>{Array.from({length:20},(_,i)=><option key={i}>{i+1}</option>)}</select></label>
 {Array.from({length:count},(_,i)=><label key={i}>Nome do participante • {i+1}<input name="person" required pattern=".*\S.*\S.*" maxLength={90}/></label>)}
 <label>WhatsApp de quem vai acessar os ingressos<input name="phone" type="tel" required autoComplete="off" placeholder="(31) 99999-9999"/></label>
 <label>PIN para novo cadastro (opcional)<input name="initialPin" type="password" inputMode="numeric" autoComplete="new-password" maxLength={4} pattern="[0-9]{4}" placeholder="••••"/></label>
 <small>Deixe em branco para gerar um PIN. Se o número já tiver PIN, ele será mantido.</small>
 <p>{free?'Sem valor na arrecadação.':'Só emita após conferir o recebimento. Se o pedido já está no site, confirme em Pedidos para evitar duplicidade.'}</p>
 <button className="red" disabled={busy}>Emitir {count===1?'ingresso':'ingressos'} • R$ {free?0:20*count},00</button>
 </form>
}

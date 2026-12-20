'use client'
import {useEffect, useRef, useState} from 'react'
import {Banknote, Check, CirclePlay, Clock3, Hand, LockKeyhole, MessageCircle, Minus, Pause, Play, Plus, QrCode, RotateCcw, Ticket, UserRound, X} from 'lucide-react'
import {QRCodeSVG} from 'qrcode.react'
import './tutorial.css'

const steps = [
  ['Quantos vão participar?', 'Escolha um ingresso por pessoa e toque em “Comprar ingressos”. Para duas pessoas, o total é R$ 40,00.'],
  ['Confirme seu WhatsApp', 'Preencha o nome de cada participante. Digite duas vezes o WhatsApp do comprador com DDD. É esse número que identifica a compra.'],
  ['Escolha seu PIN', 'O PIN é uma senha pessoal de 4 números que você cria aqui. Use o mesmo PIN nas próximas compras. Guarde em segredo.'],
  ['Escolha como pagar', 'Na venda oficial, anexe o comprovante do Pix para finalizar. Se escolher dinheiro, pague pessoalmente à liderança jovem.'],
  ['Acompanhe seu pedido', 'A liderança jovem vai conferir o pagamento. Enquanto aparecer “Aguardando confirmação”, os ingressos ainda não estão liberados.'],
  ['Abra “Meus ingressos”', 'Digite o WhatsApp do comprador com DDD e o PIN que você criou. Toque em “Buscar ingressos” e abra o pedido confirmado.'],
  ['Mostre o QR Code', 'Na portaria, apresente o QR Code de cada participante. Cada código vale para uma entrada. Se chegarem separados, compartilhe só o ingresso de cada pessoa.']
]
const duration=11000
function Example({index,demo}:{index:number,demo:boolean}){
  const phone=<div className="how-row"><MessageCircle/><span className="how-type">(31) 9XXXX-XXXX</span><Check/></div>
  const dots=<div className="how-dots">{[1,2,3,4].map(i=><span key={i}><i style={{animationDelay:(i*.45)+'s'}}/></span>)}</div>
  return <div className={'how-art scene-'+index} aria-hidden="true"><div className="how-card">
    {index===0&&<><div className="how-qty"><Minus/><span><b>1</b><b>2</b></span><Plus/><Hand/></div><div className="how-cta"><Ticket/>Comprar ingressos</div></>}
    {index===1&&<><div className="how-names"><UserRound/>Ana Silva <UserRound/>João Luz</div>{phone}{phone}</>}
    {index===2&&<><b className="how-label"><LockKeyhole/> PIN pessoal</b>{dots}<small>Você escolhe os 4 números</small></>}
    {index===3&&<><div className="how-row"><QrCode/>Pix<small>{demo?'Comprovante fictício':'Anexar comprovante'}</small></div><div className="how-row"><Banknote/>Dinheiro<small>Presencial</small></div></>}
    {index===4&&<div className="how-status"><div><Check/>Pedido recebido</div><div><Clock3/>Aguardando confirmação</div><div><Ticket/>Ingressos liberados</div></div>}
    {index===5&&<>{phone}{dots}<div className="how-cta">Buscar ingressos</div></>}
    {index===6&&<div className="how-gate"><div className="how-qr"><QRCodeSVG value="EXEMPLO SEM VALIDADE" size={104} marginSize={3}/><i/></div><div><b>Ana Silva</b><small>Ingresso ilustrativo</small><div><Check/>Entrada validada</div></div></div>}
  </div></div>
}

export function Tutorial({demo,start=0,label,finish}:{demo:boolean,start?:number,label:string,finish?:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null)
  const [show,setShow]=useState(false)
  const [index,setIndex]=useState(start)
  const [playing,setPlaying]=useState(false)
  const [elapsed,setElapsed]=useState(0)
  const last=index===steps.length-1
  function go(next:number){
    setIndex(next); setElapsed(0)
  }
  function close(){
    setPlaying(false);setShow(false);dialog.current?.close()
  }
  function open(){
    go(start);setShow(true)
    setPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    dialog.current?.showModal()
    if(dialog.current)dialog.current.scrollTop=0
  }
  useEffect(()=>{
    if(finish && !location.hash && new URLSearchParams(location.search).get('tutorial')==='1' && !dialog.current?.open)open()
  },[])
  useEffect(()=>{
    if(!playing||!show)return
    const timer=window.setInterval(()=>{if(!document.hidden)setElapsed(value=>value+100)},100)
    return ()=>window.clearInterval(timer)
  },[playing,show])
  useEffect(()=>{
    if(elapsed>=duration){
      if(last)setPlaying(false)
      else go(index+1)
    }
  },[elapsed,last,index])
  const ended=last&&elapsed>=duration
  return <>
    <button type="button" className="how-open" onClick={open}><CirclePlay/>{label}</button>
    <dialog className={'how'+(playing||ended?'':' paused')} aria-label="Como comprar e usar o ingresso" ref={dialog}
      onCancel={e=>{e.preventDefault();e.stopPropagation();close()}} onClick={e=>{e.stopPropagation();if(e.target===dialog.current)close()}}>
      {show&&<div className="how-body">
        <div className="how-head"><b>Como funciona</b><span>{index+1} de {steps.length}</span><button type="button" aria-label="Fechar tutorial" onClick={close}><X/></button></div>
        <div className="how-track">{steps.map(([title],i)=><button key={title} type="button" aria-label={title} aria-current={index===i?'step':undefined} onClick={()=>go(i)}><span><i style={{width:(i<index?100:i>index?0:elapsed*100/duration)+'%'}}/></span></button>)}</div>
        <div key={index} className="how-scene">
          <Example index={index} demo={demo}/>
          <div className="how-copy" aria-live="polite" aria-atomic="true"><h2>{steps[index][0]}</h2><p>{steps[index][1]}</p>
          {index===2&&<b>Não espere um código pelo WhatsApp.</b>}
          {index===3&&demo&&<b>Durante o teste, simule o pagamento. Não transfira dinheiro.</b>}
          {index===5&&<b>Esqueceu? Toque em “Esqueci ou ainda não tenho PIN”.</b>}</div>
        </div>
        <div className="how-controls">
          <button type="button" disabled={!index} onClick={()=>go(index-1)}>Voltar</button>
          <button type="button" onClick={()=>{if(ended)go(0);setPlaying(!playing)}}>{ended?<RotateCcw/>:playing?<Pause/>:<Play/>}{ended?'Rever':playing?'Pausar':'Reproduzir'}</button>
          <button type="button" className="how-next" onClick={()=>{if(last){close();finish?.()}else go(index+1)}}>{last?(finish?'Comprar':'Concluir'):'Avançar'}</button>
        </div>
      </div>}
    </dialog>
  </>
}

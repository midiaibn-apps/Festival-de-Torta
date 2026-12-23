'use client'
import {useEffect,useRef,useState} from 'react'
import {X,Download} from 'lucide-react'

function Pdf({file}:{file:Blob}){
 const canvas=useRef<HTMLCanvasElement>(null)
 const [page,change]=useState(1)
 const [total,count]=useState(0)
 const [message,status]=useState('Carregando PDF…')
 useEffect(()=>{
  let workerUrl='',stopped=false,task:any,draw:any
  async function render(){
   status('Carregando PDF…')
   const [pdf,worker,data]=await Promise.all([import('pdfjs-dist/build/pdf.mjs'),import('pdfjs-dist/build/pdf.worker.min.mjs?raw'),file.arrayBuffer()])
   if(stopped)return
   workerUrl=URL.createObjectURL(new Blob([worker.default],{type:'text/javascript'}))
   pdf.GlobalWorkerOptions.workerSrc=workerUrl
   task=pdf.getDocument({data,isEvalSupported:false,maxImageSize:20000000})
   const doc=await task.promise
   if(stopped)return
   count(doc.numPages)
   const sheet=await doc.getPage(page)
   if(stopped||!canvas.current)return
   const size=sheet.getViewport({scale:1})
   const viewport=sheet.getViewport({scale:Math.min(1650/size.width,3200/size.height)})
   const el=canvas.current
   el.width=viewport.width;el.height=viewport.height
   draw=sheet.render({canvas:el,viewport})
   await draw.promise
   if(!stopped)status('')
  }
  render().catch(()=>{if(!stopped)status('Não foi possível abrir o PDF aqui. Use Baixar para conferir o arquivo.')})
  return()=>{stopped=true;if(workerUrl)URL.revokeObjectURL(workerUrl);draw?.cancel();task?.destroy().catch(()=>{})}
 },[file,page])
 return <>{total>1&&<div className="line"><button disabled={page<=1} onClick={()=>change(page-1)}>Anterior</button>{page} / {total}<button disabled={page>=total} onClick={()=>change(page+1)}>Próxima</button></div>}
 {message&&<p role="status">{message}</p>}<canvas ref={canvas} hidden={!!message} aria-label={'Comprovante, página '+page}/></>
}

export function Comprovante({file,title,close}:{file:Blob,title:string,close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null)
 const [url,setUrl]=useState('')
 const [failed,fail]=useState(false)
 useEffect(()=>{
  const u=URL.createObjectURL(file)
  setUrl(u)
  const dialog=ref.current!
  dialog.showModal()
  return()=>{dialog.close();URL.revokeObjectURL(u)}
 },[file])
 return <dialog ref={ref} className="receipt" aria-label="Comprovante Pix" onClick={e=>{e.stopPropagation();if(e.target===ref.current)close()}} onCancel={e=>{e.preventDefault();e.stopPropagation();close()}}>
 <div className="inside">
 <div className="line"><h2>Comprovante Pix</h2><button aria-label="Fechar comprovante" onClick={close}><X/></button></div>
 <b>{title}</b>
 <div className="actions">{url&&<a href={url} download={'comprovante.'+file.type.split('/')[1]}><Download/>Baixar</a>}<button onClick={close}>Voltar aos pedidos</button></div>
 {file.type==='application/pdf'?<Pdf file={file}/>:failed?<p>Não foi possível exibir a imagem. Use Baixar.</p>:url&&<img src={url} alt="Comprovante do Pix" onError={()=>fail(true)}/>}
 </div></dialog>
}

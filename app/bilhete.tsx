import {QRCodeSVG} from 'qrcode.react'
export function Bilhete({item}:{item:{name:string,code:string,entered?:number}}){
 return <div className="stub">
 <b>TESTE • SEM VALIDADE</b><h3>Festival de Tortas</h3><b>{item.name}</b><p>30 jan 2027 • 19h</p>
 <QRCodeSVG size={240} value={item.code} level="M" marginSize={4} title={'QR Code de entrada de '+item.name}/>
 <p><b>{item.entered?'Entrada registrada':'Apresente na portaria'}</b></p>
 <small>Rua Guaraciaba Passos, 1005, Centro • Mateus Leme, MG</small></div>
}

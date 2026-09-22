"use client";
import {useState} from 'react';
import {Settings,Info,Smartphone,Phone,Package,ChevronDown,ShieldCheck} from 'lucide-react';
import {Input} from '@/components/ui/input';
import {Button} from '@/components/ui/button';
import {Checkbox} from '@/components/ui/checkbox';
import {Accordion,AccordionItem,AccordionTrigger,AccordionContent} from '@/components/ui/accordion';
import {api} from '@/src/lib/api';
import {validImei,type ImeiResult} from '@/src/lib/imei';
export function ImeiField({imei,model,consent,onChange,onResult,error}:{imei:string;model:string;consent:boolean;onChange:(key:string,value:unknown)=>void;onResult:(id:string)=>void;error?:string}){
 const [busy,setBusy]=useState(false),[result,setResult]=useState<ImeiResult|null>(null),[failure,setFailure]=useState('');
 const lookup=async()=>{setFailure('');setResult(null);if(!consent){setFailure('Autorize a consulta para continuar.');return;}if(!validImei(imei)){setFailure('O IMEI deve conter 15 dígitos e um dígito verificador válido.');return;}if(!model){setFailure('Selecione o modelo antes de consultar.');return;}setBusy(true);try{await api('/imei/session');const r=await api<ImeiResult>('/imei/check',{method:'POST',body:JSON.stringify({imei,model,consent})});setResult(r);onResult(r.id||'');}catch(e){setFailure((e as Error).message);}finally{setBusy(false);}};
 return <div className="imei-field full-field"><label className="trade-field" htmlFor="trade-imei"><span>IMEI (opcional)</span><Input id="trade-imei" className="trade-input" inputMode="numeric" autoComplete="off" maxLength={15} value={imei} placeholder="15 dígitos" disabled={busy} aria-invalid={!!error||!!failure} onChange={e=>{onChange('imei',e.target.value.replace(/\D/g,''));onResult('');setResult(null);setFailure('');}}/><small>Usado somente para consulta e avaliação do aparelho.</small></label>
 <Accordion type="single" collapsible className="imei-tutorial"><AccordionItem value="help"><AccordionTrigger>Como encontrar meu IMEI?</AccordionTrigger><AccordionContent><ol>{[{Icon:Settings,text:'No iPhone, abra Ajustes.'},{Icon:Settings,text:'Acesse Geral.'},{Icon:Info,text:'Toque em Sobre.'},{Icon:Smartphone,text:'Role a tela até encontrar o campo IMEI.'}].map(({Icon,text},i)=><li key={text}><Icon size={18}/><span>{i+1}. {text}</span></li>)}</ol><ul><li><Phone size={17}/>Digite *#06# no aplicativo Telefone.</li><li><Package size={17}/>Consulte a caixa original do aparelho.</li><li><Smartphone size={17}/>Verifique a bandeja do chip, em modelos compatíveis.</li></ul></AccordionContent></AccordionItem></Accordion>
 <p className="imei-privacy"><ShieldCheck size={15}/>Não compartilhe seu IMEI publicamente. Ele será utilizado apenas para sua avaliação.</p>
 {imei&&<><label className="consent-field"><Checkbox checked={consent} disabled={busy} onCheckedChange={v=>onChange('imeiConsent',v===true)}/><span>Autorizo a AG CELL a consultar este IMEI exclusivamente para avaliação do aparelho.</span></label><Button type="button" className="catalog-outline" disabled={busy||!consent} onClick={lookup}>{busy?'Consultando…':'Consultar IMEI'}</Button></>}
 {(failure||error)&&<p role="alert" className="field-error">{failure||error}</p>}
 {result&&<div className={'imei-result '+result.status} role="status"><strong>{result.message}</strong>{result.model&&<dl>{[['Fabricante',result.manufacturer||'Não informado'],['Modelo',result.model],['País/região',result.region||'Não disponível nesta consulta'],['Situação',result.situation||'Não disponível nesta consulta']].map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>}<p>A consulta não comprova originalidade de fábrica. A análise final será realizada pela equipe da AG CELL.</p></div>}
 </div>;
}

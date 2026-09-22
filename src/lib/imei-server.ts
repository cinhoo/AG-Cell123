import {bindings,database} from './server-env';
import {digest,HttpError,rateLimit} from './auth';
import {appleModel,validImei,type ImeiResult} from './imei';
async function signature(value:string){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(bindings().AUTH_PEPPER),{name:'HMAC',hash:'SHA-256'},false,['sign']);return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(value))),v=>v.toString(16).padStart(2,'0')).join('');}
export async function imeiSession(request:Request){const value=crypto.randomUUID()+'.'+(Date.now()+1800000);return 'ag_imei='+value+'.'+await signature(value)+'; HttpOnly; SameSite=Strict; Path=/api/store; Max-Age=1800'+(new URL(request.url).protocol==='https:'?'; Secure':'');}
async function session(request:Request){const token=/(?:^|;\s*)ag_imei=([^;]+)/.exec(request.headers.get('cookie')||'')?.[1]||'';const [nonce,expires,hash]=token.split('.');if(!nonce||Number(expires)<Date.now()||hash!==await signature(nonce+'.'+expires))throw new HttpError(403,'Atualize a página e tente consultar novamente.');return digest(token);}
export async function consultImei(request:Request,input:{imei:string;model:string;consent:boolean}){
 if(!input.consent)throw new HttpError(400,'Autorize a consulta do IMEI antes de continuar.');
 if(!validImei(input.imei))throw new HttpError(400,'Informe um IMEI válido de 15 dígitos.');
 const sessionHash=await session(request);await rateLimit(request,'imei',5,3600);
 const imeiHash=await digest(input.imei+bindings().AUTH_PEPPER);
 const cached=await database().prepare('SELECT id,payload FROM imei_checks WHERE session_hash=? AND imei_hash=? AND model=? AND created_at>? ORDER BY created_at DESC LIMIT 1').bind(sessionHash,imeiHash,input.model,new Date(Date.now()-1800000).toISOString()).first<{id:string;payload:string}>();
 if(cached)return {...JSON.parse(cached.payload),id:cached.id};
 const config=bindings();const checkedAt=new Date().toISOString();let result:ImeiResult={status:'unavailable',message:'Não foi possível validar o IMEI. A análise final será realizada pela equipe da AG CELL.',checkedAt};
 if(config.TAC_API_KEY){
  try{
   await rateLimit(new Request('https://ag-cell.internal',{headers:{'cf-connecting-ip':'tac-global'}}),'tac-free-plan',3,3600);
   // Send only the TAC (first 8 digits), not the customer's unique full IMEI.
   const response=await fetch('https://imeicheckpro.com/api/tac/'+input.imei.slice(0,8),{headers:{'X-API-Key':config.TAC_API_KEY,Accept:'application/json'},signal:AbortSignal.timeout(18000)});
   if(response.ok){const data=await response.json() as {success?:boolean;object?:Record<string,unknown>};const p=data.object||{};const string=(...keys:string[])=>{for(const key of keys){if(typeof p[key]==='string'&&p[key])return String(p[key]).slice(0,300);}return undefined;};
    const model=string('model');const parsedModel=appleModel(model||'');const supplied=appleModel(input.model);const manufacturer=string('brand');
    // A format check alone never proves provenance, condition or originality.
    if(data.success&&model){const compatible=!!parsedModel&&parsedModel===supplied&&manufacturer?.toLowerCase()==='apple';const mismatch=!!supplied&&(!!parsedModel||!!manufacturer&&manufacturer.toLowerCase()!=='apple');result={status:compatible?'compatible':mismatch?'mismatch':'unavailable',message:compatible?'IMEI válido e compatível com o modelo informado':mismatch?'O modelo informado não corresponde à consulta':'Não foi possível validar o IMEI',manufacturer,model,region:undefined,situation:'A consulta gratuita identifica fabricante e modelo. Bloqueios, histórico e originalidade não são verificados.',checkedAt};}
   }
  }catch{/* Provider failures never become successful validations. */}
 }
 const id=crypto.randomUUID();await database().prepare('INSERT INTO imei_checks(id,session_hash,imei_hash,model,payload,created_at) VALUES (?,?,?,?,?,?)').bind(id,sessionHash,imeiHash,input.model,JSON.stringify({...result,consentAt:checkedAt}),checkedAt).run();return {...result,id};
}
export async function verifiedImeiForRequest(request:Request,data:{imei:string;imeiConsent:boolean;imeiCheckId:string;model:string}){
 if(!data.imei)return null;if(!data.imeiConsent||!data.imeiCheckId)throw new HttpError(400,'Autorize e consulte o IMEI antes de enviar, ou deixe o campo opcional em branco.');
 const record=await database().prepare('SELECT payload FROM imei_checks WHERE id=? AND session_hash=? AND imei_hash=? AND model=?').bind(data.imeiCheckId,await session(request),await digest(data.imei+bindings().AUTH_PEPPER),data.model).first<{payload:string}>();
 if(!record)throw new HttpError(400,'Consulte novamente o IMEI para este modelo.');return JSON.parse(record.payload);
}

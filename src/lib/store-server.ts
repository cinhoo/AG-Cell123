import {inventoryRoute,publicProduct} from './inventory-server';
import {importRoute} from './xlsx-import';
import {operationsRoute,readStoreSettings} from './operations-server';
import {readJson} from './server-io';
import {validateImage} from './image-validation';
import {z} from "zod";
import {products as seedProducts} from "@/src/data/products";
import {demandSchema,demandStatuses,productSchema,requestStatuses,tradeSchema} from "@/src/lib/validation";
import {consultImei,imeiSession,verifiedImeiForRequest} from './imei-server';
import {recover,resetPassword} from './recovery';
import {bindings,database} from "@/src/lib/server-env";
import {cookie,currentAdmin,digest,HttpError,login,logout,passwordHash,rateLimit,requireAdmin,sameOrigin,verifyPassword} from "@/src/lib/auth";
type Row={id:string;payload:string;status:string;quantity:number;created_at:string;updated_at:string;sold_at:string|null};
const now=()=>new Date().toISOString();
const json=(data:unknown,status=200,headers:HeadersInit={})=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff",...headers}});
const product=publicProduct;
async function initializeCatalog(){
 const exists=await database().prepare("SELECT key FROM store_settings WHERE key='seed_v1'").first();
 if(exists)return;
 const date=now();
 await database().batch([...seedProducts.map(p=>database().prepare("INSERT OR IGNORE INTO inventory(id,payload,status,quantity,price_cents,created_at,updated_at) SELECT ?,?,'Disponível',1,?,?,? WHERE NOT EXISTS(SELECT key FROM store_settings WHERE key='seed_v1')").bind(p.sku,JSON.stringify({...p,installments:12,installmentValue:0,description:"Aparelho de demonstração. Confirme os detalhes da unidade com a AG CELL.",warranty:"Prazo e cobertura confirmados no atendimento.",demo:true}),Math.round(p.price*100),date,date)),database().prepare("INSERT OR IGNORE INTO store_settings(key,value) VALUES ('seed_v1',?)").bind(date)]);
}
async function readUploadForm(request:Request){
 if(Number(request.headers.get("content-length")||0)>32*1024*1024)throw new HttpError(413,"Envie no máximo 6 fotos de até 5 MB cada.");
 const reader=request.body?.getReader();if(!reader)throw new HttpError(400,"Envio vazio.");
 const chunks:Uint8Array[]=[];let size=0;while(true){const next=await reader.read();if(next.done)break;size+=next.value.length;if(size>32*1024*1024){await reader.cancel();throw new HttpError(413,"O envio excede 30 MB.");}chunks.push(next.value);}
 return new Response(new Blob(chunks as BlobPart[]),{headers:{"Content-Type":request.headers.get("Content-Type")||""}}).formData();
}
async function validateGallery(gallery:{src:string}[]){
 for(const image of gallery){
  if(image.src.startsWith("/api/store/media/")){
   const record=await database().prepare("SELECT kind FROM media WHERE id=?").bind(image.src.split("/").pop()).first<{kind:string}>();
   if(record?.kind!=="product")throw new HttpError(400,"Uma das fotos não pertence ao catálogo.");
  }else if(image.src.includes("..")||image.src.includes("\\"))throw new HttpError(400,"Imagem inválida.");
 }
}
export async function handleStore(request:Request){
 try{
 const path=new URL(request.url).pathname.replace(/^\/api\/store/,"");
 const method=request.method;
 if(method!=="GET")sameOrigin(request);
 if(path==='/settings'&&method==='GET')return json(await readStoreSettings());
 if(path==='/imei/session'&&method==='GET')return json({ok:true},200,{'Set-Cookie':await imeiSession(request)});
 if(path==='/imei/check'&&method==='POST'){const input=z.object({imei:z.string().max(15),model:z.string().min(1).max(180),consent:z.boolean()}).parse(await readJson(request));return json(await consultImei(request,input));}
 if(path==='/auth/recovery'&&method==='POST'){const {email}=z.object({email:z.string().email().max(254)}).parse(await readJson(request));return json(await recover(request,email));}
 if(path==='/auth/reset'&&method==='POST'){const input=z.object({token:z.string().regex(/^[a-f0-9]{64}$/),password:z.string().min(12).max(128)}).parse(await readJson(request));return json(await resetPassword(request,input.token,input.password));}
 if(path==='/demands'&&method==='POST'){
  await rateLimit(request,'demand',10,3600);const input=demandSchema.parse(await readJson(request));const id=request.headers.get('Idempotency-Key')||crypto.randomUUID();if(!/^[a-f0-9-]{36}$/.test(id))throw new HttpError(400,'Identificador inválido.');const date=now();
  await database().prepare("INSERT OR IGNORE INTO device_demands(id,payload,status,notes,created_at,updated_at) VALUES (?,?,'Nova','',?,?)").bind(id,JSON.stringify({...input,consentAt:date}),date,date).run();return json({ok:true,id},201);
 }
 if(path==="/products"&&method==="GET"){await initializeCatalog();const rows=await database().prepare("SELECT * FROM inventory WHERE status='Disponível' AND quantity>0 ORDER BY created_at DESC").all<Row>();return json({products:rows.results.map(product)});}
 if(path==="/auth/me"&&method==="GET"){const admin=await currentAdmin(request);return json({admin:admin?{id:admin.id,email:admin.email,role:admin.role,mustChange:!!admin.must_change}:null});}
 if(path==="/auth/login"&&method==="POST"){
  const input=z.object({email:z.string().email().max(254),password:z.string().min(1).max(128)}).parse(await readJson(request));
  const result=await login(request,input.email,input.password);return json({admin:result.admin},200,{"Set-Cookie":cookie(request,result.token)});
 }
 if(path==="/auth/logout"&&method==="POST"){await logout(request);return json({ok:true},200,{"Set-Cookie":cookie(request,"",0)});}
 if(path==="/auth/password"&&method==="POST"){
  const admin=await requireAdmin(request,true);await rateLimit(request,"password",5,900);
  const input=z.object({current:z.string().max(128),password:z.string().min(12,"Use pelo menos 12 caracteres.").max(128),email:z.string().email().max(254).optional()}).parse(await readJson(request));
  if(input.current===input.password)throw new HttpError(400,'Escolha uma senha diferente da atual.');
  if(admin.must_change&&(!input.email||input.email.toLowerCase()===bindings().ADMIN_EMAIL.toLowerCase()))throw new HttpError(400,'Substitua o e-mail temporário pelo seu e-mail real de administração.');
  const record=await database().prepare("SELECT password_hash FROM administrators WHERE id=?").bind(admin.id).first<{password_hash:string}>();
  if(!record||!await verifyPassword(input.current,record.password_hash))throw new HttpError(400,"A senha atual está incorreta.");
  await database().batch([database().prepare("UPDATE administrators SET email=?,password_hash=?,must_change=0 WHERE id=?").bind((input.email||admin.email).toLowerCase(),await passwordHash(input.password),admin.id),database().prepare("DELETE FROM admin_sessions WHERE admin_id=?").bind(admin.id),database().prepare('DELETE FROM password_resets WHERE admin_id=?').bind(admin.id)]);
  return json({ok:true},200,{"Set-Cookie":cookie(request,"",0)});
 }
 if(path.startsWith("/media/")&&method==="GET"){
  const id=path.slice(7);if(!/^[a-f0-9-]{36}$/.test(id))throw new HttpError(404,"Foto não encontrada.");
  const media=await database().prepare("SELECT * FROM media WHERE id=?").bind(id).first<{object_key:string;kind:string;mime:string}>();
  if(!media)throw new HttpError(404,"Foto não encontrada.");
  if(media.kind!=="product")await requireAdmin(request);
  const object=await bindings().BUCKET.get(media.object_key);if(!object)throw new HttpError(404,"Foto não encontrada.");
  return new Response(object.body,{headers:{"Content-Type":media.mime,"Cache-Control":media.kind==="product"?"public, max-age=3600":"private, no-store","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'"}});
 }
 if(path==="/requests"&&method==="POST"){
  await rateLimit(request,"trade",10,3600);
  const id=request.headers.get("Idempotency-Key")||crypto.randomUUID();if(!/^[a-f0-9-]{36}$/.test(id))throw new HttpError(400,"Identificador de envio inválido.");
  const existing=await database().prepare("SELECT id FROM trade_requests WHERE id=?").bind(id).first();if(existing)return json({id,ok:true});
  const form=await readUploadForm(request);const data=tradeSchema.parse(JSON.parse(String(form.get("data")||"{}")));
  const imeiResult=await verifiedImeiForRequest(request,data);
  const files=form.getAll("photos").filter((v):v is File=>v instanceof File&&v.size>0);if(files.length>6)throw new HttpError(400,"Envie até 6 fotos.");
  const uploaded:{id:string;key:string;mime:string;size:number}[]=[];
  try{
   for(const file of files){const {bytes,mime}=await validateImage(file);const photoId=crypto.randomUUID(),key="requests/"+id+"/"+photoId;await bindings().BUCKET.put(key,bytes,{httpMetadata:{contentType:mime}});uploaded.push({id:photoId,key,mime,size:bytes.length});}
   const date=now();
   await database().batch([database().prepare("INSERT INTO trade_requests(id,payload,status,notes,created_at,updated_at) VALUES (?,?,'Nova','',?,?)").bind(id,JSON.stringify({...data,imeiResult,consentAt:date,consentVersion:"2026-09-21"}),date,date),...uploaded.map(photo=>database().prepare("INSERT INTO media(id,object_key,kind,request_id,mime,size,created_at) VALUES (?,?,'request',?,?,?,?)").bind(photo.id,photo.key,id,photo.mime,photo.size,date))]);
  }catch(error){for(const photo of uploaded)await bindings().BUCKET.delete(photo.key).catch(()=>{});throw error;}
  return json({id,ok:true},201);
 }
 if(path.startsWith("/admin/")){
  const staff=await requireAdmin(request);
  await initializeCatalog();
  const operational=await inventoryRoute(request,path,staff)||await importRoute(request,path,staff)||await operationsRoute(request,path,staff);if(operational)return operational;
  if(path==='/admin/demands'&&method==='GET'){const rows=await database().prepare('SELECT * FROM device_demands ORDER BY created_at DESC').all<{id:string;payload:string;status:string;notes:string;product_id:string|null;created_at:string}>();return json({demands:rows.results.map(r=>({...JSON.parse(r.payload),id:r.id,status:r.status,notes:r.notes,productId:r.product_id,createdAt:r.created_at}))});}
  const demandMatch=/^\/admin\/demands\/([^/]+)$/.exec(path);
  if(demandMatch&&method==='PATCH'){const input=z.object({status:z.enum(demandStatuses),notes:z.string().max(5000),productId:z.string().max(180).nullable()}).parse(await readJson(request));if(input.productId&&!await database().prepare('SELECT id FROM inventory WHERE id=?').bind(input.productId).first())throw new HttpError(400,'Aparelho não encontrado.');const result=await database().prepare('UPDATE device_demands SET status=?,notes=?,product_id=?,updated_at=? WHERE id=?').bind(input.status,input.notes,input.productId,now(),demandMatch[1]).run();if(!result.meta.changes)throw new HttpError(404,'Demanda não encontrada.');return json({ok:true});}
  if(path==="/admin/products"&&method==="GET"){const rows=await database().prepare("SELECT * FROM inventory ORDER BY updated_at DESC").all<Row>();return json({products:rows.results.map(product)});}
  if(path==="/admin/dashboard"&&method==="GET"){
   const stocks=await database().prepare("SELECT status,quantity,price_cents FROM inventory").all<{status:string;quantity:number;price_cents:number}>();
   const pending=await database().prepare("SELECT COUNT(*) AS count FROM trade_requests WHERE status IN ('Nova','Em análise','Proposta enviada')").first<{count:number}>();
   const recent=await database().prepare("SELECT * FROM inventory WHERE status='Vendido' ORDER BY sold_at DESC LIMIT 5").all<Row>();
   const low=await database().prepare("SELECT * FROM inventory WHERE quantity<=1 OR status!='Disponível' ORDER BY updated_at DESC LIMIT 12").all<Row>();
   return json({available:stocks.results.filter(p=>p.status==="Disponível").reduce((a,p)=>a+p.quantity,0),sold:stocks.results.filter(p=>p.status==="Vendido").length,pending:pending?.count||0,value:stocks.results.filter(p=>p.status==="Disponível").reduce((a,p)=>a+p.price_cents*p.quantity/100,0),recent:recent.results.map(product),low:low.results.map(product)});
  }
  if(path==="/admin/uploads"&&method==="POST"){
   await rateLimit(request,"product-upload",60,3600);const form=await readUploadForm(request);const file=form.get("photo");if(!(file instanceof File))throw new HttpError(400,"Selecione uma foto.");const {bytes,mime}=await validateImage(file);const id=crypto.randomUUID(),key="products/"+id;
   await bindings().BUCKET.put(key,bytes,{httpMetadata:{contentType:mime}});
   try{await database().prepare("INSERT INTO media(id,object_key,kind,mime,size,created_at) VALUES (?,?,'product',?,?,?)").bind(id,key,mime,bytes.length,now()).run();}catch(error){await bindings().BUCKET.delete(key);throw error;}
   return json({src:"/api/store/media/"+id,label:"Foto do aparelho"},201);
  }
  if(path==="/admin/requests"&&method==="GET"){
   const rows=await database().prepare("SELECT * FROM trade_requests ORDER BY created_at DESC").all<{id:string;payload:string;status:string;notes:string;created_at:string}>();
   const photos=await database().prepare("SELECT id,request_id FROM media WHERE kind='request' ORDER BY created_at").all<{id:string;request_id:string}>();
   return json({requests:rows.results.map(r=>({id:r.id,...JSON.parse(r.payload),status:r.status,notes:r.notes,createdAt:r.created_at,photos:photos.results.filter(p=>p.request_id===r.id).map(p=>"/api/store/media/"+p.id)}))});
  }
  const reqMatch=/^\/admin\/requests\/([^/]+)$/.exec(path);
  if(reqMatch&&method==="PATCH"){
   const input=z.object({status:z.enum(requestStatuses),notes:z.string().max(5000)}).parse(await readJson(request));
   const result=await database().prepare("UPDATE trade_requests SET status=?,notes=?,updated_at=? WHERE id=?").bind(input.status,input.notes,now(),reqMatch[1]).run();if(!result.meta.changes)throw new HttpError(404,"Solicitação não encontrada.");return json({ok:true});
  }
 }
 throw new HttpError(404,"Não encontrado.");
 }catch(error){
  if(error instanceof HttpError)return json({error:error.message},error.status);
  if(error instanceof z.ZodError)return json({error:error.issues.map(i=>i.path.join(".")+": "+i.message).join(" · ")},400);
  if(error instanceof SyntaxError)return json({error:"Os dados enviados são inválidos."},400);
  console.error("store request failed");
  return json({error:"Não foi possível concluir agora. Seus dados continuam no formulário. Tente novamente."},503);
 }
}


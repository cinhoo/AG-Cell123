import {scryptAsync} from "@noble/hashes/scrypt.js";
import {bytesToHex,hexToBytes} from "@noble/hashes/utils.js";
import {bindings,database} from "./server-env";
export class HttpError extends Error { constructor(public status:number,message:string){super(message);} }
export async function digest(value:string){return bytesToHex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))));}
export async function passwordHash(password:string,salt=bytesToHex(crypto.getRandomValues(new Uint8Array(16)))){
 const key=await scryptAsync(password,salt,{N:16384,r:8,p:5,dkLen:32,maxmem:32*1024*1024});
 return "scrypt$"+salt+"$"+bytesToHex(key);
}
export async function verifyPassword(password:string,hash:string){
 const parts=hash.split("$");if(parts.length!==3||parts[0]!=="scrypt")return false;
 const actual=(await passwordHash(password,parts[1])).split("$")[2];
 const a=hexToBytes(actual),b=hexToBytes(parts[2]);let result=a.length^b.length;for(let i=0;i<a.length;i++)result|=a[i]^(b[i]||0);return result===0;
}
export function sameOrigin(request:Request){const origin=request.headers.get("Origin");if(origin!==new URL(request.url).origin)throw new HttpError(403,"Esta solicitação não é permitida.");}
export async function rateLimit(request:Request,scope:string,max:number,seconds:number){
 const ip=request.headers.get("cf-connecting-ip")||"local";
 const key=await digest(scope+":"+ip+":"+bindings().AUTH_PEPPER);const now=Date.now();
 const row=await database().prepare("INSERT INTO rate_limits (key,attempts,reset_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN reset_at<? THEN 1 ELSE attempts+1 END, reset_at=CASE WHEN reset_at<? THEN excluded.reset_at ELSE reset_at END RETURNING attempts").bind(key,now+seconds*1000,now,now).first<{attempts:number}>();
 if(row&&row.attempts>max)throw new HttpError(429,"Muitas tentativas. Aguarde alguns minutos e tente novamente.");
}
function sessionToken(request:Request){return /(?:^|;\s*)ag_session=([a-f0-9]{64})(?:;|$)/.exec(request.headers.get("cookie")||"")?.[1];}
export async function currentAdmin(request:Request){
 const token=sessionToken(request);if(!token)return null;
 return database().prepare("SELECT a.id,a.email,a.must_change,a.role FROM admin_sessions s JOIN administrators a ON a.id=s.admin_id WHERE s.token_hash=? AND s.expires_at>? AND a.active=1").bind(await digest(token),Date.now()).first<{id:string;email:string;must_change:number;role:'admin'|'seller'}>();
}
export async function requireAdmin(request:Request,allowChange=false){const admin=await currentAdmin(request);if(!admin)throw new HttpError(401,"Entre na área da loja para continuar.");if(admin.must_change&&!allowChange)throw new HttpError(403,"Altere a senha temporária para continuar.");return admin;}
export function cookie(request:Request,token:string,age=28800){return "ag_session="+token+"; Path=/; HttpOnly; SameSite=Strict; Max-Age="+age+(new URL(request.url).protocol==="https:"?"; Secure":"");}
export async function login(request:Request,email:string,password:string){
 await rateLimit(request,"login",10,900);
 let admin=await database().prepare("SELECT * FROM administrators WHERE email=?").bind(email.toLowerCase()).first<{id:string;email:string;password_hash:string;must_change:number;role:'admin'|'seller';active:number}>();
 const config=bindings();
 // First administrator is provisioned only after verifying the server-only bootstrap hash.
 if(!admin&&email.toLowerCase()===config.ADMIN_EMAIL?.toLowerCase()&&config.ADMIN_PASSWORD_HASH){
  const count=await database().prepare("SELECT COUNT(*) AS n FROM administrators").first<{n:number}>();
  if(count?.n===0&&await verifyPassword(password,config.ADMIN_PASSWORD_HASH)){
   await database().prepare("INSERT OR IGNORE INTO administrators(id,email,password_hash,must_change,created_at) VALUES (?,?,?,1,?)").bind("owner",email.toLowerCase(),config.ADMIN_PASSWORD_HASH,new Date().toISOString()).run();
   admin=await database().prepare("SELECT * FROM administrators WHERE email=?").bind(email.toLowerCase()).first<typeof admin>();
  }
 }
 if(!admin||!admin.active||!await verifyPassword(password,admin.password_hash))throw new HttpError(401,"E-mail ou senha inválidos.");
 const token=bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
 await database().batch([database().prepare("DELETE FROM admin_sessions WHERE expires_at<?").bind(Date.now()),database().prepare("INSERT INTO admin_sessions(token_hash,admin_id,expires_at) VALUES (?,?,?)").bind(await digest(token),admin.id,Date.now()+28800000)]);
 return {admin:{id:admin.id,email:admin.email,role:admin.role,mustChange:!!admin.must_change},token};
}
export async function logout(request:Request){const token=sessionToken(request);if(token)await database().prepare("DELETE FROM admin_sessions WHERE token_hash=?").bind(await digest(token)).run();}


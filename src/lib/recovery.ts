import {bindings,database} from './server-env';
import {digest,HttpError,passwordHash,rateLimit} from './auth';
export async function recover(request:Request,email:string){
 await rateLimit(request,'recovery',3,900);const config=bindings();
 if(!config.RESEND_API_KEY||!config.MAIL_FROM||!config.SITE_URL)throw new HttpError(503,'A recuperação por e-mail ainda não está ativada. Entre em contato com o responsável pela loja.');
 const admin=await database().prepare('SELECT id,email FROM administrators WHERE email=?').bind(email.toLowerCase()).first<{id:string;email:string}>();
 if(admin){const token=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');const hash=await digest(token);await database().batch([database().prepare('DELETE FROM password_resets WHERE admin_id=? OR expires_at<?').bind(admin.id,Date.now()),database().prepare('INSERT INTO password_resets(token_hash,admin_id,expires_at) VALUES (?,?,?)').bind(hash,admin.id,Date.now()+1800000)]);
  const url=config.SITE_URL.replace(/\/$/,'')+'/admin#reset='+token;
  const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+config.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:config.MAIL_FROM,to:[admin.email],subject:'Redefina sua senha — AG CELL',text:'Para redefinir sua senha da AG CELL, abra o link abaixo. Ele expira em 30 minutos e só pode ser usado uma vez.\n\n'+url+'\n\nSe você não pediu esta alteração, ignore este e-mail.'}),signal:AbortSignal.timeout(12000)}).catch(()=>null);
  if(!response?.ok){await database().prepare('DELETE FROM password_resets WHERE token_hash=?').bind(hash).run();throw new HttpError(503,'Não foi possível enviar o e-mail. Tente novamente mais tarde.');}
 }
 return {ok:true,message:'Se o e-mail estiver cadastrado, você receberá um link de recuperação.'};
}
export async function resetPassword(request:Request,token:string,password:string){
 await rateLimit(request,'reset',5,900);
 const hashed=await passwordHash(password);const now=Date.now();const hash=await digest(token);
 // The claim and password change share one atomic transaction; a token is single-use.
 const results=await database().batch([database().prepare('UPDATE administrators SET password_hash=? WHERE id=(SELECT admin_id FROM password_resets WHERE token_hash=? AND expires_at>?)').bind(hashed,hash,now),database().prepare('DELETE FROM admin_sessions WHERE admin_id=(SELECT admin_id FROM password_resets WHERE token_hash=? AND expires_at>?)').bind(hash,now),database().prepare('DELETE FROM password_resets WHERE token_hash=?').bind(hash)]);
 if(!results[0].meta.changes)throw new HttpError(400,'Este link é inválido ou expirou. Solicite outro.');return {ok:true};
}

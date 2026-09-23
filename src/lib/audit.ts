import {database} from './server-env';
import {HttpError} from './auth';
export type Staff={id:string;email:string;role:'admin'|'seller';must_change:number};
export function ownerOnly(staff:Staff){if(staff.role!=='admin')throw new HttpError(403,'Esta ação é exclusiva de administradores.');}
export function auditStatement(staff:Staff,action:string,target:string,details=''){return database().prepare('INSERT INTO audit_log(id,actor_id,actor_email,action,target,details,created_at) VALUES (?,?,?,?,?,?,?)').bind(crypto.randomUUID(),staff.id,staff.email,action,target,details,new Date().toISOString());}
export async function audit(staff:Staff,action:string,target:string,details=''){await auditStatement(staff,action,target,details).run();}
export async function canEdit(staff:Staff,id:string){if(staff.role==='admin')return;const row=await database().prepare('SELECT owner_id FROM inventory_private WHERE product_id=?').bind(id).first<{owner_id:string}>();if(row&&row.owner_id===staff.id)return;const exists=await database().prepare('SELECT id FROM inventory WHERE id=?').bind(id).first();if(exists)throw new HttpError(403,'Vendedores podem editar somente anúncios cadastrados por eles.');}

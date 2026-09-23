import {z} from 'zod';
const social=(hosts:string[])=>z.string().max(500).refine(v=>{if(!v)return true;try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&hosts.some(h=>u.hostname===h||u.hostname==='www.'+h);}catch{return false;}},'Use um link HTTPS da rede correspondente.');
export const storeSettingsSchema=z.object({whatsapp:z.string().regex(/^55\d{10,11}$/,'Use 55 + DDD + número.'),address:z.string().trim().max(400),hours:z.string().trim().max(300),cnpj:z.string().trim().max(30),instagram:social(['instagram.com']),facebook:social(['facebook.com']),tiktok:social(['tiktok.com']),retentionDays:z.coerce.number().int().min(30).max(730)});
export type StoreSettings=z.infer<typeof storeSettingsSchema>;
export const defaultSettings:StoreSettings={whatsapp:'5551985491076',address:'',hours:'',cnpj:'',instagram:'',facebook:'',tiktok:'',retentionDays:180};

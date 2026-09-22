import {env} from "cloudflare:workers";
export function bindings(){return env as unknown as {DB:D1Database;BUCKET:R2Bucket;ADMIN_EMAIL:string;ADMIN_PASSWORD_HASH:string;AUTH_PEPPER:string;TAC_API_KEY?:string;RESEND_API_KEY?:string;MAIL_FROM?:string;SITE_URL?:string};}
export function database(){const db=bindings().DB;if(!db)throw new Error("Database unavailable");return db;}


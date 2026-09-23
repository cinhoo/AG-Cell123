import {z} from "zod";
import {validImei} from './imei';
export const demandStatuses=['Nova','Procurando fornecedor','Encontrado','Cliente avisado','Concluída','Cancelada'] as const;
export const demandSchema=z.object({name:z.string().trim().min(2).max(180),phone:z.string().transform(v=>v.replace(/\D/g,'')).refine(v=>/^(55)?\d{10,11}$/.test(v),'Informe o WhatsApp com DDD.'),model:z.string().trim().min(1).max(180),storage:z.enum(['64','128','256','512','1024','Indiferente']),color:z.string().trim().min(1).max(100),condition:z.enum(['Novo','Seminovo','Usado']),budget:z.string().trim().max(100),observations:z.string().trim().max(2000),consent:z.literal(true)});
export const productStatuses=["Disponível","Reservado","Vendido","Inativo"] as const;
export const requestStatuses=["Nova","Em análise","Proposta enviada","Negociação concluída","Recusada"] as const;
export const defects=["Arranhões","Marcas nas laterais","Tela trincada","Tampa traseira trincada","Câmera com defeito","Face ID com defeito","Tela com manchas/linhas","Problema de carregamento","Outro defeito"];
export const modelChoices=["iPhone 11","iPhone 11 Pro","iPhone 11 Pro Max","iPhone 12 mini","iPhone 12","iPhone 12 Pro","iPhone 12 Pro Max","iPhone 13 mini","iPhone 13","iPhone 13 Pro","iPhone 13 Pro Max","iPhone 14","iPhone 14 Plus","iPhone 14 Pro","iPhone 14 Pro Max","iPhone 15","iPhone 15 Plus","iPhone 15 Pro","iPhone 15 Pro Max","iPhone 16","iPhone 16 Plus","iPhone 16 Pro","iPhone 16 Pro Max","iPhone 16e","iPhone 17","iPhone 17 Pro","iPhone 17 Pro Max","iPhone Air","iPhone 18 Pro","iPhone 18 Pro Max","iPhone Duo","iPhone 18 / outro modelo"];
const short=z.string().trim().min(1,"Preencha este campo.").max(180);
export const tradeSchema=z.object({
 model:short,storage:z.enum(["64","128","256","512","1024"]),color:short,serial:z.string().trim().max(50).default(""),imei:z.string().default('').refine(v=>!v||validImei(v),'Informe um IMEI válido de 15 dígitos.'),imeiConsent:z.boolean().default(false),imeiCheckId:z.string().max(36).default(''),
 battery:z.coerce.number().int().min(1,"Informe de 1 a 100%.").max(100,"Informe de 1 a 100%."),
 overall:z.enum(["Excelente","Muito bom","Bom","Regular"]),defects:z.array(z.string().max(100)).max(12),description:z.string().trim().max(2000).default(""),
 box:z.enum(["Sim","Não"]),invoice:z.enum(["Sim","Não"]),cable:z.enum(["Sim","Não"]),repair:z.enum(["Sim","Não","Não sei"]),original:z.enum(["Sim","Não","Não sei"]),
 name:short,phone:z.string().transform(v=>v.replace(/\D/g,"")).refine(v=>/^(55)?\d{10,11}$/.test(v),"Informe um WhatsApp válido com DDD."),
 email:z.union([z.literal(""),z.string().email("E-mail inválido.").max(254)]).default(""),city:short,
 interest:z.enum(["vender","trocar"]),desiredModel:z.string().trim().max(150).default(""),consent:z.literal(true,{errorMap:()=>({message:"Autorize o contato para enviar."})}),
});
export const productSchema=z.object({
 id:short,sku:short,name:short,line:z.coerce.number().int().min(11).max(18),color:short,colorHex:z.string().regex(/^#[a-f0-9]{6}$/i),
 storage:z.coerce.number().refine(v=>[64,128,256,512,1024].includes(v)),condition:z.enum(["Novo","Seminovo","Usado"]),
 battery:z.coerce.number().int().min(1).max(100),price:z.coerce.number().finite().min(1).max(100000),
 installments:z.coerce.number().int().min(1).max(24).default(12),installmentValue:z.coerce.number().min(0).max(100000).default(0),
 quantity:z.coerce.number().int().min(0).max(1000).default(1),status:z.enum(productStatuses).default("Disponível"),
 gallery:z.array(z.object({src:z.string().regex(/^\/(images\/products\/[^?#]+|api\/store\/media\/[a-f0-9-]+)$/i),label:short,className:z.string().max(50).optional()})).min(1,"Adicione ao menos uma foto.").max(12),
 display:z.string().max(300),cameras:z.string().max(500),chip:z.string().max(150),connectivity:z.string().max(300),faceId:z.string().max(200),esim:z.string().max(300),
 source:z.string().max(500).default(""),addedAt:z.string().max(50),cosmetic:z.string().max(1000),marks:z.string().max(1000),parts:z.string().max(1000),box:z.boolean(),description:z.string().max(3000).default(""),warranty:z.string().max(500).default("Prazo e cobertura confirmados no atendimento."),
});
export type TradeInput=z.infer<typeof tradeSchema>;


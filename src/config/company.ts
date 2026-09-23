import { storageLabel } from "../lib/format";
import type { Product } from "../data/types";
export const company = { name: "AG CELL", whatsapp: "5551985491076" };
export function generateWhatsAppLink(product: Product,whatsapp=company.whatsapp) {
  const message = "Olá! Tenho interesse no " + product.name + " " + storageLabel(product.storage) + " disponível no catálogo da AG CELL. Cor: " + product.color + ". Pode confirmar o valor e a disponibilidade?";
  return "https://wa.me/" + whatsapp + "?text=" + encodeURIComponent(message);
}



export const company = { name: "AG CELL", whatsapp: "5551985491076" };
export function whatsappLink(
  message = "Olá! Quero conhecer os iPhones novos e seminovos da AG CELL.",
) {
  return `https://wa.me/${company.whatsapp}?text=${encodeURIComponent(message)}`;
}

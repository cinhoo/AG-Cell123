import { models } from "./models";
import type { Condition, Product } from "./types";

type StockExample = [string, number, Condition, number, number, string, boolean];
const examples: StockExample[] = [
  ["iphone-16-ultramarine",256,"Novo",100,6390,"2026-09-20",true],
  ["iphone-15-pro-natural",256,"Seminovo",96,5190,"2026-09-19",true],
  ["iphone-15-pink",128,"Novo",100,4290,"2026-09-18",true],
  ["iphone-14-purple",128,"Seminovo",91,2990,"2026-09-17",true],
  ["iphone-13-blue",128,"Seminovo",87,2490,"2026-09-16",false],
  ["iphone-12-black",64,"Usado",82,1790,"2026-09-15",false],
  ["iphone-16-ultramarine",512,"Seminovo",98,5890,"2026-09-14",true],
  ["iphone-15-pro-natural",1024,"Usado",88,5990,"2026-09-13",true],
  ["iphone-15-pink",256,"Seminovo",95,3690,"2026-09-12",true],
  ["iphone-14-purple",256,"Novo",100,3690,"2026-09-11",true],
  ["iphone-13-blue",512,"Novo",100,3290,"2026-09-10",true],
  ["iphone-12-black",128,"Seminovo",90,2090,"2026-09-09",false],
];
export const products: Product[] = examples.map(([model,storage,condition,battery,price,addedAt,box], index) => ({
  ...models[model], sku:"ag-" + String(index+1).padStart(3,"0"), storage, condition, battery, price, addedAt, box,
  cosmetic:condition==="Novo" ? "Novo e lacrado." : condition==="Seminovo" ? "Excelente conservação, com funcionamento revisado." : "Bom estado geral, com funcionamento revisado.",
  marks:condition==="Novo" ? "Sem marcas de uso." : condition==="Seminovo" ? "Marcas discretas de manuseio, sem trincas na tela." : "Marcas visíveis na estrutura e riscos superficiais de uso. Sem trincas na tela.",
  parts:"Peças originais verificadas na revisão técnica.",
}));
export const storageLabel = (storage: number) => storage === 1024 ? "1 TB" : storage + " GB";
export const formatMoney = (price: number) => new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"}).format(price);


export const storageLabel = (storage: number) => storage === 1024 ? '1 TB' : storage + ' GB';
export const formatMoney = (price: number) => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(price);

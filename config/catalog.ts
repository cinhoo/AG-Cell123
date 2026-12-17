// Fonte única das opções usadas no formulário e na validação do servidor.
export const catalogConfig = {
  models: [
    "iPhone 11",
    "iPhone 12",
    "iPhone 13",
    "iPhone 14",
    "iPhone 15",
    "iPhone 16",
    "iPhone 17",
    "iPhone 18",
  ],
  lines: ["Normal", "mini", "Plus", "Air", "Pro", "Pro Max", "Duo", "e"],
  storage: [64, 128, 256, 512, 1024, 2048],
  colors: [
    "Preto",
    "Branco",
    "Prata",
    "Dourado",
    "Azul",
    "Verde",
    "Rosa",
    "Roxo",
    "Vermelho",
    "Titânio natural",
    "Titânio preto",
    "Titânio branco",
    "Titânio azul",
    "Titânio deserto",
    "Laranja",
  ],
  conditions: ["Novo lacrado", "Seminovo", "Recondicionado"],
  maxPhotos: 8,
  maxPhotoBytes: 5 * 1024 * 1024,
  acceptedPhotoTypes: ["image/jpeg", "image/png", "image/webp"],
} as const;

export const storageLabel = (value: number) =>
  value >= 1024 ? `${value / 1024} TB` : `${value} GB`;

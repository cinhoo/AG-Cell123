export type Condition = "Novo" | "Seminovo" | "Usado";
export type GalleryImage = { src: string; label: string; className?: string };
export type PhoneModel = {
  id: string; name: string; line: number; color: string; colorHex: string;
  gallery: GalleryImage[]; display: string; cameras: string; chip: string;
  connectivity: string; faceId: string; esim: string; source: string;
};
export type Product = PhoneModel & {
  canEdit?: boolean; hasDraft?: boolean; sku: string; storage: number; condition: Condition; battery: number; price: number;
  addedAt: string; cosmetic: string; marks: string; parts: string; box: boolean;
  status?: string; quantity?: number; installments?: number; installmentValue?: number;
  description?: string; warranty?: string; demo?: boolean; updatedAt?: string; soldAt?: string;
};


import { z } from "zod";
import { catalogConfig as options } from "../config/catalog";

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine(
      (value) =>
        !/[<>\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(value),
      "Use texto simples, sem HTML ou caracteres de controle.",
    );
export const photoPath = z
  .string()
  .regex(/^\/api\/photos\/[0-9a-f-]{36}\.webp$/, "Foto inválida.");
export const productSchema = z
  .object({
    model: z.enum(options.models),
    line: z.enum(options.lines),
    storage: z
      .number()
      .int()
      .refine(
        (value) => (options.storage as readonly number[]).includes(value),
        "Capacidade inválida.",
      ),
    color: z.enum(options.colors),
    condition: z.enum(options.conditions),
    batteryHealth: z.number().int().min(1).max(100).nullable(),
    price: z
      .number()
      .finite()
      .min(1)
      .max(100000)
      .refine(
        (value) => Math.abs(value * 100 - Math.round(value * 100)) < 0.00001,
        "Use até duas casas decimais.",
      ),
    stock: z.number().int().min(0).max(10000),
    photos: z
      .array(photoPath)
      .max(options.maxPhotos)
      .refine(
        (value) => new Set(value).size === value.length,
        "Remova fotos repetidas.",
      ),
    description: text(3000),
    warranty: text(500).refine(
      (value) => value.length > 0,
      "Informe a garantia.",
    ),
    internalId: text(80),
    imei: z
      .string()
      .trim()
      .refine(
        (value) => value === "" || /^\d{15}$/.test(value),
        "O IMEI deve ter 15 dígitos.",
      ),
    published: z.boolean(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.condition !== "Novo lacrado" && value.batteryHealth === null)
      ctx.addIssue({
        code: "custom",
        path: ["batteryHealth"],
        message: "Informe a saúde da bateria.",
      });
    if (value.condition === "Novo lacrado" && value.batteryHealth !== null)
      ctx.addIssue({
        code: "custom",
        path: ["batteryHealth"],
        message: "A bateria de aparelhos lacrados não é aferida.",
      });
    if (value.published && value.photos.length === 0)
      ctx.addIssue({
        code: "custom",
        path: ["photos"],
        message: "Adicione uma foto antes de publicar.",
      });
  });

export type ProductInput = z.infer<typeof productSchema>;
export type Product = ProductInput & { id: string; updatedAt: string };
export type PublicProduct = Omit<Product, "imei" | "internalId">;
export const productName = (p: Pick<ProductInput, "model" | "line">) =>
  `${p.model}${p.line === "Normal" ? "" : ` ${p.line}`}`;
export const money = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    value,
  );
export const emptyProduct: ProductInput = {
  model: "iPhone 16",
  line: "Normal",
  storage: 128,
  color: "Preto",
  condition: "Novo lacrado",
  batteryHealth: null,
  price: 0,
  stock: 1,
  photos: [],
  description: "",
  warranty: "Consulte as condições de garantia com a loja.",
  internalId: "",
  imei: "",
  published: false,
};

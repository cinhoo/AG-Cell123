"use client";
import Image from "next/image";
import { useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ImagePlus, Save } from "lucide-react";
import { catalogConfig as options, storageLabel } from "@/config/catalog";
import {
  emptyProduct,
  money,
  productName,
  productSchema,
  type Product,
  type ProductInput,
} from "@/lib/catalog";
import { api, ApiError } from "@/lib/api-client";
import { Field } from "./field";

export function ProductForm({
  product,
  onSaved,
  onCancel,
}: {
  product?: Product;
  onSaved: (value: Product) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<ProductInput>(() =>
    product
      ? {
          model: product.model,
          line: product.line,
          storage: product.storage,
          color: product.color,
          condition: product.condition,
          batteryHealth: product.batteryHealth,
          price: product.price,
          stock: product.stock,
          photos: product.photos,
          description: product.description,
          warranty: product.warranty,
          internalId: product.internalId,
          imei: product.imei,
          published: product.published,
        }
      : { ...emptyProduct },
  );
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>(
    {},
  );
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dirty, setDirty] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const update = <K extends keyof ProductInput>(
    key: K,
    value: ProductInput[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    setDirty(true);
    setErrors((current) => ({ ...current, [key]: [] }));
  };
  const attrs = (name: keyof ProductInput) => ({
    id: name,
    name,
    "aria-invalid": Boolean(errors[name]?.length),
    "aria-describedby": errors[name]?.length ? `${name}-error` : undefined,
  });
  const select = (name: "model" | "line" | "color" | "condition") => (
    <select
      {...attrs(name)}
      value={form[name]}
      onChange={(event) => {
        update(name, event.target.value as ProductInput[typeof name]);
        if (name === "condition")
          update(
            "batteryHealth",
            event.target.value === "Novo lacrado" ? null : form.batteryHealth,
          );
      }}
    >
      {options[
        name === "model"
          ? "models"
          : name === "line"
            ? "lines"
            : name === "color"
              ? "colors"
              : "conditions"
      ].map((value) => (
        <option key={value}>{value}</option>
      ))}
    </select>
  );
  const error = (name: string) => errors[name]?.[0];

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setMessage("");
    if (files.length + form.photos.length > options.maxPhotos) {
      setMessage(`Use até ${options.maxPhotos} fotos por aparelho.`);
      return;
    }
    const selected = Array.from(files);
    if (
      selected.some(
        (file) =>
          !(options.acceptedPhotoTypes as readonly string[]).includes(
            file.type,
          ) || file.size > options.maxPhotoBytes,
      )
    ) {
      setMessage("Use JPG, PNG ou WebP com até 5 MB por foto.");
      return;
    }
    setUploading(true);
    try {
      for (const file of selected) {
        const result = await api<{ path: string }>("/api/photos", {
          method: "POST",
          headers: { "Content-Type": file.type },
          body: file,
        });
        setForm((current) => ({
          ...current,
          photos: [...current.photos, result.path],
        }));
        setDirty(true);
      }
      setErrors((current) => ({ ...current, photos: [] }));
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Falha ao enviar fotos.",
      );
    } finally {
      setUploading(false);
    }
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    const parsed = productSchema.safeParse(form);
    if (!parsed.success) {
      const fields = parsed.error.flatten().fieldErrors;
      setErrors(fields);
      setMessage("Revise os campos indicados antes de salvar.");
      requestAnimationFrame(() =>
        formRef.current
          ?.querySelector<HTMLElement>("[aria-invalid='true']")
          ?.focus(),
      );
      return;
    }
    setBusy(true);
    try {
      const saved = await api<Product>(
        product ? `/api/products/${product.id}` : "/api/products",
        {
          method: product ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            ...(product ? { "If-Unmodified-Since": product.updatedAt } : {}),
          },
          body: JSON.stringify(parsed.data),
        },
      );
      onSaved(saved);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Não foi possível salvar.",
      );
      if (error instanceof ApiError) setErrors(error.fields);
    } finally {
      setBusy(false);
    }
  }
  function cancel() {
    if (
      !dirty ||
      window.confirm("Descartar as alterações que ainda não foram salvas?")
    )
      onCancel();
  }
  return (
    <form ref={formRef} onSubmit={save} noValidate className="product-form">
      <div className="editor-heading">
        <button type="button" className="text-button" onClick={cancel}>
          <ArrowLeft size={18} /> Voltar ao estoque
        </button>
        <h1>{product ? "Editar iPhone" : "Adicionar iPhone"}</h1>
        <p>
          Escolha as opções, adicione as fotos e salve. Publique quando estiver
          pronto.
        </p>
      </div>
      <div className="editor-layout">
        <div className="editor-sections">
          <fieldset className="glass form-section" disabled={busy || uploading}>
            <legend>Identificação</legend>
            <div className="form-grid">
              <Field name="model" label="Modelo" error={error("model")}>
                {select("model")}
              </Field>
              <Field name="line" label="Linha" error={error("line")}>
                {select("line")}
              </Field>
              <Field
                name="storage"
                label="Armazenamento"
                error={error("storage")}
              >
                <select
                  {...attrs("storage")}
                  value={form.storage}
                  onChange={(e) => update("storage", Number(e.target.value))}
                >
                  {options.storage.map((n) => (
                    <option key={n} value={n}>
                      {storageLabel(n)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field name="color" label="Cor" error={error("color")}>
                {select("color")}
              </Field>
            </div>
          </fieldset>
          <fieldset className="glass form-section" disabled={busy || uploading}>
            <legend>Estado e garantia</legend>
            <div className="form-grid">
              <Field
                name="condition"
                label="Condição"
                error={error("condition")}
              >
                {select("condition")}
              </Field>
              {form.condition !== "Novo lacrado" ? (
                <Field
                  name="batteryHealth"
                  label="Saúde da bateria (%)"
                  error={error("batteryHealth")}
                >
                  <input
                    {...attrs("batteryHealth")}
                    type="number"
                    min="1"
                    max="100"
                    value={form.batteryHealth ?? ""}
                    onChange={(e) =>
                      update(
                        "batteryHealth",
                        e.target.value === "" ? null : Number(e.target.value),
                      )
                    }
                  />
                </Field>
              ) : (
                <p className="field-note">
                  A bateria não é aferida em aparelhos lacrados.
                </p>
              )}
              <Field
                wide
                name="warranty"
                label="Garantia"
                error={error("warranty")}
                hint="Informe prazo, cobertura e condições reais da loja."
              >
                <input
                  {...attrs("warranty")}
                  maxLength={500}
                  value={form.warranty}
                  onChange={(e) => update("warranty", e.target.value)}
                />
              </Field>
              <Field
                wide
                name="description"
                label="Descrição"
                error={error("description")}
                hint="Inclua marcas de uso, acessórios e informações relevantes."
              >
                <textarea
                  {...attrs("description")}
                  rows={4}
                  maxLength={3000}
                  value={form.description}
                  onChange={(e) => update("description", e.target.value)}
                  placeholder="Conte os detalhes deste aparelho…"
                />
              </Field>
            </div>
          </fieldset>
          <fieldset className="glass form-section" disabled={busy || uploading}>
            <legend>Preço e estoque</legend>
            <div className="form-grid">
              <Field name="price" label="Preço (R$)" error={error("price")}>
                <input
                  {...attrs("price")}
                  type="number"
                  min="1"
                  max="100000"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="0,00"
                  value={form.price || ""}
                  onChange={(e) => update("price", Number(e.target.value))}
                />
              </Field>
              <Field
                name="stock"
                label="Quantidade em estoque"
                error={error("stock")}
              >
                <input
                  {...attrs("stock")}
                  type="number"
                  min="0"
                  max="10000"
                  value={Number.isNaN(form.stock) ? "" : form.stock}
                  onChange={(e) =>
                    update(
                      "stock",
                      e.target.value === "" ? NaN : Number(e.target.value),
                    )
                  }
                />
              </Field>
            </div>
          </fieldset>
          <fieldset className="glass form-section" disabled={busy || uploading}>
            <legend>Fotos do aparelho</legend>
            <p className="muted">
              A primeira foto será a capa. Até 8 fotos, 5 MB cada. JPG, PNG ou
              WebP.
            </p>
            <label className="upload-zone" htmlFor="photos">
              <ImagePlus size={28} />
              <span>
                {uploading ? "Preparando fotos…" : "Selecionar fotos"}
              </span>
              <small>
                Prefira fotos nítidas do aparelho real, sem dados pessoais.
              </small>
              <input
                {...attrs("photos")}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(e) => {
                  void upload(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
            {error("photos") && (
              <p id="photos-error" className="field-error" role="alert">
                {error("photos")}
              </p>
            )}
            <div className="photo-list">
              {form.photos.map((photo, index) => (
                <div className="photo-item" key={photo}>
                  <Image
                    unoptimized
                    src={photo}
                    alt={`Foto ${index + 1} do aparelho`}
                    width={120}
                    height={120}
                  />
                  <span>{index === 0 ? "Capa" : `Foto ${index + 1}`}</span>
                  {index > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        update("photos", [
                          photo,
                          ...form.photos.filter((p) => p !== photo),
                        ])
                      }
                    >
                      Usar como capa
                    </button>
                  )}
                  <button
                    type="button"
                    className="danger-text"
                    onClick={() =>
                      update(
                        "photos",
                        form.photos.filter((p) => p !== photo),
                      )
                    }
                  >
                    Remover
                  </button>
                </div>
              ))}
            </div>
          </fieldset>
          <fieldset className="glass form-section" disabled={busy || uploading}>
            <legend>
              Controle interno <span className="private-badge">Privado</span>
            </legend>
            <p className="muted">
              Opcional. Estes dados não aparecem no catálogo público.
            </p>
            <div className="form-grid">
              <Field
                name="internalId"
                label="Código interno"
                error={error("internalId")}
              >
                <input
                  {...attrs("internalId")}
                  maxLength={80}
                  value={form.internalId}
                  onChange={(e) => update("internalId", e.target.value)}
                  autoComplete="off"
                  placeholder="Ex.: AG-001"
                />
              </Field>
              <Field
                name="imei"
                label="IMEI"
                error={error("imei")}
                hint="15 dígitos, sem espaços."
              >
                <input
                  {...attrs("imei")}
                  inputMode="numeric"
                  maxLength={15}
                  value={form.imei}
                  onChange={(e) => update("imei", e.target.value)}
                  autoComplete="off"
                />
              </Field>
            </div>
          </fieldset>
        </div>
        <aside className="editor-summary glass">
          <span className="muted">Resumo do anúncio</span>
          <h2>{productName(form)}</h2>
          <p>
            {storageLabel(form.storage)} · {form.color}
          </p>
          <strong className="summary-price">{money(form.price || 0)}</strong>
          <p>
            {form.condition} · {form.stock || 0} em estoque
          </p>
          <hr />
          <label className="check-label">
            <input
              type="checkbox"
              checked={form.published}
              disabled={busy || uploading}
              onChange={(e) => update("published", e.target.checked)}
            />
            <span>Publicar no catálogo</span>
          </label>
          <small>Desmarcado, o aparelho fica salvo como rascunho.</small>
          <button
            type="submit"
            className="gold-button"
            disabled={busy || uploading}
          >
            <Save size={18} />
            {busy ? "Salvando…" : "Salvar iPhone"}
          </button>
          <button
            type="button"
            className="secondary-button"
            disabled={busy || uploading}
            onClick={cancel}
          >
            Cancelar
          </button>
          <p role="status" className="field-error">
            {message}
          </p>
        </aside>
      </div>
    </form>
  );
}

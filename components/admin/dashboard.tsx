/* eslint-disable @next/next/no-location-assign-relative-destination -- Full navigation clears cached admin data after session changes. */
"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { LogOut, Plus, Search, Smartphone } from "lucide-react";
import { api } from "@/lib/api-client";
import { money, productName, type Product } from "@/lib/catalog";
import { storageLabel } from "@/config/catalog";
import { ProductForm } from "./product-form";

export function Dashboard({ initialProducts }: { initialProducts: Product[] }) {
  const [products, setProducts] = useState(initialProducts);
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function remove(product: Product) {
    if (
      !window.confirm(
        `Remover ${productName(product)} do estoque? Esta ação não pode ser desfeita.`,
      )
    )
      return;
    setBusy(true);
    try {
      await api(`/api/products/${product.id}`, { method: "DELETE" });
      setProducts((current) => current.filter((p) => p.id !== product.id));
      setMessage("iPhone removido.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Não foi possível remover.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function refresh() {
    try {
      setProducts(await api<Product[]>("/api/products?admin=1"));
      setMessage("Estoque atualizado.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Falha ao atualizar.",
      );
    }
  }
  async function logout() {
    setBusy(true);
    try {
      await api("/api/auth", { method: "DELETE" });
      window.location.assign("/admin/login");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Falha ao sair.");
      setBusy(false);
    }
  }
  const filtered = products.filter((p) =>
    `${productName(p)} ${p.color} ${p.internalId}`
      .toLocaleLowerCase("pt-BR")
      .includes(search.toLocaleLowerCase("pt-BR")),
  );
  return (
    <main className="admin-shell">
      <header className="admin-header">
        <Link href="/" prefetch={false} className="wordmark">
          AG <span>CELL</span>
          <small>Gestão do catálogo</small>
        </Link>
        <div>
          <Link href="/#catalogo" prefetch={false} className="text-button">
            Ver site
          </Link>
          <button
            type="button"
            className="text-button"
            onClick={logout}
            disabled={busy}
          >
            <LogOut size={17} /> Sair
          </button>
        </div>
      </header>
      {editing ? (
        <ProductForm
          key={editing === "new" ? "new" : editing.id}
          product={editing === "new" ? undefined : editing}
          onCancel={() => setEditing(null)}
          onSaved={(saved) => {
            setProducts((current) => [
              saved,
              ...current.filter((p) => p.id !== saved.id),
            ]);
            setEditing(null);
            setMessage("iPhone salvo com sucesso.");
          }}
        />
      ) : (
        <>
          <div className="admin-title">
            <div>
              <p className="muted">Seu catálogo, em dia.</p>
              <h1>Estoque de iPhones</h1>
            </div>
            <button
              type="button"
              className="gold-button"
              onClick={() => setEditing("new")}
            >
              <Plus size={19} />
              Adicionar iPhone
            </button>
          </div>
          <div className="stats-strip glass">
            <div>
              <strong>{products.length}</strong>
              <span>Modelos cadastrados</span>
            </div>
            <div>
              <strong>{products.reduce((sum, p) => sum + p.stock, 0)}</strong>
              <span>Aparelhos em estoque</span>
            </div>
            <div>
              <strong>{products.filter((p) => p.published).length}</strong>
              <span>Anúncios publicados</span>
            </div>
          </div>
          <div className="stock-toolbar">
            <label className="search-field">
              <Search size={19} />
              <input
                aria-label="Buscar por modelo, cor ou código"
                placeholder="Buscar modelo, cor ou código…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <button
              type="button"
              className="secondary-button"
              onClick={refresh}
            >
              Atualizar lista
            </button>
          </div>
          <p role="status" className="status-message">
            {message}
          </p>
          <div className="stock-list">
            {filtered.map((product) => (
              <article className="stock-row glass" key={product.id}>
                <div className="stock-image">
                  {product.photos[0] ? (
                    <Image
                      unoptimized
                      src={product.photos[0]}
                      alt={productName(product)}
                      width={80}
                      height={80}
                    />
                  ) : (
                    <Smartphone />
                  )}
                </div>
                <div className="stock-description">
                  <h2>{productName(product)}</h2>
                  <p>
                    {storageLabel(product.storage)} · {product.color} ·{" "}
                    {product.condition}
                  </p>
                  <span className="status-pill">
                    {product.published ? "Publicado" : "Rascunho"}
                  </span>
                </div>
                <div className="stock-price">
                  <strong>{money(product.price)}</strong>
                  <span>{product.stock} em estoque</span>
                </div>
                <div className="row-actions">
                  <button
                    type="button"
                    className="secondary-button"
                    disabled={busy}
                    onClick={() => setEditing(product)}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className="remove-button"
                    disabled={busy}
                    onClick={() => remove(product)}
                  >
                    Remover
                  </button>
                </div>
              </article>
            ))}
          </div>
          {!filtered.length && (
            <div className="empty-state glass">
              <Smartphone size={36} />
              <h2>
                {products.length
                  ? "Nenhum iPhone encontrado"
                  : "Tudo pronto para seu primeiro iPhone"}
              </h2>
              <p>
                {products.length
                  ? "Tente outro modelo, cor ou código."
                  : "Cadastre os aparelhos da loja. Você pode salvar como rascunho antes de publicar."}
              </p>
              {!products.length && (
                <button
                  type="button"
                  className="gold-button"
                  onClick={() => setEditing("new")}
                >
                  Adicionar iPhone
                </button>
              )}
            </div>
          )}
        </>
      )}
    </main>
  );
}

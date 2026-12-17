"use client";
import Image from "next/image";
import { useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Menu,
  Search,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import { whatsappLink } from "@/config/company";
import { catalogConfig, storageLabel } from "@/config/catalog";
import { money, productName, type PublicProduct } from "@/lib/catalog";
import { MobileHeroCopy } from "@/components/mobile-hero";

export function Storefront({ products }: { products: PublicProduct[] }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [selected, setSelected] = useState<PublicProduct | null>(null);
  const [photo, setPhoto] = useState(0);
  const [search, setSearch] = useState("");
  const [condition, setCondition] = useState("");
  const [sort, setSort] = useState("recent");
  const visible = products
    .filter(
      (p) =>
        `${productName(p)} ${p.color} ${storageLabel(p.storage)}`
          .toLocaleLowerCase("pt-BR")
          .includes(search.toLocaleLowerCase("pt-BR")) &&
        (!condition || p.condition === condition),
    )
    .sort((a, b) =>
      sort === "asc"
        ? a.price - b.price
        : sort === "desc"
          ? b.price - a.price
          : b.updatedAt.localeCompare(a.updatedAt),
    );
  return (
    <main id="inicio">
      <a href="#catalogo" className="skip-link">
        Pular para o catálogo
      </a>
      <section
        className="campaign"
        aria-label="AG CELL — iPhones novos e seminovos"
      >
        <picture className="hero-picture">
          <source
            media="(width < 768px)"
            srcSet="/images/hero-mobile-pocket-480.webp 480w, /images/hero-mobile-pocket-863.webp 863w"
            sizes="100vw"
            width={863}
            height={1008}
          />
          <Image
            className="hero-background"
            sizes="100vw"
            quality={90}
            loading="eager"
            src="/images/hero-original.png"
            width={1672}
            height={941}
            alt="iPhone em destaque na AG CELL"
            fetchPriority="high"
          />
        </picture>
        <div className="hero-shade" aria-hidden="true" />
        <header className="site-header">
          <a href="#inicio" aria-label="AG CELL — início" className="brand">
            <Image
              unoptimized
              src="/logo.png"
              alt="AG CELL"
              width={1280}
              height={1280}
            />
          </a>
          <button
            type="button"
            className="menu-toggle glass"
            aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
            aria-expanded={menuOpen}
            aria-controls="navigation"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
          <nav
            id="navigation"
            aria-label="Navegação principal"
            className={`navigation glass ${menuOpen ? "is-open" : ""}`}
            onKeyDown={(e) => {
              if (e.key === "Escape") setMenuOpen(false);
            }}
          >
            <a
              href="#inicio"
              className="active"
              onClick={() => setMenuOpen(false)}
            >
              Início
            </a>
            <a href="#catalogo" onClick={() => setMenuOpen(false)}>
              iPhones
            </a>
            <button
              type="button"
              onClick={() => {
                setAboutOpen(true);
                setMenuOpen(false);
              }}
            >
              Sobre nós
            </button>
            <a
              href={whatsappLink("Olá! Gostaria de falar com a AG CELL.")}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMenuOpen(false)}
            >
              Contato <ArrowRight size={15} aria-hidden="true" />
            </a>
          </nav>
        </header>
        <div className="hero-copy hero-copy-desktop">
          <div className="hero-kicker">
            <span /> Uma nova experiência começa aqui
          </div>
          <h1>
            Seu próximo
            <br />
            iPhone está aqui.
          </h1>
          <p>
            Escolha o seu próximo iPhone.
            <br />
            Novos e seminovos, com a confiança da AG CELL.
          </p>
          <div className="hero-actions">
            <a className="gold-button" href="#catalogo">
              Explorar iPhones <ArrowRight size={20} aria-hidden="true" />
            </a>
            <a
              className="hero-contact"
              href={whatsappLink()}
              target="_blank"
              rel="noopener noreferrer"
            >
              Fale com a loja
            </a>
          </div>
        </div>
        <MobileHeroCopy />
        <ul className="benefits glass" aria-label="Nossos diferenciais">
          <li>
            <ShieldCheck aria-hidden="true" />
            <div>
              <strong>Compra com confiança</strong>
              <span>Atendimento direto com a loja</span>
            </div>
          </li>
          <li>
            <Smartphone aria-hidden="true" />
            <div>
              <strong>Novos e seminovos</strong>
              <span>Um iPhone para o seu momento</span>
            </div>
          </li>
          <li>
            <BadgeCheck aria-hidden="true" />
            <div>
              <strong>Cuidado em cada detalhe</strong>
              <span>Consulte a garantia de cada aparelho</span>
            </div>
          </li>
        </ul>
      </section>
      <section id="catalogo" className="catalog-section">
        <div className="catalog-heading">
          <div>
            <p className="section-kicker">Encontre o seu</p>
            <h2>Qual iPhone combina com você?</h2>
          </div>
          <p>
            Confira os aparelhos da loja.
            <br />
            Escolha e converse com a gente.
          </p>
        </div>
        {products.length > 0 && (
          <div className="catalog-toolbar glass">
            <label className="search-field">
              <Search size={19} aria-hidden="true" />
              <input
                aria-label="Buscar iPhones"
                placeholder="Modelo, cor ou capacidade"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <select
              aria-label="Filtrar por condição"
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
            >
              <option value="">Todas as condições</option>
              {catalogConfig.conditions.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <select
              aria-label="Ordenar iPhones"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="recent">Mais recentes</option>
              <option value="asc">Menor preço</option>
              <option value="desc">Maior preço</option>
            </select>
          </div>
        )}
        <div className="catalog-grid">
          {visible.map((product) => (
            <article className="product-card glass" key={product.id}>
              <button
                className="product-photo"
                aria-label={`Ver detalhes de ${productName(product)}`}
                onClick={() => {
                  setSelected(product);
                  setPhoto(0);
                }}
              >
                <span className="status-pill">
                  {product.stock ? product.condition : "Indisponível"}
                </span>
                <Image
                  unoptimized
                  src={product.photos[0]}
                  alt={`${productName(product)} ${product.color}`}
                  width={600}
                  height={600}
                  loading="lazy"
                />
              </button>
              <div className="product-info">
                <p>
                  {storageLabel(product.storage)} · {product.color}
                </p>
                <h3>{productName(product)}</h3>
                <strong>{money(product.price)}</strong>
                <button
                  className="secondary-button"
                  onClick={() => {
                    setSelected(product);
                    setPhoto(0);
                  }}
                >
                  Ver detalhes <ArrowRight size={17} />
                </button>
              </div>
            </article>
          ))}
        </div>
        {!visible.length && (
          <div className="catalog-empty glass">
            <Smartphone size={32} aria-hidden="true" />
            <div>
              <h3>
                {products.length
                  ? "Nenhum aparelho encontrado"
                  : "Vamos encontrar seu próximo iPhone?"}
              </h3>
              <p>
                {products.length
                  ? "Experimente outro modelo ou condição."
                  : "Fale com a AG CELL para consultar os modelos disponíveis e receber uma indicação para você."}
              </p>
            </div>
            {products.length ? (
              <button
                className="secondary-button"
                onClick={() => {
                  setSearch("");
                  setCondition("");
                }}
              >
                Limpar filtros
              </button>
            ) : (
              <a
                className="gold-button"
                href={whatsappLink()}
                target="_blank"
                rel="noopener noreferrer"
              >
                Consultar disponibilidade <ArrowRight size={18} />
              </a>
            )}
          </div>
        )}
      </section>
      <footer className="site-footer">
        <a className="wordmark" href="#inicio">
          AG <span>CELL</span>
        </a>
        <p>Seu próximo iPhone está aqui.</p>
        <a href={whatsappLink()} target="_blank" rel="noopener noreferrer">
          Atendimento pelo WhatsApp
        </a>
        <a href="/admin">Acesso à loja</a>
      </footer>
      <Dialog open={aboutOpen} onOpenChange={setAboutOpen}>
        <DialogContent showCloseButton={false} className="store-dialog">
          <DialogClose className="dialog-close" aria-label="Fechar">
            <X size={20} />
          </DialogClose>
          <DialogTitle className="dialog-title">Sobre a AG CELL</DialogTitle>
          <DialogDescription className="dialog-description">
            Na AG CELL, você encontra iPhones novos e seminovos com confiança e
            qualidade. Converse diretamente com a loja para escolher seu
            aparelho e conhecer as condições de compra e garantia.
          </DialogDescription>
          <a
            href={whatsappLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="gold-button"
          >
            Fale com a AG CELL <ArrowRight size={18} />
          </a>
        </DialogContent>
      </Dialog>
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="store-dialog product-dialog"
        >
          <DialogClose className="dialog-close" aria-label="Fechar">
            <X size={20} />
          </DialogClose>
          {selected && (
            <>
              <div className="detail-gallery">
                <Image
                  unoptimized
                  className="detail-main-photo"
                  src={selected.photos[photo]}
                  alt={`${productName(selected)} — foto ${photo + 1}`}
                  width={600}
                  height={600}
                />
                <div className="detail-thumbnails">
                  {selected.photos.map((src, index) => (
                    <button
                      key={src}
                      aria-label={`Ver foto ${index + 1}`}
                      aria-pressed={photo === index}
                      onClick={() => setPhoto(index)}
                    >
                      <Image
                        unoptimized
                        src={src}
                        width={60}
                        height={60}
                        alt=""
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div className="detail-copy">
                <span className="status-pill">{selected.condition}</span>
                <DialogTitle className="dialog-title">
                  {productName(selected)}
                </DialogTitle>
                <DialogDescription className="dialog-description">
                  {storageLabel(selected.storage)} · {selected.color}
                </DialogDescription>
                <strong className="detail-price">
                  {money(selected.price)}
                </strong>
                <dl>
                  <div>
                    <dt>Disponibilidade</dt>
                    <dd>
                      {selected.stock > 0 ? "Em estoque" : "Indisponível"}
                    </dd>
                  </div>
                  {selected.batteryHealth !== null && (
                    <div>
                      <dt>Saúde da bateria</dt>
                      <dd>{selected.batteryHealth}%</dd>
                    </div>
                  )}
                  <div>
                    <dt>Garantia</dt>
                    <dd>{selected.warranty}</dd>
                  </div>
                </dl>
                {selected.description && (
                  <p className="detail-description">{selected.description}</p>
                )}
                <a
                  className="gold-button"
                  href={whatsappLink(
                    `Olá! Tenho interesse no ${productName(selected)}, ${storageLabel(selected.storage)}, ${selected.color}, por ${money(selected.price)}. Referência: ${selected.id}. ${selected.stock ? "Ainda está disponível?" : "Podem avisar quando estiver disponível?"}`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {selected.stock ? "Tenho interesse" : "Consultar reposição"}
                  <ArrowRight size={18} />
                </a>
                <small>
                  Disponibilidade e condições confirmadas com a loja.
                </small>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}

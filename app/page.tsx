"use client";
import { ArrowRight, BadgeCheck, Menu, ShieldCheck, Smartphone, X } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogClose } from "@/components/ui/dialog";

const whatsapp = "https://wa.me/5551985491076";
const catalog = whatsapp + "?text=" + encodeURIComponent("Olá! Quero conhecer os iPhones novos e seminovos da AG CELL.");

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  return (
    <main id="inicio" className="campaign relative isolate bg-[#030303] text-white">
      <a href="#conteudo" className="skip-link">Pular para o conteúdo</a>
      <div className="atmosphere pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="upper-glow" /><div className="light-beam beam-top" /><div className="light-beam beam-bottom" /><div className="floor" />
      </div>
      <header className="site-header relative z-20 flex items-start justify-between">
        <a href="#inicio" aria-label="AG CELL — início" className="brand block shrink-0">
          <img src="/logo.png" alt="AG CELL" width="1280" height="1280" />
        </a>
        <button type="button" className="menu-toggle flex items-center justify-center" aria-label={menuOpen ? "Fechar menu" : "Abrir menu"} aria-expanded={menuOpen} aria-controls="navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
        <nav id="navigation" aria-label="Navegação principal" className={"navigation flex items-center " + (menuOpen ? "is-open" : "")}>
          <a href="#inicio" className="active" aria-current="page" onClick={() => setMenuOpen(false)}>INÍCIO</a>
          <a href={catalog} target="_blank" rel="noopener noreferrer" onClick={() => setMenuOpen(false)}>IPHONES</a>
          <button type="button" onClick={() => { setAboutOpen(true); setMenuOpen(false); }}>SOBRE NÓS</button>
          <a href={whatsapp + "?text=" + encodeURIComponent("Olá! Gostaria de falar com a AG CELL.")} target="_blank" rel="noopener noreferrer" onClick={() => setMenuOpen(false)}>CONTATO</a>
        </nav>
      </header>
      <div id="conteudo" className="hero-copy relative z-10">
        <h1 className="headline"><span className="block">Seu próximo</span><span className="gold-text block font-bold">iPhone está aqui.</span></h1>
        <p className="subtitle">iPhones novos e seminovos com<br className="desktop-break" /> confiança e qualidade.</p>
        <a className="gold-button inline-flex items-center justify-center gap-6 rounded-full font-semibold" href={catalog} target="_blank" rel="noopener noreferrer">Ver iPhones <ArrowRight size={25} strokeWidth={1.7} aria-hidden="true" /></a>
        <ul className="benefits flex items-center" aria-label="Nossos diferenciais">
          <li className="flex items-center"><ShieldCheck aria-hidden="true" /><span>NOVOS</span></li>
          <li className="flex items-center"><Smartphone aria-hidden="true" /><span>SEMINOVOS</span></li>
          <li className="flex items-center"><BadgeCheck aria-hidden="true" /><span>QUALIDADE GARANTIDA</span></li>
        </ul>
      </div>
      <div className="product-scene" role="img" aria-label="Três iPhones em tons de dourado e titânio, iluminados por luz dourada e refletidos sobre uma superfície escura">
        <div className="product-glow" aria-hidden="true" />
        <div className="phones">
          <img className="phone-image" src="/iphones.png" width="1280" height="1218" alt="" fetchPriority="high" />
          <img className="phone-reflection" src="/iphones.png" width="1280" height="1218" alt="" aria-hidden="true" />
        </div>
      </div>
      <Dialog open={aboutOpen} onOpenChange={setAboutOpen}>
        <DialogContent showCloseButton={false} className="border-[#c6944b]/30 bg-[#0b0a08] p-8 text-white sm:p-10">
          <DialogClose className="absolute right-4 top-4 rounded p-2 text-[#d8bd8a]" aria-label="Fechar"><X size={20} /></DialogClose>
          <DialogTitle className="text-3xl font-semibold text-[#f3c76c]">Sobre a AG CELL</DialogTitle>
          <DialogDescription className="text-base leading-relaxed text-[#c9c6c1]">Seu próximo iPhone está aqui. Na AG CELL, você encontra iPhones novos e seminovos com confiança e qualidade.</DialogDescription>
          <a href={catalog} target="_blank" rel="noopener noreferrer" className="gold-button mt-3 inline-flex items-center justify-center gap-3 rounded-full font-semibold">Fale com a AG CELL <ArrowRight size={20} /></a>
        </DialogContent>
      </Dialog>
    </main>
  );
}


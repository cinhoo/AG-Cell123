"use client";
import { ArrowRight, BadgeCheck, Menu, ShieldCheck, Smartphone, X } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { DemandForm } from "@/components/trade/demand-form";
import { TradeForm } from "@/components/trade/trade-form";
import { AboutContact } from "@/components/trade/about-contact";
import { Catalog } from "@/components/catalog/catalog";
import "./refinements.css";

import {OfficialHero} from '@/components/official-hero';
import './glass.css';
export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [active,setActive]=useState('inicio');const [scrolled,setScrolled]=useState(false);const headerRef=useRef<HTMLElement>(null);const toggleRef=useRef<HTMLButtonElement>(null);
  useEffect(()=>{const update=()=>{setScrolled(window.scrollY>24);const ids=['inicio','catalogo','vender-trocar','sobre','contato'];let current='inicio';for(const id of ids){const section=document.getElementById(id);if(section&&section.getBoundingClientRect().top<=150)current=id;}setActive(current);};window.addEventListener('scroll',update,{passive:true});update();return()=>window.removeEventListener('scroll',update);},[]);
  useEffect(()=>{if(!menuOpen)return;const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){setMenuOpen(false);toggleRef.current?.focus();}};const outside=(e:PointerEvent)=>{if(!headerRef.current?.contains(e.target as Node))setMenuOpen(false);};const focus=(e:FocusEvent)=>{if(!headerRef.current?.contains(e.target as Node))setMenuOpen(false);};window.addEventListener('keydown',key);window.addEventListener('pointerdown',outside);window.addEventListener('focusin',focus);return()=>{window.removeEventListener('keydown',key);window.removeEventListener('pointerdown',outside);window.removeEventListener('focusin',focus);};},[menuOpen]);
  return (
    <>
      <header ref={headerRef} className={"site-header z-40 flex items-start justify-between "+(scrolled?"is-scrolled":"")}>
        <a href="#inicio" aria-label="AG CELL — início" className="brand block shrink-0">
          <img src="/logo.png" alt="AG CELL" width="1280" height="1280" />
        </a>
        <button ref={toggleRef} type="button" className="menu-toggle flex items-center justify-center" aria-label={menuOpen ? "Fechar menu" : "Abrir menu"} aria-expanded={menuOpen} aria-controls="navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
        <nav id="navigation" aria-label="Navegação principal" className={"navigation flex items-center " + (menuOpen ? "is-open" : "")}>
          {[['inicio','INÍCIO'],['catalogo','CATÁLOGO'],['vender-trocar','VENDER/TROCAR'],['sobre','SOBRE NÓS'],['contato','CONTATO']].map(([id,label])=><a key={id} href={'#'+id} className={active===id?'active':''} aria-current={active===id?'location':undefined} onClick={()=>setMenuOpen(false)}>{label}</a>)}
        <a className="navbar-cta" href="#catalogo" onClick={()=>setMenuOpen(false)}>Ver catálogo <ArrowRight size={15}/></a></nav>
      </header>
    <main>
    <section id="inicio" aria-label="AG CELL" className="campaign relative isolate bg-[#030303] text-white">
      <a href="#conteudo" className="skip-link">Pular para o conteúdo</a>
      <div className="atmosphere pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="upper-glow" /><div className="light-beam beam-top" /><div className="light-beam beam-bottom" /><div className="floor" />
      </div>

      <div id="conteudo" className="hero-copy relative z-10">
        <h1 className="headline"><span className="block">Seu próximo</span><span className="gold-text block font-bold">iPhone está aqui.</span></h1>
        <p className="subtitle">iPhones novos e seminovos com<br className="desktop-break" /> confiança e qualidade.</p>
        <a className="gold-button inline-flex items-center justify-center gap-6 rounded-full font-semibold" href="#catalogo">Ver Catálogo <ArrowRight size={25} strokeWidth={1.7} aria-hidden="true" /></a>
        <ul className="benefits flex items-center" aria-label="Nossos diferenciais">
          <li className="flex items-center"><ShieldCheck aria-hidden="true" /><span>NOVOS</span></li>
          <li className="flex items-center"><Smartphone aria-hidden="true" /><span>SEMINOVOS</span></li>
          <li className="flex items-center"><BadgeCheck aria-hidden="true" /><span>QUALIDADE GARANTIDA</span></li>
        </ul>
      </div>
      <div className="product-scene" role="img" aria-label="iPhone Air dourado, iPhone 18 Pro Max preto e iPhone Duo escuro, em composição com imagens oficiais e reflexos">
        <div className="product-glow" aria-hidden="true" />
        <OfficialHero />
      </div>
    </section>
    <Catalog />
    <DemandForm />
    <TradeForm />
    <AboutContact />
    </main>
    </>
  );
}


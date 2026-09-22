"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, SearchX, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { formatMoney, storageLabel } from "@/src/lib/format";
import type { Product } from "@/src/data/types";
import { activeFilterCount, emptyFilters, filterProducts, type Filters } from "@/src/lib/catalog";
import { FilterControls } from "./filters";
import { ProductCard } from "./product-card";
import { ProductDetails } from "./product-details";
import "./catalog.css";

import { api } from '@/src/lib/api';
export function Catalog() {
 const [products,setProducts]=useState<Product[]>([]);
 const [loading,setLoading]=useState(true);
 const [loadError,setLoadError]=useState('');
 const load=()=>api<{products:Product[]}>('/products').then(data=>{setProducts(data.products);setLoadError('');}).catch(error=>setLoadError(error.message)).finally(()=>setLoading(false));
 useEffect(()=>{void load();const refresh=()=>void load();window.addEventListener('focus',refresh);const timer=setInterval(refresh,30000);return()=>{window.removeEventListener('focus',refresh);clearInterval(timer);};},[]);
 const [filters,setFilters]=useState<Filters>({...emptyFilters});
 const [mobileOpen,setMobileOpen]=useState(false);
 const [selected,setSelected]=useState<Product|null>(null);
 const lastFocus=useRef<HTMLElement|null>(null);
 const results=useMemo(()=>filterProducts(products,filters),[filters,products]);
 const activeCount=activeFilterCount(filters);
 const update=(patch:Partial<Filters>)=>setFilters(current=>({...current,...patch}));
 const clear=()=>setFilters({...emptyFilters});
 const openProduct=(product:Product)=>{lastFocus.current=document.activeElement as HTMLElement;setSelected(product);};
 const chips: {key:keyof Filters;label:string}[]=[];
 if(filters.line)chips.push({key:"line",label:"iPhone "+filters.line});
 if(filters.storage)chips.push({key:"storage",label:storageLabel(Number(filters.storage))});
 if(filters.condition)chips.push({key:"condition",label:filters.condition});
 if(filters.minPrice)chips.push({key:"minPrice",label:"A partir de "+formatMoney(Number(filters.minPrice))});
 if(filters.maxPrice)chips.push({key:"maxPrice",label:"Até "+formatMoney(Number(filters.maxPrice))});
 return <section id="catalogo" className="catalog-section" aria-labelledby="catalog-title">
  <div className="catalog-container">
   <header className="catalog-heading"><p className="catalog-eyebrow"><span/>Catálogo AG CELL</p><h2 id="catalog-title">Encontre o iPhone<br className="catalog-title-break"/> ideal para você.</h2><p>Modelos novos e seminovos, selecionados com qualidade e procedência.</p></header>
   <div className="catalog-filterbar desktop-filters"><FilterControls filters={filters} onChange={update} onClear={clear}/></div>
   <div className="mobile-filterbar"><Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
    <SheetTrigger asChild><Button className="catalog-outline filters-trigger"><SlidersHorizontal size={18}/>Filtros{activeCount>0&&<span className="filter-count">{activeCount}</span>}</Button></SheetTrigger>
    <SheetContent className="filters-sheet" showCloseButton={false}>
     <div className="filter-sheet-header"><div><SheetTitle>Encontre seu iPhone</SheetTitle><SheetDescription>Combine os filtros para refinar sua seleção.</SheetDescription></div><SheetClose asChild><Button className="icon-control" aria-label="Fechar filtros"><X/></Button></SheetClose></div>
     <div className="filter-sheet-body"><FilterControls filters={filters} onChange={update} onClear={clear}/></div>
     <div className="filter-sheet-footer"><SheetClose asChild><Button className="catalog-gold">Ver {results.length} {results.length===1?"aparelho":"aparelhos"}</Button></SheetClose></div>
    </SheetContent>
   </Sheet></div>
   <div className="catalog-results-toolbar"><p role="status" aria-live="polite"><strong>{results.length}</strong> {results.length===1?"aparelho encontrado":"aparelhos encontrados"}</p><label className="catalog-sort"><span>Ordenar por</span><NativeSelect aria-label="Ordenar por" className="sort-select" value={filters.sort} onChange={event=>update({sort:event.target.value as Filters["sort"]})}><option value="recent">Mais recentes</option><option value="price-asc">Menor preço</option><option value="price-desc">Maior preço</option></NativeSelect></label></div>
   {chips.length>0&&<div className="active-filters" aria-label="Filtros aplicados">{chips.map(chip=><button type="button" key={chip.key} onClick={()=>update({[chip.key]:""})} aria-label={"Remover filtro: "+chip.label}>{chip.label}<X size={13}/></button>)}<button className="remove-all" type="button" onClick={clear}>Limpar filtros</button></div>}
   {loading?<div className="catalog-empty" role="status">Carregando os aparelhos…</div>:loadError?<div className="catalog-empty" role="alert"><p>{loadError}</p><Button className="catalog-gold" onClick={load}>Tentar novamente</Button></div>:results.length>0?<div className="catalog-grid">{results.map((product,index)=><ProductCard key={product.sku} product={product} onDetails={openProduct} index={index}/>)}</div>:<div className="catalog-empty"><SearchX size={36} aria-hidden="true"/><h3>Nenhum iPhone por aqui.</h3><p>Não encontramos aparelhos com essa combinação. Experimente remover um filtro ou explorar todos os modelos.</p><Button className="catalog-gold" onClick={clear}>Limpar filtros</Button></div>}
   <div className="catalog-footnote"><p>Consulte as condições de parcelamento com a loja. Os aparelhos de demonstração estão identificados nos detalhes.</p><a href="#inicio">Voltar ao início <ArrowUp size={16}/></a></div>
  </div>
  <ProductDetails products={products} product={selected ? products.find(p=>p.sku===selected.sku)||null : null} onClose={()=>setSelected(null)} onSelect={setSelected} returnFocus={()=>lastFocus.current?.focus()}/>
 </section>;
}



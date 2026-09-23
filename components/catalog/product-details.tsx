"use client";
import {useStoreSettings} from '@/hooks/use-store-settings';
import { useRef, useState } from "react";
import { ArrowRight, BadgeCheck, Check, ChevronLeft, ChevronRight, Package, ScanFace, ShieldCheck, Smartphone, Sparkles, X, ZoomIn, ZoomOut } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatMoney, storageLabel } from "@/src/lib/format";
import { generateWhatsAppLink } from "@/src/config/company";
import type { Product } from "@/src/data/types";
import { WhatsAppIcon } from "./product-card";

function Gallery({product}:{product:Product}) {
 const [imageIndex,setImageIndex]=useState(0);
 const [enlarged,setEnlarged]=useState(false);
 const [zoom,setZoom]=useState(false);
 const image=product.gallery[imageIndex];
 const move=(direction:number)=>{setImageIndex(index=>(index+direction+product.gallery.length)%product.gallery.length);setZoom(false);};
 return <div className="product-gallery">
   <button className={"gallery-main " + (image.className || "")} type="button" aria-label={"Ampliar imagem: "+image.label+" do "+product.name} onClick={()=>{setZoom(false);setEnlarged(true);}}>
    <img src={image.src} alt={image.label+" do "+product.name+" "+product.color} width="700" height="700"/>
    <span className="zoom-caption"><ZoomIn size={17}/>Ampliar imagem</span>
   </button>
   <div className="gallery-thumbnails" aria-label="Vistas do aparelho">{product.gallery.map((photo,index)=>
    <button type="button" key={index} aria-pressed={index===imageIndex} aria-label={"Ver "+photo.label.toLowerCase()} onClick={()=>setImageIndex(index)}>
     <span className={"thumbnail-image "+(photo.className||"")}><img src={photo.src} alt="" width="150" height="150" loading="lazy"/></span><span>{photo.label}</span>
    </button>)}</div>
   <p className="gallery-note">Fotos de referência do modelo e da cor. Consulte fotos da unidade com a loja.</p>
   <Dialog open={enlarged} onOpenChange={setEnlarged}>
    <DialogContent className="catalog-lightbox" showCloseButton={false} onKeyDown={event=>{if(event.key==="ArrowRight"){event.preventDefault();move(1);}if(event.key==="ArrowLeft"){event.preventDefault();move(-1);}}}>
     <div className="lightbox-header"><div><DialogTitle>{product.name} · {image.label}</DialogTitle><DialogDescription>{product.color} — foto de referência</DialogDescription></div><DialogClose asChild><Button className="icon-control" aria-label="Fechar imagem ampliada"><X/></Button></DialogClose></div>
     <div className="lightbox-stage">
      <Button className="lightbox-prev icon-control" aria-label="Imagem anterior" onClick={()=>move(-1)}><ChevronLeft/></Button>
      <button type="button" className={"lightbox-image "+(image.className||"")+(zoom?" is-zoomed":"")} onClick={()=>setZoom(!zoom)} aria-label={zoom?"Reduzir imagem":"Aumentar imagem"}>
       <img src={image.src} alt={image.label+" do "+product.name} width="1000" height="1000"/>
      </button>
      <Button className="lightbox-next icon-control" aria-label="Próxima imagem" onClick={()=>move(1)}><ChevronRight/></Button>
     </div>
     <div className="lightbox-footer"><span>{imageIndex+1} de {product.gallery.length}</span><Button className="catalog-outline" onClick={()=>setZoom(!zoom)}>{zoom?<ZoomOut/>:<ZoomIn/>}{zoom?"Reduzir":"Ampliar"}</Button></div>
    </DialogContent>
   </Dialog>
 </div>;
}

export function ProductDetails({products,product,onClose,onSelect,returnFocus}:{products:Product[];product:Product|null;onClose:()=>void;onSelect:(product:Product)=>void;returnFocus:()=>void}) {
 const settings=useStoreSettings();
 const content=useRef<HTMLDivElement>(null);
 const related=product?products.filter(p=>p.sku!==product.sku&&p.id!==product.id).sort((a,b)=>Math.abs(a.price-product.price)-Math.abs(b.price-product.price)).slice(0,3):[];
 const selectRelated=(next:Product)=>{onSelect(next);content.current?.scrollTo({top:0,behavior:"instant"});};
 return <Dialog open={!!product} onOpenChange={open=>{if(!open)onClose();}}>
  {product&&<DialogContent ref={content} className="product-dialog" showCloseButton={false} onCloseAutoFocus={event=>{event.preventDefault();returnFocus();}}>
   <div className="detail-topline"><span>AG CELL <span>/</span> Catálogo</span><DialogClose asChild><Button className="detail-close catalog-outline"><X size={17}/>Fechar</Button></DialogClose></div>
   <div className="detail-main">
    <Gallery key={product.sku} product={product}/>
    <div className="detail-summary">
     <span className="condition-badge">{product.condition}</span>
     <DialogTitle className="detail-title">{product.name}</DialogTitle>
     <DialogDescription className="detail-description">{storageLabel(product.storage)} <span aria-hidden="true">·</span> {product.color}</DialogDescription>
     <p className="detail-price">{formatMoney(product.price)}<span>à vista</span></p>
     <p className="installments">ou até {product.installments||12}x de {formatMoney(product.installmentValue||product.price/(product.installments||12))}</p>
     <Button asChild className="catalog-gold detail-whatsapp"><a href={generateWhatsAppLink(product,settings.whatsapp)} target="_blank" rel="noopener noreferrer"><WhatsAppIcon/>Contatar loja pelo WhatsApp</a></Button>
     <p className="detail-example">{product.demo?"Aparelho de demonstração. ":""}Confirme valor, parcelamento e disponibilidade com a loja.</p>
     {product.description&&<p className="detail-example">{product.description}</p>}
     <div className="detail-included"><h3><Package size={19}/>Itens inclusos</h3><ul>
      {["Aparelho","Cabo de carregamento",...(product.box?["Caixa"]:[]),"Garantia da loja"].map(item=><li key={item}><Check size={15}/>{item}</li>)}
     </ul>{!product.box&&<p>Caixa não inclusa.</p>}<p>{product.warranty||"Prazo e cobertura da garantia confirmados no atendimento."}</p></div>
    </div>
   </div>
   <div className="detail-information">
    <section aria-label="Informações técnicas"><h3><Smartphone size={21}/>Informações técnicas</h3><dl className="specification-list">
     {[["Capacidade",storageLabel(product.storage)],["Cor",product.color],["Tela",product.display],["Câmeras",product.cameras],["Processador",product.chip],["Conectividade",product.connectivity],["Face ID",product.faceId],["eSIM",product.esim]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl><p className="region-note">A compatibilidade com SIM físico pode variar conforme a região do aparelho. Confirme a versão com a loja.</p></section>
    <section aria-label="Condição do aparelho"><h3><ScanFace size={21}/>Condição do aparelho</h3>
     {product.condition!=="Novo"&&<div className="battery-health"><span>Saúde da bateria</span><strong>{product.battery}%</strong><div aria-hidden="true"><span style={{width:product.battery+"%"}}/></div></div>}
     <dl className="condition-list"><div><dt>Condição estética</dt><dd>{product.cosmetic}</dd></div><div><dt>Marcas de uso</dt><dd>{product.marks}</dd></div><div><dt>Peças e revisão</dt><dd>{product.condition==="Novo"?"Aparelho novo, com componentes de fábrica.":product.parts}</dd></div></dl>
     <p className="region-note">{product.demo?"Informações demonstrativas. ":""}A avaliação da unidade é confirmada antes da compra.</p>
    </section>
   </div>
   <section className="why-ag"><h3>Por que comprar na AG CELL?</h3><ul>
    {[{Icon:ShieldCheck,title:"Procedência garantida"},{Icon:Check,title:"Aparelhos revisados"},{Icon:BadgeCheck,title:"Garantia"},{Icon:Sparkles,title:"Atendimento especializado"}].map(({Icon,title})=><li key={title}><Icon aria-hidden="true"/><span>{title}</span></li>)}
   </ul></section>
   <section className="related-products"><h3>Você também pode gostar.</h3><div className="related-grid">{related.map(item=><button type="button" className="related-product" key={item.sku} onClick={()=>selectRelated(item)}><img src={item.gallery[0].src} alt={item.name+" "+item.color} width="150" height="150" loading="lazy"/><span><strong>{item.name}</strong><small>{storageLabel(item.storage)} · {item.condition}</small><b>{formatMoney(item.price)}</b><span className="related-link">Ver detalhes <ArrowRight size={14}/></span></span></button>)}</div></section>
  </DialogContent>}
 </Dialog>;
}



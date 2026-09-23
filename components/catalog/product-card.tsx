"use client";
import {useStoreSettings} from '@/hooks/use-store-settings';
import { BatteryFull } from "lucide-react";
import { Button } from "@/components/ui/button";
import { generateWhatsAppLink } from "@/src/config/company";
import { formatMoney, storageLabel } from "@/src/lib/format";
import type { Product } from "@/src/data/types";

export function WhatsAppIcon() { return <span aria-hidden="true" className="whatsapp-icon" />; }
export function ProductCard({product,onDetails,index=0}: {product:Product;onDetails:(product:Product)=>void;index?:number}) {
 const settings=useStoreSettings();
 return (
  <article className="product-card" style={{animationDelay:Math.min(index,5)*45+"ms"}} data-sku={product.sku}>
   <div className="card-image-area">
    <span className="condition-badge">{product.condition}</span>
    <button type="button" className="card-photo-button" aria-label={"Ver fotos do " + product.name + " " + storageLabel(product.storage)} onClick={()=>onDetails(product)}>
      <img src={product.gallery[0].src} alt={product.name + " na cor " + product.color} width="500" height="500" loading="lazy" className={product.gallery[0].className || ""}/>
    </button>
   </div>
   <div className="card-copy">
    <div className="card-model-line"><h3>{product.name}</h3><span className="storage-tag">{storageLabel(product.storage)}</span></div>
    <p className="card-color"><span className="color-swatch" style={{backgroundColor:product.colorHex}} aria-hidden="true"/>{product.color}</p>
    <p className="battery-line"><BatteryFull size={16} aria-hidden="true"/>{product.condition==="Novo" ? "Novo e lacrado" : "Bateria " + product.battery + "%"}</p>
    <p className="card-price">{formatMoney(product.price)} <span>à vista</span></p>
    <p className="installments">ou até {product.installments||12}x de {formatMoney(product.installmentValue||product.price/(product.installments||12))}</p>
    <div className="card-actions">
     <Button type="button" className="catalog-outline" onClick={()=>onDetails(product)} aria-label={"Detalhes do " + product.name + " " + storageLabel(product.storage)}>Detalhes</Button>
     <Button asChild className="catalog-gold"><a href={generateWhatsAppLink(product,settings.whatsapp)} target="_blank" rel="noopener noreferrer" aria-label={"Contatar loja sobre " + product.name + " " + storageLabel(product.storage)}><WhatsAppIcon />Contatar loja</a></Button>
    </div>
   </div>
  </article>
 );
}



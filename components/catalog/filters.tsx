"use client";
import { useId } from "react";
import { RotateCcw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { storageLabel } from "@/src/lib/format";
import type { Filters } from "@/src/lib/catalog";


export function FilterSelect({label,value,onChange,options,all="Todos"}:{label:string;value:string;onChange:(value:string)=>void;options:{value:string;label:string}[];all?:string}) {
 const id=useId();
 return <label className="filter-field" htmlFor={id}><span>{label}</span><NativeSelect id={id} value={value} onChange={event=>onChange(event.target.value)} className="filter-control"><option value="">{all}</option>{options.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</NativeSelect></label>;
}
export function FilterControls({filters,onChange,onClear}:{filters:Filters;onChange:(patch:Partial<Filters>)=>void;onClear:()=>void}) {
 const id=useId();
 const invalidRange=filters.minPrice!==""&&filters.maxPrice!==""&&Number(filters.minPrice)>Number(filters.maxPrice);
 return (
  <div className="filter-fields">
   <FilterSelect label="Linha" value={filters.line} onChange={line=>onChange({line})} options={[11,12,13,14,15,16,17,18].map(line=>({value:String(line),label:"iPhone "+line}))} all="Todas as linhas"/>
   <FilterSelect label="Armazenamento" value={filters.storage} onChange={storage=>onChange({storage})} options={[64,128,256,512,1024].map(n=>({value:String(n),label:storageLabel(n)}))} all="Todas as capacidades"/>
   <FilterSelect label="Estado" value={filters.condition} onChange={condition=>onChange({condition})} options={["Novo","Seminovo","Usado"].map(v=>({value:v,label:v}))} all="Todos os estados"/>
   <fieldset className="price-filter"><legend>Faixa de preço</legend><div className="price-inputs">
    <label htmlFor={id+"-min"}><span className="sr-only">Preço mínimo</span><Input id={id+"-min"} type="number" min="0" step="1" inputMode="numeric" placeholder="Mín. R$" className="filter-control" value={filters.minPrice} onChange={event=>onChange({minPrice:event.target.value})} aria-invalid={invalidRange} aria-describedby={invalidRange?id+"-error":undefined}/></label>
    <span aria-hidden="true">—</span>
    <label htmlFor={id+"-max"}><span className="sr-only">Preço máximo</span><Input id={id+"-max"} type="number" min="0" step="1" inputMode="numeric" placeholder="Máx. R$" className="filter-control" value={filters.maxPrice} onChange={event=>onChange({maxPrice:event.target.value})} aria-invalid={invalidRange} aria-describedby={invalidRange?id+"-error":undefined}/></label>
   </div>{invalidRange&&<p id={id+"-error"} className="range-error" role="alert">O mínimo deve ser menor ou igual ao máximo.</p>}</fieldset>
   <div className="clear-filter"><Button className="clear-button" type="button" onClick={onClear}><RotateCcw size={15}/>Limpar filtros</Button></div>
  </div>
 );
}



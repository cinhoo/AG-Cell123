import type { Product } from "../data/types";
export type Filters = { line:string; storage:string; condition:string; minPrice:string; maxPrice:string; sort:"recent"|"price-asc"|"price-desc" };
export const emptyFilters: Filters = { line:"",storage:"",condition:"",minPrice:"",maxPrice:"",sort:"recent" };
export const normalize = (value:string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
export function filterProducts(items:Product[], filters:Filters):Product[] {
  return items.filter(p => (!filters.line || p.line === Number(filters.line))
    && (!filters.storage || p.storage === Number(filters.storage))
    && (!filters.condition || p.condition === filters.condition)
    && (filters.minPrice === "" || p.price >= Number(filters.minPrice))
    && (filters.maxPrice === "" || p.price <= Number(filters.maxPrice))
  ).sort((a,b)=>filters.sort==="price-asc" ? a.price-b.price || b.addedAt.localeCompare(a.addedAt) : filters.sort==="price-desc" ? b.price-a.price || b.addedAt.localeCompare(a.addedAt) : b.addedAt.localeCompare(a.addedAt));
}
export function activeFilterCount(filters:Filters) { return Object.entries(filters).filter(([key,value])=>key!=="sort" && value!=="").length; }


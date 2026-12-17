import { Storefront } from "@/components/storefront";
import { listProducts } from "@/lib/server/products";
export const dynamic = "force-dynamic";
export default function Home() {
  return <Storefront products={listProducts()} />;
}

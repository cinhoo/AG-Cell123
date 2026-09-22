import type {Metadata} from 'next';
import {AdminApp} from '@/components/admin/admin-app';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Área da loja | AG CELL',robots:{index:false,follow:false}};
export default function Admin(){return <AdminApp/>;}

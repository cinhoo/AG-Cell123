"use client";
import {useState} from 'react';
export function mask(value:string){return value?value.slice(0,2)+'••••'+value.slice(-2):'Não informado';}
export function PrivacyValue({value}:{value:string}){const [shown,setShown]=useState(false);if(!value||value==='Não informado')return <span>Não informado</span>;return <span className="privacy-value"><span>{shown?value:mask(value)}</span><button type="button" className="small-action" onClick={()=>setShown(!shown)} aria-label={(shown?'Ocultar':'Exibir')+' dado pessoal'}>{shown?'Ocultar':'Exibir'}</button></span>;}

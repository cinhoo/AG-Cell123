"use client";
import {useEffect,useState} from 'react';
import {api} from '@/src/lib/api';
import {defaultSettings,type StoreSettings} from '@/src/lib/store-settings';
let pending:Promise<StoreSettings>|null=null;
export function useStoreSettings(){const [settings,setSettings]=useState(defaultSettings);useEffect(()=>{pending??=api<StoreSettings>('/settings').catch(()=>defaultSettings);let active=true;pending.then(s=>{if(active)setSettings(s);});return()=>{active=false;};},[]);return settings;}

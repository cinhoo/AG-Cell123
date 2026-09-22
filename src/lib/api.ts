export async function api<T=any>(path:string,options:RequestInit={}):Promise<T>{
 const response=await fetch("/api/store"+path,{...options,credentials:"same-origin",headers:{...(options.body instanceof FormData?{}:{"Content-Type":"application/json"}),...options.headers}});
 const data:any=await response.json().catch(()=>({error:"O servidor não respondeu. Tente novamente."}));
 if(!response.ok)throw new Error(data.error||"Não foi possível concluir esta ação.");
 return data as T;
}



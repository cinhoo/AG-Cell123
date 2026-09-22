export function validImei(value:string){
 if(!/^\d{15}$/.test(value)||/^(\d)\1{14}$/.test(value))return false;
 let sum=0;for(let i=0;i<15;i++){let n=Number(value[i]);if(i%2===1){n*=2;if(n>9)n-=9;}sum+=n;}return sum%10===0;
}
export function appleModel(value:string){return value.toLowerCase().replace(/iphone\s*/g,'iphone ').match(/iphone (?:\d{2}(?:\s*(?:pro max|pro|plus|mini|e))?|air)\b/)?.[0].replace(/\s+/g,' ').trim()||null;}
export type ImeiResult={id?:string;status:'compatible'|'mismatch'|'unavailable';message:string;manufacturer?:string;model?:string;region?:string;situation?:string;checkedAt?:string};

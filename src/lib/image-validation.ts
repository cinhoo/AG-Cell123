import {imageSize} from 'image-size';
import {HttpError} from './auth';
export async function validateImage(file:File){
 if(!file.size||file.size>5*1024*1024)throw new HttpError(400,'Cada foto deve ter até 5 MB.');
 const bytes=new Uint8Array(await file.arrayBuffer());let size;try{size=imageSize(bytes);}catch{throw new HttpError(400,'O arquivo não contém uma imagem válida.');}
 const mime=({png:'image/png',jpg:'image/jpeg',webp:'image/webp'} as Record<string,string>)[size.type||''];
 if(!mime||file.type!==mime||!size.width||!size.height||size.width>12000||size.height>12000||size.width*size.height>40000000)throw new HttpError(400,'Use fotos JPG, PNG ou WebP válidas, de até 40 megapixels.');
 const view=new DataView(bytes.buffer);let valid=true;
 if(size.type==='png'){let at=8,ended=false;while(at+12<=bytes.length){const len=view.getUint32(at);if(len>bytes.length-at-12){valid=false;break;}const type=new TextDecoder().decode(bytes.slice(at+4,at+8));at+=len+12;if(type==='IEND'){ended=len===0&&at===bytes.length;break;}}valid&&=ended;}
 if(size.type==='jpg')valid=bytes.length>4&&bytes[bytes.length-2]===255&&bytes[bytes.length-1]===217;
 if(size.type==='webp'){valid=bytes.length>20&&view.getUint32(4,true)+8===bytes.length;let at=12;while(at+8<=bytes.length){const n=view.getUint32(at+4,true);at+=8+n+(n%2);if(at>bytes.length){valid=false;break;}}valid&&=at===bytes.length;}
 if(!valid)throw new HttpError(400,'Imagem incompleta ou com conteúdo adicional inválido.');return {bytes,mime};
}

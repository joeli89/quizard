import {getStore} from '@netlify/blobs';

export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;if(!/^[a-f0-9-]{36}$/.test(id))return new Response('Not found',{status:404});
 const image=await getStore('quiz-images').getWithMetadata(id,{type:'blob'});if(!image)return new Response('Not found',{status:404});
 return new Response(image.data,{headers:{'Content-Type':String(image.metadata.type||'application/octet-stream'),'Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'}});
}

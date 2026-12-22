import {getStore} from '@netlify/blobs';

export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;if(!/^[a-f0-9-]{36}$/.test(id))return new Response('Not found',{status:404});
 const store=getStore('quiz-images');
 let image=await store.getWithMetadata(id,{type:'blob'});
 if(!image){
  const source=await fetch(`https://quiz-club-family-play.joeli89.chatgpt.site/api/images/${id}`);
  const type=source.headers.get('content-type')||'';
  if(!source.ok||!['image/png','image/jpeg','image/webp'].includes(type))return new Response('Not found',{status:404});
  const bytes=await source.arrayBuffer();
  if(bytes.byteLength>2*1024*1024)return new Response('Not found',{status:404});
  await store.set(id,bytes,{metadata:{type}});
  image=await store.getWithMetadata(id,{type:'blob'});
  if(!image)return new Response('Not found',{status:404});
 }
 return new Response(image.data,{headers:{'Content-Type':String(image.metadata.type||'application/octet-stream'),'Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'}});
}

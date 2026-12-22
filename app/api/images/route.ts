import {getStore} from '@netlify/blobs';
import {editorExpiry,sameOrigin} from '../../../lib/editor-access';

export async function POST(request:Request){
 if(!sameOrigin(request)||!await editorExpiry(request,process.env.QUIZ_EDITOR_PASSWORD))return Response.json({error:'Unlock editing to upload images.'},{status:401});
 const limit=2*1024*1024;
 if(Number(request.headers.get('content-length'))>limit)return Response.json({error:'Choose an image under 2 MB.'},{status:413});
 const reader=request.body?.getReader();if(!reader)return Response.json({error:'Image missing.'},{status:400});
 let size=0;const chunks:Uint8Array[]=[];
 while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();return Response.json({error:'Choose an image under 2 MB.'},{status:413})}chunks.push(value)}
 const bytes=new Uint8Array(size);let at=0;for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.byteLength}
 const png=bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71;
 const jpeg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 const webp=new TextDecoder().decode(bytes.slice(0,4))==='RIFF'&&new TextDecoder().decode(bytes.slice(8,12))==='WEBP';
 if(!png&&!jpeg&&!webp)return Response.json({error:'Use a PNG, JPEG or WebP image.'},{status:400});
 const type=png?'image/png':jpeg?'image/jpeg':'image/webp';
 const id=crypto.randomUUID();await getStore('quiz-images').set(id,bytes.buffer,{metadata:{type}});
 return Response.json({url:`/api/images/${id}`},{status:201});
}

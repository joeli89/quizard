const encoder=new TextEncoder();
export const EDITOR_COOKIE='quiz_editor_access';
export const EDITOR_DURATION=30*60*1000;
async function key(secret:string){return crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])}
const hex=(bytes:ArrayBuffer)=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
export async function passwordMatches(candidate:string,secret:string){
 const k=await key(secret);const expected=await crypto.subtle.sign('HMAC',k,encoder.encode('quiz-editor-password:'+secret));
 return crypto.subtle.verify('HMAC',k,expected,encoder.encode('quiz-editor-password:'+candidate));
}
export async function issueEditorAccess(secret:string){
 const expiresAt=Date.now()+EDITOR_DURATION;const value=`${expiresAt}.${crypto.randomUUID()}`;
 const signature=hex(await crypto.subtle.sign('HMAC',await key(secret),encoder.encode(value)));
 return {token:`${value}.${signature}`,expiresAt};
}
export async function editorExpiry(request:Request,secret?:string):Promise<number|null>{
 if(!secret)return null;
 const token=request.headers.get('cookie')?.split(';').map(v=>v.trim()).find(v=>v.startsWith(EDITOR_COOKIE+'='))?.slice(EDITOR_COOKIE.length+1);
 if(!token)return null;const parts=token.split('.');if(parts.length!==3||!/^\d{13}$/.test(parts[0])||!/^[-a-f0-9]{36}$/.test(parts[1])||! /^[a-f0-9]{64}$/.test(parts[2]))return null;
 const expiry=Number(parts[0]);if(expiry<=Date.now()||expiry>Date.now()+EDITOR_DURATION)return null;
 const signature=Uint8Array.from(parts[2].match(/../g)!,v=>parseInt(v,16));
 return await crypto.subtle.verify('HMAC',await key(secret),signature,encoder.encode(`${parts[0]}.${parts[1]}`))?expiry:null;
}
export function editorCookie(request:Request,token:string,maxAge=1800){return `${EDITOR_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${new URL(request.url).protocol==='https:'?'; Secure':''}`}
export function sameOrigin(request:Request){const origin=request.headers.get('origin');return !origin||origin===new URL(request.url).origin;}

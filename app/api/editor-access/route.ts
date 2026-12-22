import {editorCookie,editorExpiry,issueEditorAccess,passwordMatches,sameOrigin} from '../../../lib/editor-access';

export const dynamic = 'force-dynamic';
const secret=()=>process.env.QUIZ_EDITOR_PASSWORD;
const json=(body:unknown,status=200,cookie?:string)=>Response.json(body,{status,headers:{'Cache-Control':'no-store',...(cookie?{'Set-Cookie':cookie}:{})}});
export async function GET(request:Request){const expiresAt=await editorExpiry(request,secret());return json({unlocked:!!expiresAt,expiresAt})}
export async function POST(request:Request){
 if(!sameOrigin(request))return json({error:'Please unlock editing from this site.'},403);
 const configured=secret();if(!configured)return json({error:'Editor password is not configured.'},503);
 if(Number(request.headers.get('content-length'))>2048)return json({error:'Password is too long.'},400);
 let body:any;try{body=await request.json()}catch{return json({error:'Enter the editor password.'},400)}
 if(typeof body.password!=='string'||body.password.length>200||!await passwordMatches(body.password,configured))return json({error:'Incorrect password.'},401);
 const session=await issueEditorAccess(configured);return json({unlocked:true,expiresAt:session.expiresAt},200,editorCookie(request,session.token));
}
export async function DELETE(request:Request){if(!sameOrigin(request))return json({error:'Not allowed.'},403);return json({unlocked:false},200,editorCookie(request,'',0))}

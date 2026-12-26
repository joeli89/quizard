import {editorExpiry,sameOrigin} from '../../../lib/editor-access';
import {changeSharedLibrary,getSharedLibrary,mergeBrowserLibrary,removeSharedQuiz,summarizeQuiz} from '../../../lib/shared-quiz-library';
import {upgradeSecondChristmasRound} from '../../../lib/quiz-library';
import secondChristmasQuiz from '../../../big-christmas-quiz-second-helping.json';
import type {QuizLibrary,SavedQuiz} from '../../../lib/quiz-library';

export const dynamic='force-dynamic';
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
const unlocked=(request:Request)=>editorExpiry(request,process.env.QUIZ_EDITOR_PASSWORD);
const validQuiz=(quiz:any):quiz is SavedQuiz=>quiz&&typeof quiz.id==='string'&&quiz.id.length>0&&quiz.id.length<100&&quiz.deck&&typeof quiz.deck.title==='string'&&quiz.deck.title.length<=100&&Array.isArray(quiz.deck.questions)&&quiz.deck.questions.length<=200&&quiz.deck.questions.every((q:any)=>q&&typeof q.genre==='string'&&typeof q.text==='string'&&Array.isArray(q.options));

export async function GET(request:Request){
 try{
  const url=new URL(request.url),library=await getSharedLibrary(),id=url.searchParams.get('id');
  if(id||url.searchParams.has('all')){
   if(!await unlocked(request))return json({error:'Unlock editing to view quiz questions.'},401);
   if(id){const quiz=library.quizzes.find(q=>q.id===id);return quiz?json({quiz}):json({error:'Quiz not found.'},404)}
   return json({library});
  }
  return json({quizzes:library.quizzes.map(summarizeQuiz)});
 }catch(error){console.error('Shared quiz read failed',error);return json({error:'Could not load quizzes. Please try again.'},500)}
}

export async function POST(request:Request){
 if(!sameOrigin(request)||!await unlocked(request))return json({error:'Unlock editing to manage quizzes.'},401);
 if(Number(request.headers.get('content-length'))>5*1024*1024)return json({error:'Quiz data is too large.'},413);
 try{
  const body=await request.json();
  if(body.action==='import'){
   const source=body.library as QuizLibrary;
   if(!source||source.version!==1||!Array.isArray(source.quizzes)||source.quizzes.length>100||!source.quizzes.every(validQuiz))return json({error:'This browser’s quizzes could not be imported.'},400);
   const library=await changeSharedLibrary(current=>mergeBrowserLibrary(current,source));
   return json({library,quizzes:library.quizzes.map(summarizeQuiz)});
  }
  if(body.action==='create'){
   const now=new Date().toISOString();
   const quiz={id:crypto.randomUUID(),deck:body.deck,createdAt:now,addedAt:now} as SavedQuiz;
   if(!validQuiz(quiz))return json({error:'Quiz is incomplete or too large.'},400);
   const library=await changeSharedLibrary(current=>({...current,quizzes:[...current.quizzes,quiz]}));
   return json({quiz,quizzes:library.quizzes.map(summarizeQuiz)},201);
  }
  if(body.action==='save'){
   const quiz=body.quiz as SavedQuiz;
   if(!validQuiz(quiz))return json({error:'Quiz is incomplete or too large.'},400);
   const updatedQuiz=upgradeSecondChristmasRound(quiz,secondChristmasQuiz.quizzes[0] as SavedQuiz);
   const library=await changeSharedLibrary(current=>{
    if(!current.quizzes.some(q=>q.id===quiz.id))throw Error('Quiz not found. Refresh the list.');
    return {...current,quizzes:current.quizzes.map(q=>q.id===quiz.id?{...q,deck:updatedQuiz.deck,templateRevision:updatedQuiz.templateRevision??q.templateRevision}:q)};
   });
   return json({quizzes:library.quizzes.map(summarizeQuiz)});
  }
  return json({error:'Unknown quiz action.'},400);
 }catch(error){console.error('Shared quiz update failed',error);return json({error:error instanceof Error?error.message:'Could not save quiz.'},500)}
}

export async function DELETE(request:Request){
 if(!sameOrigin(request)||!await unlocked(request))return json({error:'Unlock editing to delete quizzes.'},401);
 const id=new URL(request.url).searchParams.get('id');
 if(!id)return json({error:'Choose a quiz.'},400);
 try{const library=await changeSharedLibrary(current=>removeSharedQuiz(current,id));return json({quizzes:library.quizzes.map(summarizeQuiz)})}
 catch(error){console.error('Shared quiz delete failed',error);return json({error:'Could not delete quiz. Try again.'},500)}
}

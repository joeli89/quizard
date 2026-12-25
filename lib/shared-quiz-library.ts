import {getStore} from '@netlify/blobs';
import {initial} from './default-deck';
import {readQuizLibrary,deleteQuiz,upgradeSecondChristmasRound,type QuizLibrary,type SavedQuiz} from './quiz-library';
import {validateDeck} from './quiz';
import secondChristmasQuiz from '../big-christmas-quiz-second-helping.json';

const key='library';
const store=()=>getStore({name:'quiz-library',consistency:'strong'});

export type QuizSummary={id:string;title:string;createdAt?:string;addedAt:string;questionCount:number;genres:string[];draftIssue:string|null};
export function summarizeQuiz(quiz:SavedQuiz):QuizSummary{return {id:quiz.id,title:quiz.deck.title,createdAt:quiz.createdAt,addedAt:quiz.addedAt,questionCount:quiz.deck.questions.length,genres:[...new Set(quiz.deck.questions.map(q=>q.genre.trim()).filter(Boolean))],draftIssue:validateDeck(quiz.deck)};}

async function savedLibrary(){
 const blobs=store();
 let saved=await blobs.getWithMetadata(key,{type:'json'});
 if(!saved){
  await blobs.setJSON(key,readQuizLibrary(null,null,initial),{onlyIfNew:true});
  saved=await blobs.getWithMetadata(key,{type:'json'});
 }
 if(!saved)throw Error('Could not load shared quizzes.');
 const newQuiz=secondChristmasQuiz.quizzes[0] as SavedQuiz;
 const library=saved.data as QuizLibrary;
 const existing=library.quizzes.find(quiz=>quiz.id===newQuiz.id);
 const upgraded=existing&&upgradeSecondChristmasRound(existing,newQuiz);
 if(!(library.deletedIds||[]).includes(newQuiz.id)&&(!existing||upgraded!==existing)){
  const quizzes=existing?library.quizzes.map(quiz=>quiz.id===newQuiz.id?upgraded!:quiz):[...library.quizzes,newQuiz];
  await blobs.setJSON(key,{...library,quizzes},{onlyIfMatch:saved.etag});
  saved=await blobs.getWithMetadata(key,{type:'json'});
  if(!saved)throw Error('Could not load shared quizzes.');
 }
 return saved;
}

export async function getSharedLibrary():Promise<QuizLibrary>{return (await savedLibrary()).data as QuizLibrary;}
export async function changeSharedLibrary(change:(library:QuizLibrary)=>QuizLibrary):Promise<QuizLibrary>{
 for(let attempt=0;attempt<5;attempt++){
  const saved=await savedLibrary();
  const updated=change(saved.data as QuizLibrary);
  const result=await store().setJSON(key,updated,{onlyIfMatch:saved.etag});
  if(result.modified)return updated;
 }
 throw Error('The quiz list changed. Try again.');
}

export function mergeBrowserLibrary(shared:QuizLibrary,browser:QuizLibrary):QuizLibrary{
 const quizzes=[...shared.quizzes];
 const removed=new Set(shared.deletedIds||[]);
 for(const quiz of browser.quizzes){
  if(!quiz||typeof quiz.id!=='string'||!quiz.deck||removed.has(quiz.id))continue;
  const content=JSON.stringify(quiz.deck);
  if(quizzes.some(existing=>JSON.stringify(existing.deck)===content))continue;
  if(quizzes.some(existing=>existing.id===quiz.id)){
   quizzes.push({...quiz,id:crypto.randomUUID(),deck:{...quiz.deck,title:`${quiz.deck.title} (imported copy)`},createdAt:new Date().toISOString()});
  }else quizzes.push(quiz);
 }
 return {...shared,quizzes};
}

export function removeSharedQuiz(shared:QuizLibrary,id:string):QuizLibrary{return deleteQuiz(shared,id);}

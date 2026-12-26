import type {Deck} from './quiz';
import familyChallenge from '../family-challenge.json';
import quizThree from '../quiz-three.json';
import quizFour from '../quiz-4.json';
import quizFive from '../quiz-5.json';
import bigChristmasQuiz from '../big-christmas-quiz.json';
import secondChristmasQuiz from '../big-christmas-quiz-second-helping.json';
export type SavedQuiz={id:string;deck:Deck;createdAt?:string;addedAt:string;templateQuestionCount?:number;templateRevision?:number};
export type QuizLibrary={version:1;quizzes:SavedQuiz[];activeId:string;deletedIds?:string[]};
export const LIBRARY_KEY='quiz-library-v1';
export const DELETED_KEY='quiz-library-deleted-v1';
export function parseDeletedIds(raw:string|null):string[]{try{const ids=raw?JSON.parse(raw):[];return Array.isArray(ids)?ids.filter((id:unknown):id is string=>typeof id==='string'):[]}catch{return []}}
export function applyDeletedIds(library:QuizLibrary,deletedIds:string[]):QuizLibrary{
 const ids=[...new Set([...(library.deletedIds||[]),...deletedIds])];
 const quizzes=library.quizzes.filter(q=>!ids.includes(q.id));
 return {...library,quizzes,activeId:quizzes.some(q=>q.id===library.activeId)?library.activeId:quizzes[0]?.id||'',deletedIds:ids};
}
const starterQuizzes:SavedQuiz[]=[familyChallenge.quizzes[0],quizThree.quizzes[0],quizFour.quizzes[0],quizFive.quizzes[0],bigChristmasQuiz.quizzes[0],secondChristmasQuiz.quizzes[0]] as SavedQuiz[];
export function upgradeSecondChristmasRound(existing:SavedQuiz,starter:SavedQuiz):SavedQuiz{
 if(existing.id!==secondChristmasQuiz.quizzes[0].id)return existing;
 const replacement=starter.deck.questions.filter(q=>q.genre==='Food & Drink');
 if(replacement.length!==5)return existing;
 const oldRounds=[
  {genre:'Music',texts:['Which orchestral instrument traditionally sounds the tuning note before a concert?','Which singer was born Stefani Germanotta?','Which band released the album Rumours?','Who composed The Four Seasons?','What musical term means gradually getting louder?']},
  {genre:'Connections',texts:['What word can go before BOARD, LIGHT and FISH to make three familiar words?','What word can go after CHRISTMAS, FAMILY and DECISION to make three familiar terms?','Which word names something used by a violin, a tennis racket and a kite?','Complete both words with the same three letters: RAIN___ and ___TIE.','Which word can mean part of a bank, a river and a tree?']},
 ];
 const source=oldRounds.find(round=>{
  const questions=existing.deck.questions.filter(q=>q.genre===round.genre);
  return questions.length===5&&round.texts.every(text=>questions.some(q=>q.text===text));
 });
 if(!source)return existing;
 return {...existing,templateRevision:starter.templateRevision,deck:{...existing.deck,questions:existing.deck.questions.map(q=>q.genre===source.genre?replacement[source.texts.indexOf(q.text)]:q)}};
}
const includeStarter=(quizzes:SavedQuiz[],deletedIds:string[]=[])=>starterQuizzes.reduce((current,starter)=>{
 if(deletedIds.includes(starter.id))return current;
 const found=current.find(q=>q.id===starter.id);
 const existing=found&&upgradeSecondChristmasRound(found,starter);
 if(!existing)return [...current,starter];
 const oldCount=existing.templateQuestionCount??starter.templateQuestionCount??0;
 const newCount=starter.templateQuestionCount??oldCount;
 const oldRevision=existing.templateRevision??1;
 const newRevision=starter.templateRevision??1;
 const questions=existing.deck.questions.map(q=>starter.id===bigChristmasQuiz.quizzes[0].id&&oldRevision<2&&q.type==='map'&&q.country==='246'&&q.text==='Find Finland on the map.'?{...q,text:'Find the country known for saunas, Moomins and thousands of lakes.'}:q);
 const additions=newCount>oldCount?starter.deck.questions.slice(oldCount,newCount):[];
 if(!additions.length&&newRevision<=oldRevision&&existing===found)return current;
 return current.map(q=>q.id===starter.id?{...q,templateQuestionCount:newCount,templateRevision:newRevision,deck:{...q.deck,questions:[...questions,...additions]}}:q);
},quizzes);
function isDraft(d:any):d is Deck{return !!d&&typeof d.title==='string'&&Array.isArray(d.questions)&&d.questions.every((q:any)=>q&&typeof q.text==='string'&&typeof q.genre==='string'&&Array.isArray(q.options));}
const validDate=(value:unknown):value is string=>typeof value==='string'&&!Number.isNaN(Date.parse(value));
export function readQuizLibrary(saved:string|null,legacy:string|null,fallback:Deck,deletedRaw:string|null=null):QuizLibrary{
 const removed=parseDeletedIds(deletedRaw);
 if(saved){const parsed=JSON.parse(saved);if(parsed.version!==1||!Array.isArray(parsed.quizzes)||parsed.quizzes.some((q:any)=>typeof q.id!=='string'||!isDraft(q.deck))||new Set(parsed.quizzes.map((q:SavedQuiz)=>q.id)).size!==parsed.quizzes.length)throw Error('Your saved quiz library could not be read. It has not been overwritten.');const addedAt=new Date().toISOString();const deletedIds=[...new Set([...(Array.isArray(parsed.deletedIds)?parsed.deletedIds.filter((id:unknown):id is string=>typeof id==='string'):[]),...removed])];const quizzes:SavedQuiz[]=includeStarter(parsed.quizzes.filter((q:SavedQuiz)=>!deletedIds.includes(q.id)).map((q:any)=>({id:q.id,deck:q.deck,...(validDate(q.createdAt)?{createdAt:q.createdAt}:{}),addedAt:validDate(q.addedAt)?q.addedAt:validDate(q.createdAt)?q.createdAt:addedAt,...(Number.isInteger(q.templateQuestionCount)&&q.templateQuestionCount>=0?{templateQuestionCount:q.templateQuestionCount}:{}),...(Number.isInteger(q.templateRevision)&&q.templateRevision>=1?{templateRevision:q.templateRevision}:{})})),deletedIds);return {version:1,quizzes,activeId:quizzes.some(q=>q.id===parsed.activeId)?parsed.activeId:quizzes[0]?.id||'',deletedIds};}
 const deck=legacy?JSON.parse(legacy):structuredClone(fallback);if(!isDraft(deck))throw Error('Your saved quiz could not be read. It has not been overwritten.');
 const quizzes=includeStarter(removed.includes('original')?[]:[{id:'original',deck,addedAt:new Date().toISOString()}],removed);
 return {version:1,quizzes,activeId:quizzes[0]?.id||'',deletedIds:removed};
}
export function updateQuiz(library:QuizLibrary,id:string,deck:Deck):QuizLibrary{return {...library,quizzes:library.quizzes.map(q=>q.id===id?{...q,deck}:q)};}
export function deleteQuiz(library:QuizLibrary,id:string):QuizLibrary{
 if(!library.quizzes.some(q=>q.id===id))return library;
 const quizzes=library.quizzes.filter(q=>q.id!==id);
 return {...library,quizzes,activeId:library.activeId===id?quizzes[0]?.id||'':library.activeId,deletedIds:[...new Set([...(library.deletedIds||[]),id])]};
}

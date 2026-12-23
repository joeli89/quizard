import type {Deck} from './quiz';
import familyChallenge from '../family-challenge.json';
import quizThree from '../quiz-three.json';
import quizFour from '../quiz-4.json';
import quizFive from '../quiz-5.json';
import bigChristmasQuiz from '../big-christmas-quiz.json';
export type SavedQuiz={id:string;deck:Deck;createdAt?:string;addedAt:string;templateQuestionCount?:number};
export type QuizLibrary={version:1;quizzes:SavedQuiz[];activeId:string};
export const LIBRARY_KEY='quiz-library-v1';
const starterQuizzes:SavedQuiz[]=[familyChallenge.quizzes[0],quizThree.quizzes[0],quizFour.quizzes[0],quizFive.quizzes[0],bigChristmasQuiz.quizzes[0]] as SavedQuiz[];
const includeStarter=(quizzes:SavedQuiz[])=>starterQuizzes.reduce((current,starter)=>{
 const existing=current.find(q=>q.id===starter.id);
 if(!existing)return [...current,starter];
 if(!starter.templateQuestionCount||!existing.templateQuestionCount||existing.templateQuestionCount>=starter.templateQuestionCount)return current;
 const additions=starter.deck.questions.slice(existing.templateQuestionCount);
 return current.map(q=>q.id===starter.id?{...q,templateQuestionCount:starter.templateQuestionCount,deck:{...q.deck,questions:[...q.deck.questions,...additions]}}:q);
},quizzes);
function isDraft(d:any):d is Deck{return !!d&&typeof d.title==='string'&&Array.isArray(d.questions)&&d.questions.every((q:any)=>q&&typeof q.text==='string'&&typeof q.genre==='string'&&Array.isArray(q.options));}
const validDate=(value:unknown):value is string=>typeof value==='string'&&!Number.isNaN(Date.parse(value));
export function readQuizLibrary(saved:string|null,legacy:string|null,fallback:Deck):QuizLibrary{
 if(saved){const parsed=JSON.parse(saved);if(parsed.version!==1||!Array.isArray(parsed.quizzes)||!parsed.quizzes.length||parsed.quizzes.some((q:any)=>typeof q.id!=='string'||!isDraft(q.deck))||new Set(parsed.quizzes.map((q:SavedQuiz)=>q.id)).size!==parsed.quizzes.length)throw Error('Your saved quiz library could not be read. It has not been overwritten.');const addedAt=new Date().toISOString();const quizzes:SavedQuiz[]=includeStarter(parsed.quizzes.map((q:any)=>({id:q.id,deck:q.deck,...(validDate(q.createdAt)?{createdAt:q.createdAt}:{}),addedAt:validDate(q.addedAt)?q.addedAt:validDate(q.createdAt)?q.createdAt:addedAt,...(Number.isInteger(q.templateQuestionCount)&&q.templateQuestionCount>=0?{templateQuestionCount:q.templateQuestionCount}:{})})));return {version:1,quizzes,activeId:quizzes.some(q=>q.id===parsed.activeId)?parsed.activeId:quizzes[0].id};}
 const deck=legacy?JSON.parse(legacy):structuredClone(fallback);if(!isDraft(deck))throw Error('Your saved quiz could not be read. It has not been overwritten.');
 return {version:1,quizzes:includeStarter([{id:'original',deck,addedAt:new Date().toISOString()}]),activeId:'original'};
}
export function updateQuiz(library:QuizLibrary,id:string,deck:Deck):QuizLibrary{return {...library,quizzes:library.quizzes.map(q=>q.id===id?{...q,deck}:q)};}

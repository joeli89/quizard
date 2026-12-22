import type {Deck} from './quiz';
export type SavedQuiz={id:string;deck:Deck};
export type QuizLibrary={version:1;quizzes:SavedQuiz[];activeId:string};
export const LIBRARY_KEY='quiz-library-v1';
function isDraft(d:any):d is Deck{return !!d&&typeof d.title==='string'&&Array.isArray(d.questions)&&d.questions.every((q:any)=>q&&typeof q.text==='string'&&typeof q.genre==='string'&&Array.isArray(q.options));}
export function readQuizLibrary(saved:string|null,legacy:string|null,fallback:Deck):QuizLibrary{
 if(saved){const parsed=JSON.parse(saved);if(parsed.version!==1||!Array.isArray(parsed.quizzes)||!parsed.quizzes.length||parsed.quizzes.some((q:any)=>typeof q.id!=='string'||!isDraft(q.deck))||new Set(parsed.quizzes.map((q:SavedQuiz)=>q.id)).size!==parsed.quizzes.length)throw Error('Your saved quiz library could not be read. It has not been overwritten.');return {...parsed,activeId:parsed.quizzes.some((q:SavedQuiz)=>q.id===parsed.activeId)?parsed.activeId:parsed.quizzes[0].id};}
 const deck=legacy?JSON.parse(legacy):structuredClone(fallback);if(!isDraft(deck))throw Error('Your saved quiz could not be read. It has not been overwritten.');
 return {version:1,quizzes:[{id:'original',deck}],activeId:'original'};
}
export function updateQuiz(library:QuizLibrary,id:string,deck:Deck):QuizLibrary{return {...library,quizzes:library.quizzes.map(q=>q.id===id?{...q,deck}:q)};}

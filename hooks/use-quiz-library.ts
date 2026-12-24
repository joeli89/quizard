'use client';
import {useEffect,useRef,useState,type SetStateAction} from 'react';
import {validateDeck,type Deck} from '../lib/quiz';
import {LIBRARY_KEY,DELETED_KEY,readQuizLibrary,updateQuiz,deleteQuiz,type QuizLibrary,type SavedQuiz} from '../lib/quiz-library';
import type {QuizSummary} from '../lib/shared-quiz-library';

const IMPORTED_KEY='shared-quiz-library-imported-v1';
type QuizListItem=QuizSummary&{localOnly:boolean};

export function useQuizLibrary(initial:Deck){
 const [library,setLibrary]=useState<QuizLibrary>({version:1,quizzes:[{id:'original',deck:initial,addedAt:new Date().toISOString()}],activeId:'original'});
 const [remote,setRemote]=useState<QuizSummary[]>([]);
 const [loaded,setLoaded]=useState(false),[ready,setReady]=useState(false),[needsSync,setNeedsSync]=useState(false),[saveError,setSaveError]=useState(''),[saveStatus,setSaveStatus]=useState<'saving'|'saved'|'error'>('saved');
 const saveQueue=useRef<Promise<void>>(Promise.resolve());
 const revision=useRef(0);

 async function refreshRemote(){
  const response=await fetch('/api/quizzes',{cache:'no-store'});
  const result=await response.json();
  if(!response.ok)throw Error(result.error||'Could not load shared quizzes.');
  setRemote(result.quizzes);
 }
 useEffect(()=>{
  try{
   const saved=localStorage.getItem(LIBRARY_KEY);
   setLibrary(readQuizLibrary(saved,localStorage.getItem('quizclub-deck'),initial,localStorage.getItem(DELETED_KEY)));
   setNeedsSync(!!saved&&localStorage.getItem(IMPORTED_KEY)!=='1');
   setLoaded(true);
  }catch(error){setSaveError(error instanceof Error?error.message:'Saved quizzes are unavailable.');}
  refreshRemote().catch(error=>setSaveError(error.message)).finally(()=>setReady(true));
  const interval=setInterval(()=>refreshRemote().catch(()=>{}),10000);
  return()=>clearInterval(interval);
 },[]);
 useEffect(()=>{if(!loaded)return;try{localStorage.setItem(LIBRARY_KEY,JSON.stringify(library));localStorage.setItem(DELETED_KEY,JSON.stringify(library.deletedIds||[]))}catch{setSaveError('This browser could not keep a local copy. Shared quizzes are still available.')}},[library,loaded]);

 const remoteIds=new Set(remote.map(quiz=>quiz.id));
 const localOnly=needsSync?library.quizzes.filter(quiz=>!remoteIds.has(quiz.id)):[];
 const quizzes:QuizListItem[]=[...remote.map(quiz=>({...quiz,localOnly:false})),...localOnly.map(quiz=>({id:quiz.id,title:quiz.deck.title,createdAt:quiz.createdAt,addedAt:quiz.addedAt,questionCount:quiz.deck.questions.length,genres:[...new Set(quiz.deck.questions.map(q=>q.genre.trim()).filter(Boolean))],draftIssue:validateDeck(quiz.deck),localOnly:true}))];
 const active=library.quizzes.find(quiz=>quiz.id===library.activeId)||library.quizzes[0];

 async function request(path:string,options:RequestInit){
  const response=await fetch(path,{...options,headers:{'Content-Type':'application/json',...(options.headers||{})}});
  const result=await response.json();
  if(!response.ok)throw Error(result.error||'Could not save quiz.');
  return result;
 }
 async function importLocal(){
  if(!needsSync)return true;
  try{
   const result=await request('/api/quizzes',{method:'POST',body:JSON.stringify({action:'import',library})});
   localStorage.setItem(IMPORTED_KEY,'1');
   setLibrary(result.library);
   setRemote(result.quizzes);
   setNeedsSync(false);
   setSaveError('');
   return true;
  }catch(error){setSaveError(error instanceof Error?error.message:'Could not sync this browser’s quizzes.');return false}
 }
 async function selectQuiz(id:string){
  if(localOnly.some(quiz=>quiz.id===id)){setLibrary(current=>({...current,activeId:id}));return true}
  try{
   const response=await fetch(`/api/quizzes?id=${encodeURIComponent(id)}`,{cache:'no-store'});
   const result=await response.json();
   if(!response.ok)throw Error(result.error||'Could not open quiz.');
   setLibrary(current=>({...current,activeId:id,quizzes:current.quizzes.some(quiz=>quiz.id===id)?current.quizzes.map(quiz=>quiz.id===id?result.quiz:quiz):[...current.quizzes,result.quiz]}));
   setSaveError('');
   return true;
  }catch(error){setSaveError(error instanceof Error?error.message:'Could not open quiz.');return false}
 }
 async function createQuiz(){
  const deck:Deck={title:'Untitled quiz',seconds:30,questions:[{type:'multiple',genre:'General knowledge',text:'',options:['','','',''],correct:0,points:1}]};
  try{
   const result=await request('/api/quizzes',{method:'POST',body:JSON.stringify({action:'create',deck})});
   setLibrary(current=>({...current,activeId:result.quiz.id,quizzes:[...current.quizzes,result.quiz]}));
   setRemote(result.quizzes);
   setSaveError('');
   return true;
  }catch(error){setSaveError(error instanceof Error?error.message:'Could not create quiz.');return false}
 }
 function setDeck(update:SetStateAction<Deck>){
  revision.current++;
  setSaveStatus('saving');
  setLibrary(current=>{const quiz=current.quizzes.find(quiz=>quiz.id===current.activeId);return quiz?updateQuiz(current,quiz.id,typeof update==='function'?update(quiz.deck):update):current});
 }
 async function persist(snapshot:QuizLibrary,version:number){
  const quiz=snapshot.quizzes.find(item=>item.id===snapshot.activeId);
  if(!quiz)return false;
  const job=saveQueue.current.then(async()=>{
   const result=await request('/api/quizzes',{method:'POST',body:JSON.stringify({action:'save',quiz})});
   setRemote(result.quizzes);
  });
  saveQueue.current=job.then(()=>undefined,()=>undefined);
  try{await job;if(revision.current===version){setSaveStatus('saved');setSaveError('')}return true}
  catch(error){if(revision.current===version){setSaveStatus('error');setSaveError(error instanceof Error?error.message:'Could not save quiz.')}return false}
 }
 useEffect(()=>{if(!loaded||saveStatus!=='saving')return;const timer=setTimeout(()=>{void persist(library,revision.current)},700);return()=>clearTimeout(timer)},[library,loaded,saveStatus]);
 async function saveNow(){if(!loaded)return false;try{localStorage.setItem(LIBRARY_KEY,JSON.stringify(library))}catch{}return persist(library,revision.current)}
 function saveLocal(){try{localStorage.setItem(LIBRARY_KEY,JSON.stringify(library));return true}catch{setSaveError('Could not prepare the preview in this browser.');return false}}
 async function deleteSavedQuiz(id:string){
  try{
   const result=await request(`/api/quizzes?id=${encodeURIComponent(id)}`,{method:'DELETE'});
   setRemote(result.quizzes);
   setLibrary(current=>deleteQuiz(current,id));
   setSaveError('');
   return true;
  }catch(error){setSaveError(error instanceof Error?error.message:'Could not delete quiz.');return false}
 }
 return {quizzes,activeId:library.activeId,deck:active?.deck||initial,setDeck,selectQuiz,createQuiz,deleteSavedQuiz,saveNow,saveLocal,saveStatus,ready,canEdit:loaded,saveError,needsSync,importLocal,getLocalDeck:(id:string)=>library.quizzes.find(quiz=>quiz.id===id)?.deck};
}

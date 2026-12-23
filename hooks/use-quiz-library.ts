'use client';
import {useEffect,useState,type SetStateAction} from 'react';
import type {Deck} from '../lib/quiz';
import {LIBRARY_KEY,readQuizLibrary,updateQuiz,type QuizLibrary} from '../lib/quiz-library';
export function useQuizLibrary(initial:Deck){
 const [library,setLibrary]=useState<QuizLibrary>({version:1,quizzes:[{id:'original',deck:initial,addedAt:new Date().toISOString()}],activeId:'original'});
 const [loaded,setLoaded]=useState(false),[ready,setReady]=useState(false),[saveError,setSaveError]=useState('');
 useEffect(()=>{try{setLibrary(readQuizLibrary(localStorage.getItem(LIBRARY_KEY),localStorage.getItem('quizclub-deck'),initial));setLoaded(true)}catch(e){setSaveError(e instanceof Error?e.message:'Saved quizzes are unavailable.')}finally{setReady(true)}},[]);
 useEffect(()=>{if(!loaded)return;try{localStorage.setItem(LIBRARY_KEY,JSON.stringify(library));setSaveError('')}catch{setSaveError('Changes could not be saved in this browser. Keep this page open and free up browser storage.')}},[library,loaded]);
 const active=library.quizzes.find(q=>q.id===library.activeId)||library.quizzes[0];
 function setDeck(update:SetStateAction<Deck>){setLibrary(current=>{const q=current.quizzes.find(q=>q.id===current.activeId)!;return updateQuiz(current,q.id,typeof update==='function'?update(q.deck):update)})}
 function selectQuiz(id:string){setLibrary(current=>({...current,activeId:id}))}
 function createQuiz(){const id=crypto.randomUUID(),createdAt=new Date().toISOString();const deck:Deck={title:'Untitled quiz',seconds:30,questions:[{type:'multiple',genre:'General knowledge',text:'',options:['','','',''],correct:0,points:1}]};setLibrary(current=>({...current,activeId:id,quizzes:[...current.quizzes,{id,deck,createdAt,addedAt:createdAt}]}));}
 function saveNow(){if(!loaded)return false;try{localStorage.setItem(LIBRARY_KEY,JSON.stringify(library));setSaveError('');return true}catch{setSaveError('Changes could not be saved in this browser. Keep this page open and free up browser storage.');return false}}
 function exportLibrary(){return JSON.stringify(library,null,2)}
 function importLibrary(raw:string){const incoming=readQuizLibrary(raw,null,initial);setLibrary(current=>({...incoming,quizzes:[...current.quizzes.filter(q=>!incoming.quizzes.some(v=>v.id===q.id)),...incoming.quizzes]}));}
 return {quizzes:library.quizzes,deck:active.deck,setDeck,selectQuiz,createQuiz,saveNow,exportLibrary,importLibrary,ready,canEdit:loaded,saveError};
}

'use client';
import {useEffect,useState,type SetStateAction} from 'react';
import type {Deck} from '../lib/quiz';
import {LIBRARY_KEY,readQuizLibrary,updateQuiz,deleteQuiz as removeQuiz,type QuizLibrary} from '../lib/quiz-library';
export function useQuizLibrary(initial:Deck){
 const [library,setLibrary]=useState<QuizLibrary>({version:1,quizzes:[{id:'original',deck:initial,addedAt:new Date().toISOString()}],activeId:'original'});
 const [loaded,setLoaded]=useState(false),[ready,setReady]=useState(false),[saveError,setSaveError]=useState(''),[saveStatus,setSaveStatus]=useState<'saving'|'saved'|'error'>('saving');
 useEffect(()=>{try{setLibrary(readQuizLibrary(localStorage.getItem(LIBRARY_KEY),localStorage.getItem('quizclub-deck'),initial));setLoaded(true)}catch(e){setSaveError(e instanceof Error?e.message:'Saved quizzes are unavailable.')}finally{setReady(true)}},[]);
 useEffect(()=>{if(!loaded)return;try{localStorage.setItem(LIBRARY_KEY,JSON.stringify(library));setSaveError('');setSaveStatus('saved')}catch{setSaveStatus('error');setSaveError('Changes could not be saved in this browser. Keep this page open and free up browser storage.')}},[library,loaded]);
 const active=library.quizzes.find(q=>q.id===library.activeId)||library.quizzes[0];
 function setDeck(update:SetStateAction<Deck>){setSaveStatus('saving');setLibrary(current=>{const q=current.quizzes.find(q=>q.id===current.activeId);return q?updateQuiz(current,q.id,typeof update==='function'?update(q.deck):update):current})}
 function selectQuiz(id:string){setSaveStatus('saving');setLibrary(current=>({...current,activeId:id}))}
 function createQuiz(){setSaveStatus('saving');const id=crypto.randomUUID(),createdAt=new Date().toISOString();const deck:Deck={title:'Untitled quiz',seconds:30,questions:[{type:'multiple',genre:'General knowledge',text:'',options:['','','',''],correct:0,points:1}]};setLibrary(current=>({...current,activeId:id,quizzes:[...current.quizzes,{id,deck,createdAt,addedAt:createdAt}]}));}
 function deleteSavedQuiz(id:string){if(!loaded)return false;const updated=removeQuiz(library,id);if(updated===library)return false;try{localStorage.setItem(LIBRARY_KEY,JSON.stringify(updated));setLibrary(updated);setSaveError('');setSaveStatus('saved');return true}catch{setSaveStatus('error');setSaveError('Quiz could not be deleted. Browser storage is unavailable.');return false}}
 function saveNow(){if(!loaded)return false;try{localStorage.setItem(LIBRARY_KEY,JSON.stringify(library));setSaveError('');setSaveStatus('saved');return true}catch{setSaveStatus('error');setSaveError('Changes could not be saved in this browser. Keep this page open and free up browser storage.');return false}}
 return {quizzes:library.quizzes,activeId:library.activeId,deck:active?.deck||initial,setDeck,selectQuiz,createQuiz,deleteSavedQuiz,saveNow,saveStatus,ready,canEdit:loaded,saveError};
}

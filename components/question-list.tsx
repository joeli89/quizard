'use client';
import {useState} from 'react';
import {ChevronDown,ChevronUp,GripVertical,Plus} from 'lucide-react';
import type {Question} from '../lib/quiz';
import {genreBlocks} from '../lib/reorder-questions';

export function QuestionList({questions,selected,onSelect,onMove,onMoveGenre,onAdd}:{questions:Question[];selected:number;onSelect:(index:number)=>void;onMove:(from:number,to:number)=>void;onMoveGenre:(from:number,to:number)=>void;onAdd:()=>void}){
 const [draggingQuestion,setDraggingQuestion]=useState<number|null>(null),[overQuestion,setOverQuestion]=useState<number|null>(null);
 const [draggingGenre,setDraggingGenre]=useState<number|null>(null),[overGenre,setOverGenre]=useState<number|null>(null);
 const finishDrag=()=>{setDraggingQuestion(null);setOverQuestion(null);setDraggingGenre(null);setOverGenre(null)};
 const blocks=genreBlocks(questions);
 let offset=0;
 return <nav aria-label="Questions"><span className="editor-list-hint">Drag genres or questions to reorder</span>{blocks.map((block,genreIndex)=>{
  const start=offset;offset+=block.length;
  return <div className={`editor-genre-group ${draggingGenre===genreIndex?'dragging':''} ${overGenre===genreIndex&&draggingGenre!==genreIndex?'drag-over':''}`} key={`${start}-${block[0].genre}`}
   onDragOver={event=>{if(draggingGenre===null)return;event.preventDefault();event.dataTransfer.dropEffect='move';setOverGenre(genreIndex)}}
   onDrop={event=>{if(draggingGenre===null)return;event.preventDefault();event.stopPropagation();onMoveGenre(draggingGenre,genreIndex);finishDrag()}}>
   <div className="editor-genre-heading">
    <span className="editor-genre-drag" draggable title={`Drag ${block[0].genre||'genre'} to reorder rounds`} aria-label={`Drag ${block[0].genre||'genre'} to reorder rounds`}
     onDragStart={event=>{event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',`genre-${genreIndex}`);setDraggingQuestion(null);setDraggingGenre(genreIndex)}} onDragEnd={finishDrag}>
     <GripVertical size={15} aria-hidden="true"/>{block[0].genre||'New genre'}
    </span>
    <span className="genre-reorder-actions">
     <button type="button" aria-label={`Move ${block[0].genre||'genre'} round up`} disabled={genreIndex===0} onClick={()=>onMoveGenre(genreIndex,genreIndex-1)}><ChevronUp size={15}/></button>
     <button type="button" aria-label={`Move ${block[0].genre||'genre'} round down`} disabled={genreIndex===blocks.length-1} onClick={()=>onMoveGenre(genreIndex,genreIndex+1)}><ChevronDown size={15}/></button>
    </span>
   </div>
   {block.map((question,localIndex)=>{const index=start+localIndex;return <div className={`editor-question-row ${draggingQuestion===index?'dragging':''} ${overQuestion===index&&draggingQuestion!==index?'drag-over':''}`} key={index}
    onDragOver={event=>{if(draggingQuestion===null)return;event.preventDefault();event.dataTransfer.dropEffect='move';setOverQuestion(index)}}
    onDrop={event=>{if(draggingQuestion===null)return;event.preventDefault();event.stopPropagation();onMove(draggingQuestion,index);finishDrag()}}>
    <button type="button" className={`editor-question-pick ${selected===index?'active':''}`} draggable
     onDragStart={event=>{event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',String(index));setDraggingGenre(null);setDraggingQuestion(index)}}
     onDragEnd={finishDrag} onClick={()=>onSelect(index)} aria-current={selected===index?'true':undefined} title="Drag to reorder">
     <GripVertical size={15} aria-hidden="true" className="drag-grip"/><span className="editor-question-number">{index+1}</span><span className="editor-question-title">{question.text||'New question'}</span>
    </button>
    <div className="question-reorder-actions">
     <button type="button" aria-label={`Move question ${index+1} up`} disabled={index===0} onClick={()=>onMove(index,index-1)}><ChevronUp size={15}/></button>
     <button type="button" aria-label={`Move question ${index+1} down`} disabled={index===questions.length-1} onClick={()=>onMove(index,index+1)}><ChevronDown size={15}/></button>
    </div>
   </div>})}
  </div>;
 })}<button type="button" className="add" onClick={onAdd}><Plus size={16}/> Add question</button></nav>;
}

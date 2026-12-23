'use client';
import {useState} from 'react';
import {ChevronDown,ChevronUp,GripVertical,Plus} from 'lucide-react';
import type {Question} from '../lib/quiz';

export function QuestionList({questions,selected,onSelect,onMove,onAdd}:{questions:Question[];selected:number;onSelect:(index:number)=>void;onMove:(from:number,to:number)=>void;onAdd:()=>void}){
 const [dragging,setDragging]=useState<number|null>(null),[over,setOver]=useState<number|null>(null);
 const finishDrag=()=>{setDragging(null);setOver(null)};
 return <nav aria-label="Questions"><span className="editor-list-hint">Drag to reorder</span>{questions.map((question,index)=><div className="editor-question-group" key={index}>
  {(index===0||question.genre!==questions[index-1].genre)&&<div className="editor-genre-heading">{question.genre||'New genre'}</div>}
  <div className={`editor-question-row ${dragging===index?'dragging':''} ${over===index&&dragging!==index?'drag-over':''}`}
   onDragOver={event=>{if(dragging===null)return;event.preventDefault();event.dataTransfer.dropEffect='move';setOver(index)}}
   onDrop={event=>{event.preventDefault();if(dragging!==null)onMove(dragging,index);finishDrag()}}>
   <button type="button" className={`editor-question-pick ${selected===index?'active':''}`} draggable
    onDragStart={event=>{event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',String(index));setDragging(index)}}
    onDragEnd={finishDrag} onClick={()=>onSelect(index)} aria-current={selected===index?'true':undefined} title="Drag to reorder">
    <GripVertical size={15} aria-hidden="true" className="drag-grip"/><span className="editor-question-number">{index+1}</span><span className="editor-question-title">{question.text||'New question'}</span>
   </button>
   <div className="question-reorder-actions">
    <button type="button" aria-label={`Move question ${index+1} up`} disabled={index===0} onClick={()=>onMove(index,index-1)}><ChevronUp size={15}/></button>
    <button type="button" aria-label={`Move question ${index+1} down`} disabled={index===questions.length-1} onClick={()=>onMove(index,index+1)}><ChevronDown size={15}/></button>
   </div>
  </div>
 </div>)}<button type="button" className="add" onClick={onAdd}><Plus size={16}/> Add question</button></nav>;
}

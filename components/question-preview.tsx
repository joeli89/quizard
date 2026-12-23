'use client';
import type {Question} from '../lib/quiz';
import {CountryMap} from './country-map';
import {QuestionImage} from './question-image';

export function QuestionPreview({question:q}:{question:Question}){
 const type=q.type??'multiple';
 const answerType=type==='picture'?(q.answerType??'multiple'):type;
 const imageChoices=type==='image';
 return <aside className="question-preview" aria-label="Phone preview">
  <div className="preview-heading"><span>Phone preview</span><small>Updates as you edit</small></div>
  <div className="preview-phone">
   <span className="eyebrow">{q.genre||'Genre'}</span>
   <h3>{q.text||'Your question will appear here.'}</h3>
   {q.imageUrl&&<QuestionImage key={q.imageUrl} src={q.imageUrl}/>}
   {type==='map'?<><CountryMap disabled/><div className="preview-submit"><span>Tap a country</span><button type="button" disabled>Submit answer</button></div></>:
    type==='closest'||answerType==='single'?<div className="preview-input"><span>{type==='closest'?`Your guess${q.unit?` (${q.unit})`:''}`:'Your answer'}</span><div>{type==='closest'?'Enter a number':'Type your answer'}</div><button type="button" disabled>Submit answer</button></div>:
    <div className={`answer-grid ${imageChoices?'image-grid':''}`}>{Array.from({length:4},(_,i)=>{
     const option=imageChoices?q.images?.[i]:q.options?.[i];
     return <div className="answer" key={i}><b>{'ABCD'[i]}</b>{imageChoices?option?<img src={option} alt={`Option ${'ABCD'[i]}`} referrerPolicy="no-referrer"/>:<div className="image-placeholder">Image {'ABCD'[i]}</div>:<span>{option||`Option ${'ABCD'[i]}`}</span>}</div>;
    })}</div>}
  </div>
 </aside>;
}

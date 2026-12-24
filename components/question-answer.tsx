'use client';
import {useRef,useState} from 'react';
import {Check,X} from 'lucide-react';
import {CountryMap} from './country-map';
import type {NameResult} from '../lib/two-answer-grading';
function TwoAnswerFields({question:q,own,reveal,busy,onAnswer}:{question:any,own:any,reveal:boolean,busy:boolean,onAnswer:(answer:any)=>Promise<void>}){
 let saved:[string,string]=['',''];
 try{const parsed=JSON.parse(own?.response||'null');if(Array.isArray(parsed)&&parsed.length===2&&parsed.every(value=>typeof value==='string'))saved=[parsed[0],parsed[1]]}catch{}
 const [edited,setEdited]=useState<[string,string]|null>(null);
 const answers=edited??saved;
 const changed=answers[0]!==saved[0]||answers[1]!==saved[1];
 const feedback=(part?:NameResult)=>part?.status==='correct'?'Correct · +1 point':part?.status==='typo'?'Spelling accepted · +1 point':part?.status==='incorrect'?'No point':'No answer';
 return <div className={`single-answer two-answer-fields ${reveal?'is-revealed':''}`}><form onSubmit={async event=>{event.preventDefault();if(!reveal&&!busy&&answers.some(value=>value.trim())&&changed)await onAnswer({answers})}}>
  {([0,1] as const).map(index=>{const part:NameResult|undefined=own?.parts?.[index];return <div className={`two-answer-field ${reveal?part?.status??'empty':''}`} key={index}><label>{index===0?'First person':'Second person'}<input autoComplete="off" maxLength={200} value={answers[index]} disabled={reveal||busy} onChange={event=>setEdited(index===0?[event.target.value,answers[1]]:[answers[0],event.target.value])} placeholder={index===0?'Name one person':'Name the other'}/></label>{reveal&&<p className="two-answer-feedback" role="status"><span aria-hidden="true">{part?.status==='correct'?'✓':part?.status==='typo'?'≈':part?.status==='incorrect'?'×':'–'}</span>{feedback(part)}{part?.status==='typo'&&<small>Correct spelling: {part.canonical}</small>}</p>}</div>})}
  {!reveal&&<button className="primary" disabled={busy||!answers.some(value=>value.trim())||!changed}>{own?'Update answer':'Submit answer'}</button>}
 </form>{reveal&&<p className="answer-reveal">Correct answers: <strong>{q.answerLabel}</strong></p>}</div>;
}
export function QuestionAnswer({question:q,own,reveal,busy,onAnswer}:{question:any,own:any,reveal:boolean,busy:boolean,onAnswer:(answer:any)=>Promise<void>}){
 const [edited,setDraft]=useState<string|null>(null);const draft=edited??own?.response??'';const locked=reveal||busy;const changed=draft!==(own?.response??'');
 const [mapSaving,setMapSaving]=useState(false);
 const mapRequest=useRef(false);
 const selectMapCountry=async(country:string)=>{
  if(locked||mapRequest.current||country===own?.response)return;
  mapRequest.current=true;
  setMapSaving(true);
  setDraft(country);
  try{await onAnswer({answer:country})}finally{mapRequest.current=false;setMapSaving(false)}
 };
 if(q.type==='twoAnswers')return <TwoAnswerFields question={q} own={own} reveal={reveal} busy={busy} onAnswer={onAnswer}/>;
 if(q.type==='closest')return <div className="single-answer closest-answer"><form onSubmit={async e=>{e.preventDefault();if(!locked&&draft.trim()&&changed)await onAnswer({answer:draft})}}><label>Your guess{q.unit?` (${q.unit})`:''}<input type="number" inputMode="decimal" step="any" autoComplete="off" value={draft} disabled={locked} onChange={e=>setDraft(e.target.value)} placeholder="Enter a number"/></label>{!reveal&&<button className="primary" disabled={busy||!draft.trim()||!changed}>{own?'Update answer':'Submit answer'}</button>}</form>{reveal&&<p className="answer-reveal">Correct answer: <strong>{q.answerLabel}</strong></p>}</div>;
 if(q.type==='single'||(q.type==='picture'&&q.answerType==='single'))return <div className="single-answer"><form onSubmit={async e=>{e.preventDefault();if(!locked&&draft.trim())await onAnswer({answer:draft})}}><label>Your answer<input autoComplete="off" maxLength={200} value={draft} disabled={locked} onChange={e=>setDraft(e.target.value)} placeholder="Type your answer"/></label>{!reveal&&<button className="primary" disabled={busy||!draft.trim()||!changed}>{own?'Update answer':'Submit answer'}</button>}</form>{reveal&&<p className="answer-reveal">Correct answer: <strong>{q.answerLabel}</strong></p>}</div>;
 if(q.type==='map')return <div className="map-answer"><CountryMap selected={draft} onSelect={country=>void selectMapCountry(country)} disabled={locked||mapSaving} correct={reveal?q.country:undefined}/>{!reveal&&<div className="map-submit" role="status"><span>{mapSaving?'Saving answer…':own?'Answer saved · Tap another country to change it':'Tap a country to answer'}</span></div>}{reveal&&<p className="answer-reveal">Correct answer: <strong>{q.answerLabel}</strong></p>}</div>;
 const image=q.type==='image';const options=image?q.images:q.options;
 return <div className={`answer-grid ${image?'image-grid':''}`}>{options.map((o:string,i:number)=>{
  const selected=own?.choice===i;
  const correct=reveal&&q.correct===i;
  const incorrect=reveal&&selected&&!correct;
  const label=image?`Image ${'ABCD'[i]}`:`${'ABCD'[i]}. ${o}`;
  return <button key={i} aria-pressed={selected} aria-label={reveal?`${label} — ${correct?'correct answer':incorrect?'your answer, incorrect':'not selected'}`:undefined} disabled={locked} className={`answer ${selected?'selected':''} ${correct?'correct':''} ${incorrect?'incorrect':''} ${reveal&&!correct&&!incorrect?'muted':''}`} onClick={()=>onAnswer({choice:i})}><b>{'ABCD'[i]}</b>{image?<img src={o} alt={`Image ${'ABCD'[i]}`} loading="eager" referrerPolicy="no-referrer"/>:<span>{o}</span>}{correct&&<Check aria-hidden="true"/>}{incorrect&&<X aria-hidden="true"/>}</button>;
 })}</div>;
}

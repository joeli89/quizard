'use client';
import {useState} from 'react';
import {Check} from 'lucide-react';
import {CountryMap} from './country-map';
function TwoAnswerFields({question:q,own,reveal,busy,onAnswer}:{question:any,own:any,reveal:boolean,busy:boolean,onAnswer:(answer:any)=>Promise<void>}){
 let saved:[string,string]=['',''];
 try{const parsed=JSON.parse(own?.response||'null');if(Array.isArray(parsed)&&parsed.length===2&&parsed.every(value=>typeof value==='string'))saved=[parsed[0],parsed[1]]}catch{}
 const [edited,setEdited]=useState<[string,string]|null>(null);
 const answers=edited??saved;
 const changed=answers[0]!==saved[0]||answers[1]!==saved[1];
 return <div className="single-answer two-answer-fields"><form onSubmit={async event=>{event.preventDefault();if(!reveal&&!busy&&answers.some(value=>value.trim())&&changed)await onAnswer({answers})}}>
  <label>First person<input autoComplete="off" maxLength={200} value={answers[0]} disabled={reveal||busy} onChange={event=>setEdited([event.target.value,answers[1]])} placeholder="Name one person"/></label>
  <label>Second person<input autoComplete="off" maxLength={200} value={answers[1]} disabled={reveal||busy} onChange={event=>setEdited([answers[0],event.target.value])} placeholder="Name the other"/></label>
  {!reveal&&<button className="primary" disabled={busy||!answers.some(value=>value.trim())||!changed}>{own?'Update answer':'Submit answer'}</button>}
 </form>{reveal&&<p className="answer-reveal">Correct answers: <strong>{q.answerLabel}</strong></p>}</div>;
}
export function QuestionAnswer({question:q,own,reveal,busy,onAnswer}:{question:any,own:any,reveal:boolean,busy:boolean,onAnswer:(answer:any)=>Promise<void>}){
 const [edited,setDraft]=useState<string|null>(null);const draft=edited??own?.response??'';const locked=reveal||busy;const changed=draft!==(own?.response??'');
 if(q.type==='twoAnswers')return <TwoAnswerFields question={q} own={own} reveal={reveal} busy={busy} onAnswer={onAnswer}/>;
 if(q.type==='closest')return <div className="single-answer closest-answer"><form onSubmit={async e=>{e.preventDefault();if(!locked&&draft.trim()&&changed)await onAnswer({answer:draft})}}><label>Your guess{q.unit?` (${q.unit})`:''}<input type="number" inputMode="decimal" step="any" autoComplete="off" value={draft} disabled={locked} onChange={e=>setDraft(e.target.value)} placeholder="Enter a number"/></label>{!reveal&&<button className="primary" disabled={busy||!draft.trim()||!changed}>{own?'Update answer':'Submit answer'}</button>}</form>{reveal&&<p className="answer-reveal">Correct answer: <strong>{q.answerLabel}</strong></p>}</div>;
 if(q.type==='single'||(q.type==='picture'&&q.answerType==='single'))return <div className="single-answer"><form onSubmit={async e=>{e.preventDefault();if(!locked&&draft.trim())await onAnswer({answer:draft})}}><label>Your answer<input autoComplete="off" maxLength={200} value={draft} disabled={locked} onChange={e=>setDraft(e.target.value)} placeholder="Type your answer"/></label>{!reveal&&<button className="primary" disabled={busy||!draft.trim()||!changed}>{own?'Update answer':'Submit answer'}</button>}</form>{reveal&&<p className="answer-reveal">Correct answer: <strong>{q.answerLabel}</strong></p>}</div>;
 if(q.type==='map')return <div className="map-answer"><CountryMap selected={draft} onSelect={setDraft} disabled={locked} correct={reveal?q.country:undefined}/>{!reveal&&<div className="map-submit"><span>{own&&changed?'Unsaved change':draft?'Country selected':'Tap a country'}</span><button className="primary" disabled={busy||!draft||!changed} onClick={()=>onAnswer({answer:draft})}>{own?'Update answer':'Submit answer'}</button></div>}{reveal&&<p className="answer-reveal">Correct answer: <strong>{q.answerLabel}</strong></p>}</div>;
 const image=q.type==='image';const options=image?q.images:q.options;
 return <div className={`answer-grid ${image?'image-grid':''}`}>{options.map((o:string,i:number)=><button key={i} aria-pressed={own?.choice===i} disabled={locked} className={`answer ${own?.choice===i?'selected':''} ${reveal&&q.correct===i?'correct':''} ${reveal&&q.correct!==i?'muted':''}`} onClick={()=>onAnswer({choice:i})}><b>{'ABCD'[i]}</b>{image?<img src={o} alt={`Image ${'ABCD'[i]}`} loading="eager" referrerPolicy="no-referrer"/>:<span>{o}</span>}{reveal&&q.correct===i&&<Check/>}</button>)}</div>;
}

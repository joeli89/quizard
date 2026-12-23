'use client';
import {useEffect,useMemo,useState} from 'react';
import {CountryMap} from '../../components/country-map';
import {QuestionAnswer} from '../../components/question-answer';
import {QuestionImage} from '../../components/question-image';
import {SiteBrand} from '../../components/site-brand';
import {LIBRARY_KEY,type QuizLibrary} from '../../lib/quiz-library';
import {countryName,publicQuestion,type Deck,type Question} from '../../lib/quiz';

type Slide={kind:'intro'|'round'|'question'|'review'|'reveal'|'end';index?:number;round?:number};
type PreviewAnswer={choice:number;response:string|null};

function makeSlides(questions:Question[]):Slide[]{
 const slides:Slide[]=[{kind:'intro'}];
 let round=0;
 questions.forEach((question,index)=>{
  if(index===0||question.genre!==questions[index-1].genre)slides.push({kind:'round',index,round:++round});
  slides.push({kind:'question',index});
 });
 slides.push({kind:'review'});
 questions.forEach((_,index)=>slides.push({kind:'reveal',index}));
 slides.push({kind:'end'});
 return slides;
}

function answerLabel(q:Question):string{
 const type=q.type??'multiple';
 if(type==='closest')return q.correctNumber===undefined?'Answer not set':`${q.correctNumber.toLocaleString('en-GB')}${q.unit?` ${q.unit}`:''}`;
 if(type==='twoAnswers')return `${q.acceptedAnswers?.find(Boolean)||'Person 1'} + ${q.acceptedAnswers2?.find(Boolean)||'Person 2'}`;
 if(type==='single'||type==='picture'&&q.answerType==='single')return q.acceptedAnswers?.find(Boolean)||'Answer not set';
 if(type==='map')return q.country?countryName(q.country):'Answer not set';
 if(type==='image')return `Image ${'ABCD'[q.correct]||'?'}`;
 return q.options?.[q.correct]||'Answer not set';
}

export default function PreviewPage(){
 const [deck,setDeck]=useState<Deck|null>(null),[issue,setIssue]=useState(''),[position,setPosition]=useState(0),[mode,setMode]=useState<'screen'|'phone'>('screen'),[answers,setAnswers]=useState<Record<number,PreviewAnswer>>({});
 useEffect(()=>{
  try{
   const id=new URLSearchParams(window.location.search).get('quiz');
   const raw=localStorage.getItem(LIBRARY_KEY);
   const library=raw?JSON.parse(raw) as QuizLibrary:null;
   const found=library?.quizzes.find(quiz=>quiz.id===id);
   if(!found){setIssue('Quiz not found in this browser. Open it in the editor and choose Preview again.');return;}
   setDeck(found.deck);
   document.title=`Preview · ${found.deck.title||'Untitled quiz'}`;
  }catch{setIssue('This quiz could not be loaded. Return to the editor and try again.');}
 },[]);
 const slides=useMemo(()=>makeSlides(deck?.questions||[]),[deck]);
 const slide=slides[position]||slides[0];
 const index=slide.index??0;
 const question=deck?.questions[index];
 const reveal=slide.kind==='reveal';
 const phoneQuestion=question?publicQuestion(question,reveal):null;
 if(issue)return <main className="preview-message"><h1>Preview unavailable.</h1><p>{issue}</p><a className="secondary" href="/">Back to quizzes</a></main>;
 if(!deck)return <main className="preview-message"><p>Opening preview…</p></main>;
 return <div className={`preview-page ${slide.kind==='round'?'is-round':''}`}>
  <header className="preview-top"><div className="preview-brand"><SiteBrand/><span className="eyebrow">Preview</span></div><div className="preview-top-actions"><div className="preview-mode" role="group" aria-label="Preview view"><button type="button" aria-pressed={mode==='screen'} onClick={()=>setMode('screen')}>Host screen</button><button type="button" aria-pressed={mode==='phone'} onClick={()=>setMode('phone')}>Player phone</button></div><a href="/">Back to quizzes</a></div></header>
  <main className={`preview-stage ${mode==='phone'?'phone-mode':''}`}>
   {slide.kind==='intro'&&<div className="preview-title"><span className="eyebrow">Quiz preview</span><h1>{deck.title||'Untitled quiz'}</h1><p>{deck.questions.length} {deck.questions.length===1?'question':'questions'}</p></div>}
   {slide.kind==='round'&&question&&<div className="preview-title"><span className="eyebrow">Round {slide.round}</span><h1>{question.genre||'New round'}</h1>{mode==='phone'&&<p>Next question coming up.</p>}</div>}
   {slide.kind==='review'&&<div className="preview-title"><h1>Quiz complete.</h1><p>{mode==='screen'?'Review answers':'Answers coming up on screen.'}</p></div>}
   {slide.kind==='end'&&<div className="preview-title"><span className="eyebrow">Final scores</span><h1>End of preview.</h1><p>Team scores appear here during a live game.</p></div>}
   {(slide.kind==='question'||reveal)&&question&&<section className="preview-question" key={`${mode}-${slide.kind}-${index}`}>
    <span className="eyebrow">{question.genre||'Genre'}</span>
    <h1>{reveal&&mode==='screen'?answerLabel(question):question.text||'Your question will appear here.'}</h1>
    {reveal&&mode==='screen'&&<p className="preview-original-question">{question.text}</p>}
    {reveal&&mode==='screen'&&question.type==='image'&&question.images?.[question.correct]&&<img className="host-image-answer" src={question.images[question.correct]} alt={answerLabel(question)} referrerPolicy="no-referrer"/>}
    {reveal&&mode==='screen'&&question.type==='map'&&question.country&&<CountryMap selected={question.country} correct={question.country} disabled/>}
    {question.imageUrl&&<QuestionImage key={question.imageUrl} src={question.imageUrl}/>}
    {mode==='phone'&&phoneQuestion&&(question.type==='image'&&!question.images?.every(Boolean)?<div className="answer-grid image-grid">{Array.from({length:4},(_,i)=><div className="answer" key={i}><b>{'ABCD'[i]}</b><div className="image-placeholder">Image {'ABCD'[i]}</div></div>)}</div>:<QuestionAnswer key={`${slide.kind}-${index}`} question={{...phoneQuestion,answerLabel:answerLabel(question),options:question.options?.map((option,i)=>option||`Option ${'ABCD'[i]}`)}} own={answers[index]||null} reveal={reveal} busy={false} onAnswer={async answer=>{setAnswers(current=>({...current,[index]:{choice:answer.choice??-1,response:answer.answers?JSON.stringify(answer.answers):answer.answer??null}}))}}/>)}
   </section>}
  </main>
  <footer className="preview-bottom"><span>{position+1} / {slides.length}</span><div><button className="secondary" type="button" disabled={position===0} onClick={()=>setPosition(value=>value-1)}>Back</button><button className="primary" type="button" onClick={()=>setPosition(value=>value+1<slides.length?value+1:0)}>{position+1===slides.length?'Start over':slide.kind==='intro'?'Start preview':slide.kind==='round'?'Start round':slide.kind==='review'?'Review answers':'Next'}</button></div><div className="preview-progress" role="progressbar" aria-label="Preview progress" aria-valuemin={0} aria-valuemax={slides.length} aria-valuenow={position+1}><span style={{width:`${(position+1)/slides.length*100}%`}}/></div></footer>
 </div>;
}

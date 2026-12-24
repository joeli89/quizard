'use client';
import {useEffect,useState,type CSSProperties} from 'react';

export function AnswerCelebration(){
 const [active,setActive]=useState(true);
 useEffect(()=>{
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){setActive(false);return}
  const end=setTimeout(()=>setActive(false),2800);
  return()=>clearTimeout(end);
 },[]);
 if(!active)return null;
 return <div className="answer-celebration" aria-hidden="true"><div className="answer-success-flash"/><div className="quiz-confetti answer-success-confetti">{Array.from({length:32},(_,i)=><i key={i} style={{'--left':`${(i*37)%100}%`,'--drift':`${(i%2?1:-1)*(20+(i*23)%110)}px`,'--delay':`${(i%8)*.045}s`,'--spin':`${(i%2?1:-1)*(180+i*29)}deg`,background:['#67e8a0','#c8f7a1','#fff','#f6d36b'][i%4]} as CSSProperties}/>)}</div></div>;
}

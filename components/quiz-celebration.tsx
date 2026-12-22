'use client';
import {useEffect,useState,type CSSProperties} from 'react';
export function QuizCelebration(){
 const [active,setActive]=useState(true);
 useEffect(()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches){setActive(false);return}const end=setTimeout(()=>setActive(false),3200);return()=>clearTimeout(end)},[]);
 if(!active)return null;
 return <div className="quiz-confetti" aria-hidden="true">{Array.from({length:28},(_,i)=><i key={i} style={{'--left':`${(i*37)%100}%`,'--drift':`${(i%2?1:-1)*(25+(i*19)%100)}px`,'--delay':`${(i%7)*.06}s`,'--spin':`${(i%2?1:-1)*(180+i*30)}deg`,background:['#fff','#aaa','#d4bb79'][i%3]} as CSSProperties}/>)}</div>;
}

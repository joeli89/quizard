'use client';
import {useLayoutEffect,useRef} from 'react';

type Team={id:string;name:string;score:number;me?:boolean};

export function LiveLeaderboard({teams}:{teams:Team[]}){
 const rows=useRef(new Map<string,HTMLLIElement>());
 const previousPositions=useRef(new Map<string,number>());
 const previousScores=useRef(new Map<string,number>());

 useLayoutEffect(()=>{
  const positions=new Map<string,number>();
  const scores=new Map<string,number>();
  const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  for(const team of teams){
   const row=rows.current.get(team.id);
   if(!row)continue;
   const top=row.offsetTop;
   const previousTop=previousPositions.current.get(team.id);
   const previousScore=previousScores.current.get(team.id);
   if(!reduceMotion&&previousTop!==undefined&&Math.abs(previousTop-top)>1){
    row.animate([{transform:`translateY(${previousTop-top}px)`},{transform:'translateY(0)'}],{duration:650,easing:'cubic-bezier(.2,.8,.2,1)'});
   }
   if(!reduceMotion&&previousScore!==undefined&&team.score>previousScore){
    row.querySelector('.live-score')?.animate([{transform:'scale(1.25)'},{transform:'scale(1)'}],{duration:550,easing:'cubic-bezier(.2,.8,.2,1)'});
   }
   positions.set(team.id,top);
   scores.set(team.id,team.score);
  }
  previousPositions.current=positions;
  previousScores.current=scores;
 },[teams]);

 let rank=0;
 return <aside className="live-leaderboard" aria-labelledby="live-leaderboard-title"><div className="live-leaderboard-head"><div><span className="eyebrow">LIVE STANDINGS</span><h2 id="live-leaderboard-title">Leaderboard</h2></div><span>{teams.length} {teams.length===1?'team':'teams'}</span></div><ol>{teams.map((team,index)=>{
  if(index===0||team.score!==teams[index-1].score)rank=index+1;
  return <li key={team.id} ref={element=>{if(element)rows.current.set(team.id,element);else rows.current.delete(team.id)}} className={team.me?'is-me':''}><span className="live-rank">{rank}</span><span className="live-name">{team.name}{team.me&&<small>YOU</small>}</span><strong className="live-score">{team.score}<small> {team.score===1?'pt':'pts'}</small></strong></li>;
 })}</ol></aside>;
}

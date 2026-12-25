'use client';
import {Check} from 'lucide-react';
export function AnswerProgress({players,answered,autoMode=false}:{players:Array<{id:string;name:string;answered:boolean}>;answered:number;autoMode?:boolean}){
 const complete=players.length>0&&answered===players.length;
 return <section className={`answer-progress ${complete?'complete':''}`} aria-label="Team answer progress">
 <div className="progress-heading" role="status"><strong>{complete?'Everyone’s in!':`${answered} of ${players.length} answered`}</strong><span>{complete?(autoMode?'Moving on automatically':'Ready for the next step'):(autoMode?'Waiting for every team':'Continue when ready · Unanswered = 0 points')}</span></div>
 <div className="answer-meter" role="progressbar" aria-label="Teams answered" aria-valuemin={0} aria-valuemax={players.length} aria-valuenow={answered}><div style={{width:`${players.length?answered/players.length*100:0}%`}}/></div>
 <div className="answer-teams">{players.map(p=><div className={`answer-team ${p.answered?'is-answered':''}`} key={p.id}><span className="team-answer-icon" key={p.answered?'answered':'waiting'} aria-hidden="true">{p.answered?<Check size={20}/>:p.name.slice(0,1).toUpperCase()}</span><span className="team-answer-name">{p.name}<small>{p.answered?'Answered':'Thinking…'}</small></span></div>)}</div>
 </section>
}

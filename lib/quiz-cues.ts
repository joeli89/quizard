export type Cue='join'|'round'|'question'|'saved'|'review'|'reveal'|'correct'|'incorrect'|'finish';
export type CueState={code:string;phase:string;idx:number;isHost:boolean;players:unknown[];own?:{points?:number}|null};
// Polls may return the same state repeatedly. Only actual game events get a cue.
export function nextCue(previous:CueState|null,next:CueState):Cue|null{
 if(!previous||previous.code!==next.code)return null;
 if(next.phase!==previous.phase||next.idx!==previous.idx){
 if(next.phase==='finished')return 'finish';
 if(next.phase==='round')return 'round';
 if(next.phase==='question')return 'question';
 if(next.phase==='review')return 'review';
 if(next.phase==='reveal')return next.isHost||!next.own?'reveal':next.own.points?'correct':'incorrect';
 }
 if(next.phase==='question'&&!next.isHost&&!previous.own&&next.own)return 'saved';
 if(next.phase==='lobby'&&next.isHost&&next.players.length>previous.players.length)return 'join';
 return null;
}

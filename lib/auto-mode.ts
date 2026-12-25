export const ANSWER_HOLD_MS=4000;
export const ROUND_HOLD_MS=2500;

export type AutoState={phase:string;idx:number;autoMode?:boolean;autoAdvanceAt?:number};

export function nextQuestionState<T extends AutoState>(state:T,genres:string[],now:number):T{
 const idx=state.idx;
 if(idx+1>=genres.length)return {...state,phase:'review',idx:0,autoAdvanceAt:0};
 const changesRound=genres[idx]!==genres[idx+1];
 return {...state,phase:changesRound?'round':'question',idx:idx+1,autoAdvanceAt:changesRound&&state.autoMode?now+ROUND_HOLD_MS:0};
}

export function autoTransition<T extends AutoState>(state:T,answered:number,teams:number,now:number,genres:string[]):T|null{
 if(!state.autoMode)return null;
 if(state.phase==='round'&&state.autoAdvanceAt&&state.autoAdvanceAt<=now)return {...state,phase:'question',autoAdvanceAt:0};
 if(state.phase!=='question')return null;
 if(!teams||answered<teams)return state.autoAdvanceAt?{...state,autoAdvanceAt:0}:null;
 if(!state.autoAdvanceAt)return {...state,autoAdvanceAt:now+ANSWER_HOLD_MS};
 return state.autoAdvanceAt<=now?nextQuestionState(state,genres,now):null;
}

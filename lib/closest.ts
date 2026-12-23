export type NumericAnswer={player:string;response:string|null};

export function closestScores(answers:NumericAnswer[],correct:number,teamCount:number){
 const ranked=answers
  .filter((answer):answer is NumericAnswer & {response:string}=>answer.response!==null&&answer.response.trim()!==''&&Number.isFinite(Number(answer.response)))
  .map(answer=>({...answer,distance:Math.abs(Number(answer.response)-correct)}))
  .sort((a,b)=>a.distance-b.distance||a.player.localeCompare(b.player));
 const scores=new Map<string,number>();
 const furthest=ranked.at(-1)?.distance;
 let rank=0;
 ranked.forEach((answer,index)=>{
  if(index>0&&answer.distance!==ranked[index-1].distance)rank=index;
  const isFurthest=ranked.length===teamCount&&answer.distance===furthest&&rank>0;
  scores.set(answer.player,isFurthest?0:Math.max(0,teamCount-rank));
 });
 return scores;
}

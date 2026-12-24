export type NameResult={status:'correct'|'typo'|'incorrect'|'empty';person?:0|1;canonical?:string};

const normalizeName=(value:string)=>value.normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase('en').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');

function oneEditApart(a:string,b:string){
 if(Math.abs(a.length-b.length)>1)return false;
 let i=0,j=0,edits=0;
 while(i<a.length&&j<b.length){
  if(a[i]===b[j]){i++;j++;continue}
  if(++edits>1)return false;
  if(a.length>=b.length)i++;
  if(b.length>=a.length)j++;
 }
 return edits+(i<a.length||j<b.length?1:0)===1;
}

function matchStrength(answer:string,accepted:string[]){
 const normalized=accepted.map(normalizeName);
 if(normalized.includes(answer))return 2;
 // One-character tolerance is limited to full names to avoid matching different short names.
 if(answer.includes(' ')&&answer.length>=10&&normalized.some(name=>name.includes(' ')&&name.length>=10&&oneEditApart(answer,name)))return 1;
 return 0;
}

export function gradeTwoAnswers(firstNames:string[],secondNames:string[],responses:[string,string]){
 const names=responses.map(normalizeName);
 const strengths=names.map(name=>name?[matchStrength(name,firstNames),matchStrength(name,secondNames)]:[0,0]);
 let best:[number,number]=[-1,-1],bestPoints=-1,bestExact=-1;
 for(const first of [-1,0,1])for(const second of [-1,0,1]){
  if(first!==-1&&first===second)continue;
  if(first!==-1&&second!==-1&&names[0]===names[1])continue;
  if(first!==-1&&!strengths[0][first])continue;
  if(second!==-1&&!strengths[1][second])continue;
  const points=Number(first!==-1)+Number(second!==-1);
  const exact=(first!==-1?Number(strengths[0][first]===2):0)+(second!==-1?Number(strengths[1][second]===2):0);
  if(points>bestPoints||points===bestPoints&&exact>bestExact){best=[first,second];bestPoints=points;bestExact=exact}
 }
 const canonical=[firstNames[0],secondNames[0]];
 const parts=best.map((person,index):NameResult=>{
  if(person===-1)return {status:names[index]?'incorrect':'empty'};
  return {status:strengths[index][person]===2?'correct':'typo',person:person as 0|1,canonical:canonical[person]};
 });
 return {points:bestPoints,parts};
}

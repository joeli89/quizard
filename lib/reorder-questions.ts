export function reorderQuestions<T>(questions:T[],from:number,to:number):T[]{
 const reordered=[...questions];
 const [moved]=reordered.splice(from,1);
 reordered.splice(to,0,moved);
 return reordered;
}

export function selectedAfterReorder(selected:number,from:number,to:number):number{
 if(selected===from)return to;
 if(from<selected&&selected<=to)return selected-1;
 if(to<=selected&&selected<from)return selected+1;
 return selected;
}

export function genreBlocks<T extends {genre:string}>(questions:T[]):T[][]{
 return questions.reduce<T[][]>((blocks,question)=>{
  const last=blocks[blocks.length-1];
  if(last&&last[0].genre===question.genre)last.push(question);
  else blocks.push([question]);
  return blocks;
 },[]);
}

export function reorderGenreBlocks<T extends {genre:string}>(questions:T[],from:number,to:number):T[]{
 const blocks=genreBlocks(questions);
 if(from<0||to<0||from>=blocks.length||to>=blocks.length||from===to)return questions;
 return reorderQuestions(blocks,from,to).flat();
}

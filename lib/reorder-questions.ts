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

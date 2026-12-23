import countries from './countries.json';
export type QuestionType='multiple'|'single'|'image'|'map'|'picture'|'closest'|'twoAnswers';
export type Question={type?:QuestionType;genre:string;text:string;options:string[];correct:number;points?:number;acceptedAnswers?:string[];acceptedAnswers2?:string[];images?:string[];country?:string;imageUrl?:string;answerType?:'multiple'|'single';correctNumber?:number;unit?:string};
export type Deck={title:string;seconds:number;questions:Question[]};
export const countryName=(id:string)=>countries.find(c=>c.id===id)?.name||'Unknown country';
export const normalizeAnswer=(value:string)=>value.normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase('en');
export function validImageUrl(value:unknown):value is string{
 if(typeof value!=='string'||value.length>2000)return false;
 if(/^\/api\/images\/[a-f0-9-]{36}$/.test(value))return true;
 try{return new URL(value).protocol==='https:'}catch{return false}
}
export function validateDeck(d:any):string|null{
 if(!d||typeof d.title!=='string'||!d.title.trim()||d.title.length>100||!Array.isArray(d.questions)||!d.questions.length||d.questions.length>100)return 'Add a title and between 1 and 100 questions.';
 for(let i=0;i<d.questions.length;i++){
 const q=d.questions[i],prefix=`Question ${i+1}: `;
 if(!q||typeof q.text!=='string'||!q.text.trim()||q.text.length>500||typeof q.genre!=='string'||!q.genre.trim())return prefix+'add a question and round name.';
 if(q.type!=='closest'&&q.points!==undefined&&(!Number.isInteger(q.points)||q.points<1||q.points>100))return prefix+'points must be a whole number between 1 and 100.';
 const type=q.type??'multiple';if(!['multiple','single','image','map','picture','closest','twoAnswers'].includes(type))return prefix+'choose a supported question type.';
 if(q.imageUrl!==undefined&&q.imageUrl!==''&&!validImageUrl(q.imageUrl))return prefix+'enter a valid image URL or remove the image.';
 if(type==='closest'&&(!Number.isFinite(q.correctNumber)||Math.abs(q.correctNumber)>1e12||(q.unit!==undefined&&(typeof q.unit!=='string'||q.unit.length>30))))return prefix+'enter a valid target number and optional unit.';
 if(type==='picture'&&(!validImageUrl(q.imageUrl)||!['multiple','single'].includes(q.answerType)))return prefix+'add an image and choose an answer format.';
 const answerType=type==='picture'?q.answerType:type;
 if(answerType==='multiple'&&(!Array.isArray(q.options)||q.options.length!==4||q.options.some((v:any)=>typeof v!=='string'||!v.trim()||v.length>200)))return prefix+'add four answer choices.';
 if(type==='image'&&(!Array.isArray(q.images)||q.images.length!==4||q.images.some((v:any)=>!validImageUrl(v))))return prefix+'upload or link four images.';
 if((answerType==='multiple'||type==='image')&&(!Number.isInteger(q.correct)||q.correct<0||q.correct>3))return prefix+'mark the correct option.';
 if(answerType==='single'&&(!Array.isArray(q.acceptedAnswers)||!q.acceptedAnswers.length||q.acceptedAnswers.length>30||q.acceptedAnswers.some((v:any)=>typeof v!=='string'||!normalizeAnswer(v)||v.length>200)))return prefix+'add at least one accepted answer (one per line).';
 if(type==='twoAnswers'){
  const validNames=(names:any)=>Array.isArray(names)&&names.length>0&&names.length<=30&&names.every((v:any)=>typeof v==='string'&&!!normalizeAnswer(v)&&v.length<=200);
  if(!validNames(q.acceptedAnswers)||!validNames(q.acceptedAnswers2))return prefix+'add accepted names for both answers (one per line).';
  if(q.acceptedAnswers.some((v:string)=>q.acceptedAnswers2.some((other:string)=>normalizeAnswer(v)===normalizeAnswer(other))))return prefix+'the two answers must be different people.';
 }
 if(type==='map'&&!countries.some(c=>c.id===q.country))return prefix+'choose a country.';
 }
 return null;
}
export function evaluateAnswer(q:Question,b:any):{choice:number,response:string|null,correct:boolean,correctCount?:number}|null{
 const type=q.type??'multiple';
 if(type==='twoAnswers'){
  if(!Array.isArray(b.answers)||b.answers.length!==2||b.answers.some((v:unknown)=>typeof v!=='string'||v.length>200))return null;
  const names:string[]=b.answers.map((v:string)=>v.trim()),normalized=names.map(normalizeAnswer);
  if(!normalized.some(Boolean))return null;
  const first=(q.acceptedAnswers||[]).map(normalizeAnswer),second=(q.acceptedAnswers2||[]).map(normalizeAnswer);
  const both=normalized[0]&&normalized[1]&&normalized[0]!==normalized[1]&&((first.includes(normalized[0])&&second.includes(normalized[1]))||(second.includes(normalized[0])&&first.includes(normalized[1])));
  const one=normalized.some(name=>first.includes(name)||second.includes(name));
  const correctCount=both?2:one?1:0;
  return {choice:-1,response:JSON.stringify(names),correct:correctCount===2,correctCount};
 }
 if(type==='closest'){
  const raw=String(b.answer??'').trim();if(!/^-?(?:\d+\.?\d*|\.\d+)$/.test(raw)||raw.length>24)return null;
  const value=Number(raw);if(!Number.isFinite(value)||Math.abs(value)>1e12)return null;
  return {choice:-1,response:String(value),correct:false};
 }
 if(type==='single'||(type==='picture'&&q.answerType==='single')){
 if(typeof b.answer!=='string'||!normalizeAnswer(b.answer)||b.answer.length>200)return null;
 return {choice:-1,response:b.answer.trim(),correct:(q.acceptedAnswers||[]).some(v=>normalizeAnswer(v)===normalizeAnswer(b.answer))};
 }
 if(type==='map'){
 if(typeof b.answer!=='string'||!countries.some(c=>c.id===b.answer))return null;
 return {choice:-1,response:b.answer,correct:b.answer===q.country};
 }
 if(!Number.isInteger(b.choice)||b.choice<0||b.choice>3)return null;
 return {choice:b.choice,response:null,correct:b.choice===q.correct};
}
export function publicQuestion(q:Question,reveal:boolean){
 const type=q.type??'multiple';
 const answerType=type==='picture'?q.answerType:type;
 return {type,genre:q.genre,text:q.text,points:type==='twoAnswers'?2:q.points??1,...(q.imageUrl?{imageUrl:q.imageUrl}:{}),...(type==='picture'?{answerType:q.answerType}:{}),...(type==='closest'?{unit:q.unit??''}:{}),
 ...(answerType==='multiple'?{options:q.options}:{}),...(type==='image'?{images:q.images}:{}),
 ...(reveal?{correct:q.correct,answerLabel:type==='closest'?`${q.correctNumber?.toLocaleString('en-GB')}${q.unit?' '+q.unit:''}`:type==='twoAnswers'?`${q.acceptedAnswers?.[0]} + ${q.acceptedAnswers2?.[0]}`:answerType==='single'?q.acceptedAnswers?.[0]:type==='map'?countryName(q.country||''):type==='image'?`Image ${'ABCD'[q.correct]}`:q.options[q.correct],...(type==='map'?{country:q.country}:{})}:{} )};
}

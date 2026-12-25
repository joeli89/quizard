import { getStore } from '@netlify/blobs';
import { createHash } from 'node:crypto';
import { evaluateAnswer, publicQuestion, validateDeck, type Deck } from '../../../lib/quiz';
import {closestScores} from '../../../lib/closest';
import {gradeTwoAnswers} from '../../../lib/two-answer-grading';
import {getSharedLibrary} from '../../../lib/shared-quiz-library';
import {autoTransition,nextQuestionState,ROUND_HOLD_MS} from '../../../lib/auto-mode';

export const dynamic = 'force-dynamic';
const store = () => getStore({name:'quiz-games',consistency:'strong'});
const json = (body:unknown,status=200) => Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
type Room={code:string;host:string;deck:Deck;phase:string;idx:number;deadline:number;autoMode?:boolean;autoAdvanceAt?:number;revealAt?:number};
type Player={id:string;name:string};
type Answer={player:string;idx:number;choice:number;response:string|null;points:number};
const roomKey=(code:string)=>`rooms/${code}`;
const playerPrefix=(code:string)=>`rooms/${code}/players/`;
const answerPrefix=(code:string)=>`rooms/${code}/answers/`;
async function entries<T>(prefix:string):Promise<T[]>{
 const blobStore=store();const {blobs}=await blobStore.list({prefix});
 return (await Promise.all(blobs.map(b=>blobStore.get(b.key,{type:'json'})))).filter(Boolean) as T[];
}
async function room(code:string){return store().getWithMetadata(roomKey(code),{type:'json'});}

export async function GET(request:Request){
 try{
  const url=new URL(request.url),code=(url.searchParams.get('code')||'').toUpperCase(),token=url.searchParams.get('token')||'';
  const saved=await room(code);if(!saved)return json({error:'Game not found. Check your code.'},404);
  let r=saved.data as Room;const isHost=token===r.host;
  const [players,answers]=await Promise.all([entries<Player>(playerPrefix(code)),entries<Answer>(answerPrefix(code))]);
  const auto=autoTransition(r,answers.filter(a=>a.idx===r.idx).length,players.length,Date.now(),r.deck.questions.map(q=>q.genre));
  if(auto){
   const result=await store().setJSON(roomKey(code),auto,{onlyIfMatch:saved.etag});
   r=result.modified?auto:(await room(code))?.data as Room||r;
  }
  const current=answers.filter(a=>a.idx===r.idx);
  const own=current.find(a=>a.player===token);
  const twoAnswerGrade=(answer:Answer)=>{
   let names:[string,string]=['',''];
   try{const parsed=JSON.parse(answer.response||'null');if(Array.isArray(parsed)&&parsed.length===2&&parsed.every(value=>typeof value==='string'))names=[parsed[0],parsed[1]]}catch{}
   const q=r.deck.questions[answer.idx];
   return gradeTwoAnswers(q.acceptedAnswers||[],q.acceptedAnswers2||[],names);
  };
  const closestByQuestion=new Map<number,Map<string,number>>();
  r.deck.questions.forEach((q,i)=>{if(q.type==='closest'&&(r.phase==='finished'||r.phase==='reveal'&&i<=r.idx))closestByQuestion.set(i,closestScores(answers.filter(a=>a.idx===i),q.correctNumber!,players.length))});
  const answerPoints=(a:Answer)=>r.deck.questions[a.idx]?.type==='twoAnswers'?twoAnswerGrade(a).points:(closestByQuestion.get(a.idx)?.get(a.player)??a.points);
  const scores=new Map<string,number>();if(r.phase==='finished'||r.phase==='reveal')for(const a of answers)if(r.phase==='finished'||a.idx<=r.idx)scores.set(a.player,(scores.get(a.player)||0)+answerPoints(a));
  players.sort((a,b)=>(scores.get(b.id)||0)-(scores.get(a.id)||0)||a.name.localeCompare(b.name));
  const question=r.deck.questions[r.idx];
  const closestResults=isHost&&r.phase==='reveal'&&question?.type==='closest'?current.map(a=>({name:players.find(p=>p.id===a.player)?.name||'Team',answer:a.response,points:answerPoints(a)})).sort((a,b)=>b.points-a.points||Math.abs(Number(a.answer)-question.correctNumber!)-Math.abs(Number(b.answer)-question.correctNumber!)):undefined;
  return json({code,phase:r.phase,idx:r.idx,deadline:r.deadline,autoMode:!!r.autoMode,autoAdvanceAt:r.autoAdvanceAt||0,revealAt:r.revealAt||0,serverNow:Date.now(),title:r.deck.title,total:r.deck.questions.length,
   roundNumber:r.deck.questions.slice(0,r.idx+1).reduce((n,q,i,a)=>n+(i===0||q.genre!==a[i-1].genre?1:0),0),
   players:players.map(p=>({id:createHash('sha256').update(p.id).digest('hex').slice(0,16),name:p.name,score:scores.get(p.id)||0,me:p.id===token,...(isHost?{answered:current.some(a=>a.player===p.id)}:{})})),
   answered:current.length,own:own?{choice:own.choice,response:own.response,...(['reveal','finished'].includes(r.phase)?{points:answerPoints(own),...(question?.type==='twoAnswers'?{parts:twoAnswerGrade(own).parts}:{})}:{})}:null,
   isHost,closestResults,question:question?publicQuestion(question,['reveal','finished'].includes(r.phase)):null});
 }catch(error){console.error('Game read failed',error);return json({error:'Could not load the game. Please try again.'},500)}
}

export async function POST(request:Request){
 try{
  const b=await request.json(),blobStore=store();
  if(b.action==='create'){
   const source=b.quizId?(await getSharedLibrary()).quizzes.find(quiz=>quiz.id===b.quizId)?.deck:b.deck;
   if(!source)return json({error:'Quiz not found. Refresh the list.'},404);
   const deck=structuredClone(source) as Deck,error=validateDeck(deck);if(error)return json({error},400);
   deck.questions=deck.questions.map(q=>({...q,type:q.type??'multiple',points:q.points??1}));
   for(let attempt=0;attempt<5;attempt++){
    const code=crypto.randomUUID().replaceAll('-','').slice(0,6).toUpperCase(),token=crypto.randomUUID();
    const created=await blobStore.setJSON(roomKey(code),{code,host:token,deck,phase:'lobby',idx:0,deadline:0} satisfies Room,{onlyIfNew:true});
    if(created.modified)return json({code,token});
   }
   return json({error:'Could not make a game code. Please try again.'},503);
  }
  const code=String(b.code||'').toUpperCase();if(!/^[A-F0-9]{6}$/.test(code))return json({error:'Game not found. Check your code.'},404);
  const saved=await room(code);if(!saved)return json({error:'Game not found. Check your code.'},404);
  const r=saved.data as Room;
  if(b.action==='join'){
   const name=String(b.name||'').trim().slice(0,30);if(!name)return json({error:'Enter your name or team name.'},400);
   if(r.phase!=='lobby')return json({error:'This game has already started.'},409);
   const token=crypto.randomUUID();await blobStore.setJSON(playerPrefix(code)+token,{id:token,name} satisfies Player,{onlyIfNew:true});
   return json({token,code});
  }
  if(b.action==='answer'){
   if(b.idx!==r.idx||r.phase!=='question')return json({error:'That question has closed.'},409);
   const token=String(b.token||'');if(!await blobStore.get(playerPrefix(code)+token,{type:'json'}))return json({error:'Join the game first.'},403);
   const evaluated=evaluateAnswer(r.deck.questions[r.idx],b);if(!evaluated)return json({error:'Choose or enter a valid answer.'},400);
   const points=r.deck.questions[r.idx].type==='closest'?0:r.deck.questions[r.idx].type==='twoAnswers'?evaluated.correctCount??0:evaluated.correct?r.deck.questions[r.idx].points??1:0;
   const key=answerPrefix(code)+`${r.idx}/${token}`;
   await blobStore.setJSON(key,{player:token,idx:r.idx,choice:evaluated.choice,response:evaluated.response,points} satisfies Answer);
   return json({ok:true});
  }
  if(b.token!==r.host)return json({error:'Only the host can do that.'},403);
  if(b.phase!==r.phase||b.idx!==r.idx)return json({error:'The quiz has moved on. Please try again.'},409);
  if(b.action==='auto-mode'){
   if(typeof b.enabled!=='boolean')return json({error:'Choose whether auto mode is on or off.'},400);
   const autoAdvanceAt=b.enabled&&r.phase==='round'?Date.now()+ROUND_HOLD_MS:0;
   const result=await blobStore.setJSON(roomKey(code),{...r,autoMode:b.enabled,autoAdvanceAt},{onlyIfMatch:saved.etag});
   return result.modified?json({ok:true}):json({error:'The quiz has moved on. Please try again.'},409);
  }
  let {phase,idx,deadline}=r,autoAdvanceAt=0,autoMode=r.autoMode,revealAt=0;
  if(b.action==='back'){
   autoMode=false;
   if(phase==='question'){
    if(idx===0||r.deck.questions[idx].genre!==r.deck.questions[idx-1].genre)phase='round';
    else idx--;
   }
   else if(phase==='round'&&idx>0){phase='question';idx--;}
   else if(phase==='review'){phase='question';idx=r.deck.questions.length-1;}
   else if(phase==='reveal'&&idx>0){idx--;revealAt=Date.now();}
   else if(phase==='finished'){phase='reveal';idx=r.deck.questions.length-1;revealAt=Date.now();}
   else return json({error:'You are at the first slide.'},409);
  }else if(b.action==='advance'){
   if(phase==='lobby'){
    if(!(await blobStore.list({prefix:playerPrefix(code)})).blobs.length)return json({error:'Wait for a team to join.'},409);
    phase='round';deadline=0;autoAdvanceAt=autoMode?Date.now()+ROUND_HOLD_MS:0;
   }else if(phase==='round')phase='question';
   else if(phase==='question'){
    const next=nextQuestionState({...r,autoMode},r.deck.questions.map(q=>q.genre),Date.now());
    phase=next.phase;idx=next.idx;autoAdvanceAt=next.autoAdvanceAt||0;
   }
   else if(phase==='review'){phase='reveal';idx=0;revealAt=Date.now();}
   else if(phase==='reveal'){if(idx+1<r.deck.questions.length){idx++;revealAt=Date.now();}else phase='finished';}
   else if(phase==='leaderboard')phase='review';
   else return json({error:'The quiz has finished.'},409);
  }else return json({error:'Unknown action'},400);
  const result=await blobStore.setJSON(roomKey(code),{...r,phase,idx,deadline,autoMode,autoAdvanceAt,revealAt},{onlyIfMatch:saved.etag});
  if(!result.modified)return json({error:'The quiz has moved on. Please try again.'},409);
  return json({ok:true});
 }catch(error){console.error('Game request failed',error);return json({error:'Could not complete that. Please try again.'},500)}
}

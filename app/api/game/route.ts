import { getDatabase } from '@netlify/database';
import { evaluateAnswer, publicQuestion, validateDeck, type Deck } from '../../../lib/quiz';

export const dynamic = 'force-dynamic';
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
type Room = { code: string; host: string; deck: Deck | string; phase: string; idx: number; deadline: number };
const parsedDeck = (room: Room): Deck => typeof room.deck === 'string' ? JSON.parse(room.deck) : room.deck;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = (url.searchParams.get('code') || '').toUpperCase();
  const token = url.searchParams.get('token') || '';
  const { sql } = getDatabase();
  const [room] = await sql`SELECT * FROM rooms WHERE code = ${code}` as Room[];
  if (!room) return json({ error: 'Game not found. Check your code.' }, 404);
  const deck = parsedDeck(room);
  const isHost = token === room.host;
  const players = await sql`SELECT p.id, p.name,
    COALESCE((SELECT SUM(a.points) FROM answers a WHERE a.player = p.id AND ${room.phase} = 'finished'), 0) AS score,
    EXISTS(SELECT 1 FROM answers a WHERE a.player = p.id AND a.room = p.room AND a.idx = ${room.idx}) AS answered
    FROM players p WHERE p.room = ${code} ORDER BY score DESC, p.name` as {id:string;name:string;score:number;answered:boolean}[];
  const [own] = await sql`SELECT choice,response,points FROM answers WHERE room = ${code} AND player = ${token} AND idx = ${room.idx}` as {choice:number;response:string|null;points:number}[];
  const [count] = await sql`SELECT COUNT(*)::integer AS n FROM answers WHERE room = ${code} AND idx = ${room.idx}` as {n:number}[];
  const question = deck.questions[room.idx];
  return json({ code, phase: room.phase, idx: room.idx, deadline: room.deadline, title: deck.title, total: deck.questions.length,
    roundNumber: deck.questions.slice(0,room.idx+1).reduce((n,q,i,a)=>n+(i===0||q.genre!==a[i-1].genre?1:0),0),
    players: players.map((p,i)=>({id:i,name:p.name,score:Number(p.score),me:p.id===token,...(isHost?{answered:p.answered}:{})})),
    answered: count.n, own: own?{choice:own.choice,response:own.response,...(['reveal','finished'].includes(room.phase)?{points:own.points}:{})}:null,
    isHost, question: question?publicQuestion(question,['reveal','finished'].includes(room.phase)):null });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { sql } = getDatabase();
    if (body.action === 'create') {
      const deck = body.deck as Deck;
      const error = validateDeck(deck);
      if (error) return json({error},400);
      deck.questions = deck.questions.map(q=>({...q,type:q.type??'multiple',points:q.points??1}));
      const code = crypto.randomUUID().replaceAll('-','').slice(0,6).toUpperCase();
      const token = crypto.randomUUID();
      await sql`INSERT INTO rooms(code,host,deck,phase,idx,deadline) VALUES(${code},${token},${JSON.stringify(deck)}::jsonb,'lobby',0,0)`;
      return json({code,token});
    }
    const code = String(body.code||'').toUpperCase();
    const [room] = await sql`SELECT * FROM rooms WHERE code = ${code}` as Room[];
    if (!room) return json({error:'Game not found. Check your code.'},404);
    if (body.action === 'join') {
      const name = String(body.name||'').trim().slice(0,30);
      if (!name) return json({error:'Enter your name or team name.'},400);
      const token = crypto.randomUUID();
      const joined = await sql`INSERT INTO players(id,room,name)
        SELECT ${token}, code, ${name} FROM rooms WHERE code = ${code} AND phase = 'lobby' RETURNING id`;
      if (!joined.length) return json({error:'This game has already started.'},409);
      return json({token,code});
    }
    const deck = parsedDeck(room);
    if (body.action === 'answer') {
      if (body.idx !== room.idx || room.phase !== 'question') return json({error:'That question has closed.'},409);
      const answer = evaluateAnswer(deck.questions[room.idx],body);
      if (!answer) return json({error:'Choose or enter a valid answer.'},400);
      const points = answer.correct ? deck.questions[room.idx].points??1 : 0;
      const saved = await sql`INSERT INTO answers(player,room,idx,choice,response,points)
        SELECT p.id,r.code,r.idx,${answer.choice},${answer.response},${points}
        FROM players p JOIN rooms r ON p.room = r.code
        WHERE p.id = ${body.token} AND r.code = ${code} AND r.phase = 'question' AND r.idx = ${body.idx}
        ON CONFLICT(player,room,idx) DO UPDATE SET choice=excluded.choice,response=excluded.response,points=excluded.points RETURNING player`;
      if (!saved.length) return json({error:'That question has closed.'},409);
      return json({ok:true});
    }
    if (body.token !== room.host) return json({error:'Only the host can do that.'},403);
    if (body.phase !== room.phase || body.idx !== room.idx) return json({error:'The quiz has moved on. Please try again.'},409);
    let {phase,idx,deadline} = room;
    if (body.action === 'back') {
      if (phase==='question'&&idx>0) idx--;
      else if (phase==='review') {phase='question';idx=deck.questions.length-1;}
      else if (phase==='reveal'&&idx>0) idx--;
      else if (phase==='finished') {phase='reveal';idx=deck.questions.length-1;}
      else return json({error:'You are at the first slide.'},409);
    } else if (body.action === 'advance') {
      if (phase==='lobby'||phase==='round') {phase='question';deadline=0;}
      else if (phase==='question') {if(idx+1<deck.questions.length)idx++;else{phase='review';idx=0;}}
      else if (phase==='review') {phase='reveal';idx=0;}
      else if (phase==='reveal') {if(idx+1<deck.questions.length)idx++;else phase='finished';}
      else if (phase==='leaderboard') phase='review';
      else return json({error:'The quiz has finished.'},409);
    } else return json({error:'Unknown action'},400);
    const advanced = await sql`UPDATE rooms SET phase=${phase},idx=${idx},deadline=${deadline}
      WHERE code=${code} AND phase=${room.phase} AND idx=${room.idx}
      AND (phase NOT IN ('lobby','round','question') OR EXISTS(SELECT 1 FROM players p WHERE p.room=rooms.code)) RETURNING code`;
    if (!advanced.length) return json({error:'The quiz has moved on or no teams have joined.'},409);
    return json({ok:true});
  } catch (error) {
    console.error('Game request failed', error);
    return json({error:'Could not complete that. Please try again.'},500);
  }
}

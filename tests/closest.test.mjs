import test from 'node:test';
import assert from 'node:assert/strict';
import {closestScores} from '../lib/closest.ts';

const answers=(values)=>values.map((response,i)=>({player:String(i),response:response===null?null:String(response)}));
const points=(values,correct,teams=values.length)=>[...closestScores(answers(values),correct,teams).values()];

test('five teams score 5, 4, 3, 2, 0 by distance',()=>{
 assert.deepEqual(points([101,102,103,104,105],100),[5,4,3,2,0]);
});

test('missing teams get zero while submitted teams keep their place points',()=>{
 assert.deepEqual(points([101,102,103,104],100,5),[5,4,3,2]);
});

test('ties share points and tied furthest teams get zero',()=>{
 assert.deepEqual(points([101,99,103,104,96],100),[5,5,3,0,0]);
});

test('everyone gets top points if every answer is equally close',()=>{
 assert.deepEqual(points([99,101],100),[2,2]);
});

test('one participating team gets one point',()=>{
 assert.deepEqual(points([250],100),[1]);
});

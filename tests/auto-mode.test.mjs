import test from 'node:test';
import assert from 'node:assert/strict';
import {ANSWER_HOLD_MS,ROUND_HOLD_MS,autoTransition,nextQuestionState} from '../lib/auto-mode.ts';

const genres=['General','General','Sports'];
const question={phase:'question',idx:0,autoMode:true,autoAdvanceAt:0};

test('waits for every team before starting the countdown',()=>{
 assert.equal(autoTransition(question,1,2,1000,genres),null);
 assert.equal(autoTransition(question,0,0,1000,genres),null);
 const scheduled=autoTransition(question,2,2,1000,genres);
 assert.equal(scheduled.autoAdvanceAt,1000+ANSWER_HOLD_MS);
 assert.equal(autoTransition(scheduled,2,2,1000+ANSWER_HOLD_MS-1,genres),null);
 assert.deepEqual(autoTransition(scheduled,2,2,1000+ANSWER_HOLD_MS,genres),{...question,idx:1});
});

test('pauses on a new genre before starting its question',()=>{
 const scheduled={...question,idx:1,autoAdvanceAt:5000};
 const round=autoTransition(scheduled,2,2,5000,genres);
 assert.deepEqual(round,{...question,phase:'round',idx:2,autoAdvanceAt:5000+ROUND_HOLD_MS});
 assert.equal(autoTransition(round,2,2,5000+ROUND_HOLD_MS-1,genres),null);
 assert.deepEqual(autoTransition(round,2,2,5000+ROUND_HOLD_MS,genres),{...question,idx:2});
});

test('finishes the question run without auto-revealing answers',()=>{
 const last={...question,idx:2,autoAdvanceAt:5000};
 assert.deepEqual(autoTransition(last,2,2,5000,genres),{...question,phase:'review',idx:0});
 assert.equal(autoTransition({...last,phase:'review'},2,2,5000,genres),null);
});

test('switching auto mode off prevents a scheduled advance',()=>{
 assert.equal(autoTransition({...question,autoMode:false,autoAdvanceAt:5000},2,2,6000,genres),null);
 assert.deepEqual(nextQuestionState({...question,autoMode:false},genres,6000),{...question,autoMode:false,idx:1});
});

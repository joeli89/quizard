import test from 'node:test';
import assert from 'node:assert/strict';
import {gradeTwoAnswers} from '../lib/two-answer-grading.ts';

const first=['Pharrell Williams','Pharrell'];
const second=['Channing Tatum','Tatum'];

test('accepts either order and gives one point per person',()=>{
 const result=gradeTwoAnswers(first,second,['Tatum','Pharrell Williams']);
 assert.equal(result.points,2);
 assert.deepEqual(result.parts.map(part=>part.person),[1,0]);
});

test('accepts a one-character typo in each full name and explains it',()=>{
 const result=gradeTwoAnswers(first,second,['Pharrel Williams','Changing Tatum']);
 assert.equal(result.points,2);
 assert.deepEqual(result.parts.map(part=>part.status),['typo','typo']);
});

test('shows a separate result for one exact name and one typo',()=>{
 const result=gradeTwoAnswers(first,second,['Pharrell Williams','Changing Tatum']);
 assert.equal(result.points,2);
 assert.deepEqual(result.parts.map(part=>part.status),['correct','typo']);
});

test('keeps partial credit and never counts the same person twice',()=>{
 assert.equal(gradeTwoAnswers(first,second,['Pharrell Williams','Someone Else']).points,1);
 assert.equal(gradeTwoAnswers(first,second,['Pharrell Williams','Pharrell']).points,1);
});

test('does not fuzzy-match short names or unrelated people',()=>{
 const result=gradeTwoAnswers(first,second,['Pharrel','Michael Jordan']);
 assert.equal(result.points,0);
 assert.deepEqual(result.parts.map(part=>part.status),['incorrect','incorrect']);
});

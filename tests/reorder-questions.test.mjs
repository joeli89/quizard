import test from 'node:test';
import assert from 'node:assert/strict';
import {reorderQuestions,selectedAfterReorder} from '../lib/reorder-questions.ts';

test('dragging forward moves the question and keeps the selected question selected',()=>{
 const questions=['A','B','C','D'];
 assert.deepEqual(reorderQuestions(questions,0,2),['B','C','A','D']);
 assert.deepEqual(questions,['A','B','C','D']);
 assert.equal(selectedAfterReorder(0,0,2),2);
 assert.equal(selectedAfterReorder(2,0,2),1);
});

test('dragging backward remaps questions between the old and new position',()=>{
 assert.deepEqual(reorderQuestions(['A','B','C','D'],3,1),['A','D','B','C']);
 assert.equal(selectedAfterReorder(3,3,1),1);
 assert.equal(selectedAfterReorder(1,3,1),2);
 assert.equal(selectedAfterReorder(0,3,1),0);
});

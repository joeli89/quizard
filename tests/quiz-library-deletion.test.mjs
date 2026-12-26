import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import Module from 'node:module';
import {fileURLToPath} from 'node:url';
import typescript from 'typescript';

const file=fileURLToPath(new URL('../lib/quiz-library.ts',import.meta.url));
const code=typescript.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:typescript.ModuleKind.CommonJS,esModuleInterop:true,target:typescript.ScriptTarget.ES2022,resolveJsonModule:true}}).outputText;
const compiled=new Module(file);
compiled.filename=file;
compiled.paths=Module._nodeModulePaths(path.dirname(file));
compiled._compile(code,file);
const {readQuizLibrary,deleteQuiz,applyDeletedIds,upgradeSecondChristmasRound}=compiled.exports;
const fallback={title:'Test quiz',seconds:30,questions:[{genre:'Test',text:'Question',options:['A','B'],correct:0}]};

test('a deleted built-in quiz stays deleted when an older tab writes its stale library',()=>{
 const stale=readQuizLibrary(null,null,fallback);
 const id=stale.quizzes.find(quiz=>quiz.id!=='original').id;
 const afterDelete=deleteQuiz(stale,id);
 const reloaded=readQuizLibrary(JSON.stringify(stale),null,fallback,JSON.stringify(afterDelete.deletedIds));
 assert.equal(reloaded.quizzes.some(quiz=>quiz.id===id),false);
 assert.equal(applyDeletedIds(stale,afterDelete.deletedIds).quizzes.some(quiz=>quiz.id===id),false);
});

test('deleting every quiz leaves an empty library after reload',()=>{
 const initial=readQuizLibrary(null,null,fallback);
 const empty=initial.quizzes.reduce((library,quiz)=>deleteQuiz(library,quiz.id),initial);
 const reloaded=readQuizLibrary(JSON.stringify(empty),null,fallback,JSON.stringify(empty.deletedIds));
 assert.equal(reloaded.quizzes.length,0);
 assert.equal(reloaded.activeId,'');
});

test('an old Connections round is replaced even if its revision already says current',()=>{
 const starter=JSON.parse(fs.readFileSync(new URL('../big-christmas-quiz-second-helping.json',import.meta.url),'utf8')).quizzes[0];
 const stale=structuredClone(starter);
 const texts=[
  'What word can go before BOARD, LIGHT and FISH to make three familiar words?',
  'What word can go after CHRISTMAS, FAMILY and DECISION to make three familiar terms?',
  'Which word names something used by a violin, a tennis racket and a kite?',
  'Complete both words with the same three letters: RAIN___ and ___TIE.',
  'Which word can mean part of a bank, a river and a tree?',
 ];
 stale.deck.questions.splice(30,5,...texts.map(text=>({type:'single',genre:'Connections',text,options:['','','',''],correct:0,acceptedAnswers:['Test']})));
 const updated=upgradeSecondChristmasRound(stale,starter);
 assert.deepEqual(updated.deck.questions.slice(30,35),starter.deck.questions.slice(30,35));
 assert.deepEqual(updated.deck.questions.slice(0,30),stale.deck.questions.slice(0,30));
 assert.deepEqual(updated.deck.questions.slice(35),stale.deck.questions.slice(35));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {countdownParts,responsePercentages} from '../apps/web/src/presentation.mjs';
test('countdown handles days, hours, minutes and seconds',()=>{
 assert.deepEqual(countdownParts(0,90061000),{days:1,hours:1,minutes:1,seconds:1,done:false});
 assert.deepEqual(countdownParts(1000,0),{days:0,hours:0,minutes:0,seconds:0,done:true});
 assert.throws(()=>countdownParts(NaN,1));
});
test('attendance distribution is safe for an empty event and has accurate boundaries',()=>{
 assert.deepEqual(responsePercentages({yes:0,no:0,pending:0}),[0,0,0]);
 assert.deepEqual(responsePercentages({yes:2,no:1,pending:1}),[50,25,25]);
 assert.throws(()=>responsePercentages({yes:-1,no:0,pending:0}));
});

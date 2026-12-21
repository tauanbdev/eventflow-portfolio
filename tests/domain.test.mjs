import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,newGroup,publicGroup,newGift,slotOf,validateAnswers,giftChange,totals,matchesName,validCode} from '../apps/web/src/domain.mjs';
import {crc16,pixPayload} from '../apps/web/src/pix.mjs';
test('128-bit invitation code and separate guests',()=>{const g=newGroup('Fern',['Álex','Jamie']);assert.ok(validCode(g.codigo));const p=publicGroup(g);assert.ok(matchesName(p,'alex'));assert.equal(p.respostas.length,2);assert.throws(()=>newGroup('X',[]));});
test('every attendee must respond',()=>{const p={nomes:['A','B']};assert.deepEqual(validateAnswers(p,['confirmado','recusado']),['confirmado','recusado']);assert.throws(()=>validateAnswers(p,['confirmado','pendente']));assert.throws(()=>validateAnswers(p,['confirmado']));});
test('fixed gift catalog and lock by member',()=>{let g=newGroup('X',['A','B']),p=publicGroup(g);let a=newGift(g.codigo,p,0,1),b=newGift(g.codigo,p,1,1);assert.equal(a.valorCentavos,6000);assert.notEqual(slotOf(a),slotOf(b));assert.match(a.txid,/^TP[a-f0-9]{22}$/);assert.throws(()=>newGift(g.codigo,p,0,11));assert.equal(catalog.length,10);});
test('money states and totals',()=>{assert.throws(()=>giftChange({status:'pendente'},'recebido',0));assert.equal(giftChange({status:'informado'},'recebido',200).recebidoCentavos,200);assert.deepEqual(totals([{respostas:['confirmado','recusado','pendente']}],[{status:'recebido',recebidoCentavos:200},{status:'informado',valorCentavos:6000}]),{guests:3,yes:1,no:1,pending:1,received:200,expected:6000});});
test('Pix CRC and invalid config; non-payable fixture only',()=>{assert.equal(crc16('123456789'),'29B1');assert.throws(()=>pixPayload({},100,'TP123'));const p=pixPayload({key:'fake@example.invalid',recipient:'Demo',city:'Demo'},6000,'TP123');assert.equal(p.slice(-4),crc16(p.slice(0,-4)));assert.ok(p.includes('540560.00'));});
test('name matching stays within a single guest and rejects substrings',()=>{
 const g=publicGroup(newGroup('Fern',['Alex Fern','Jamie Morgan']));
 assert.ok(matchesName(g,'Alex'));
 assert.ok(matchesName(g,'JAMIE Morgan'));
 assert.equal(matchesName(g,'Al'),false);
 assert.equal(matchesName(g,'Alex Morgan'),false);
});
test('only explicit gift state transitions are allowed',()=>{
 assert.throws(()=>giftChange({status:'cancelado'},'recebido',100));
 assert.throws(()=>giftChange({status:'recebido'},'cancelado',0));
 assert.equal(giftChange({status:'recebido'},'pendente').status,'pendente');
});

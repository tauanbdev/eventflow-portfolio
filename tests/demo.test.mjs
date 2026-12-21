import test from 'node:test';
import assert from 'node:assert/strict';
import {demoRepository,SAMPLE_CODE} from '../apps/web/src/demo-repository.mjs';
const setup=()=>{let map=new Map();return demoRepository({getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)},{});};
test('end-to-end demo domain: partial presence, dedupe, manual reconciliation, reset',async()=>{const r=setup();await r.login();let state;const stop=r.subscribe(s=>state=s);await r.respond(SAMPLE_CODE,['confirmado','recusado']);assert.deepEqual(state.groups[0].respostas,['confirmado','recusado']);const g=await r.createGift(SAMPLE_CODE,0,1);assert.equal((await r.createGift(SAMPLE_CODE,0,1)).id,g.id);await r.inform(g.id);assert.equal(state.gifts[0].status,'informado');await r.changeGift(g.id,'recebido',200);assert.equal(state.gifts[0].recebidoCentavos,200);assert.equal(state.history.length,1);await r.resetDemo();assert.equal(state.gifts.length,0);assert.equal(state.groups.length,2);assert.deepEqual(state.groups[0].respostas,['pendente','pendente']);stop();});
test('groups and invalid requests',async()=>{const r=setup();let g=await r.addGroup('Sample',['Riley']);assert.deepEqual((await r.group(g.codigo)).nomes,['Riley']);await assert.rejects(r.respond(g.codigo,['pendente']));await assert.rejects(r.createGift(g.codigo,4,1));});
test('a superseded closed intent cannot be reopened',async()=>{
 const r=setup();const first=await r.createGift(SAMPLE_CODE,0,1);
 await r.changeGift(first.id,'cancelado',0);
 const latest=await r.createGift(SAMPLE_CODE,0,1);
 assert.notEqual(first.id,latest.id);
 await assert.rejects(r.changeGift(first.id,'pendente',0),/newer order/);
});

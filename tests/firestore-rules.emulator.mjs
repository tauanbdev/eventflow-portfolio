// Never run against a production project. This script requires a local emulator.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { getDoc, getDocs, collection, doc, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { newGroup, publicGroup, newGift, slotOf } from '../apps/web/src/domain.mjs';
if (!process.env.FIRESTORE_EMULATOR_HOST) throw Error('A local Firestore emulator is required.');
const env=await initializeTestEnvironment({projectId:'demo-eventflow-rules',firestore:{rules:await readFile('infra/firebase/firestore.rules','utf8')}});
const group=newGroup('Test family',['Test Guest']);
try {
 await env.clearFirestore();
 await env.withSecurityRulesDisabled(async ctx=>{
  const db=ctx.firestore();
  await setDoc(doc(db,'administradores','test-admin'),{ativo:true});
  await setDoc(doc(db,'rsvp',group.codigo),publicGroup(group));
 });
 const guest=env.unauthenticatedContext().firestore(), admin=env.authenticatedContext('test-admin').firestore(), outsider=env.authenticatedContext('outsider').firestore();
 await assertSucceeds(getDoc(doc(guest,'rsvp',group.codigo)));
 await assertFails(getDocs(collection(guest,'rsvp')));
 await assertFails(getDocs(collection(outsider,'convites')));
 await assertFails(getDocs(collection(guest,'presentes')));
 await assertFails(updateDoc(doc(guest,'rsvp',group.codigo),{nomes:['Forged']}));
 await assertFails(updateDoc(doc(guest,'rsvp',group.codigo),{respostas:['pendente'],respondidoEm:serverTimestamp()}));
 await assertSucceeds(updateDoc(doc(guest,'rsvp',group.codigo),{respostas:['confirmado'],respondidoEm:serverTimestamp()}));
 await assertSucceeds(getDocs(collection(admin,'rsvp')));
 function createIntent(gift,amount=gift.valorCentavos) {
  const {id,...data}=gift, batch=writeBatch(guest);
  batch.set(doc(guest,'presentes',id),{...data,valorCentavos:amount,criadoEm:serverTimestamp()});
  batch.set(doc(guest,'presenteLocks',slotOf(gift)),{codigo:gift.codigo,membroRef:gift.membroRef,presenteId:gift.presenteId,giftId:id,atualizadoEm:serverTimestamp()});
  return batch.commit();
 }
 await assertFails(createIntent(newGift(group.codigo,publicGroup(group),0,1),1));
 const [a,b]=[newGift(group.codigo,publicGroup(group),0,1),newGift(group.codigo,publicGroup(group),0,1)];
 const settled=await Promise.allSettled([createIntent(a),createIntent(b)]);
 assert.equal(settled.filter(r=>r.status==='fulfilled').length,1,'Only one concurrent open intent may succeed.');
 const winner=settled[0].status==='fulfilled'?a:b;
 const giftRef=doc(guest,'presentes',winner.id);
 await assertFails(updateDoc(giftRef,{status:'recebido',recebidoCentavos:6000}));
 await assertSucceeds(updateDoc(giftRef,{status:'informado',informadoEm:serverTimestamp()}));
 await env.withSecurityRulesDisabled(async ctx=>setDoc(doc(ctx.firestore(),'historicoPresentes','fixture'),{giftId:winner.id}));
 await assertFails(deleteDoc(doc(admin,'historicoPresentes','fixture')));
 console.log('PASS: Firestore guest boundaries, forged amount denial, concurrent gift lock, and audit deletion denial.');
}finally{await env.cleanup();}

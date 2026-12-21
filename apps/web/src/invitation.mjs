import {$,node,btn,run} from './ui.mjs';
import {catalog,money,validCode,matchesName} from './domain.mjs';
import {repository} from './repository.mjs';
import {SAMPLE_CODE} from './demo-repository.mjs';
import {config} from './runtime-config.mjs';
import {pixPayload,drawQR} from './pix.mjs';
const repo=await repository();let group=null,code='',item=null,gift=null;
$('mode').textContent=repo.mode==='demo'?'LOCAL DEMO · fictional guests · no real payments':'PRIVATE INVITATION · verify recipient before paying';
const hash=new URLSearchParams(location.hash.slice(1)).get('invite');if(validCode(hash))$('code').value=hash;
$('sample').hidden=repo.mode!=='demo';$('sample').onclick=()=>{$('code').value=SAMPLE_CODE;$('name').value='Alex';$('search').requestSubmit();};
$('search').onsubmit=e=>{e.preventDefault();run(e.submitter||$('search').querySelector('.primary'),async()=>{
 code=$('code').value.trim().toLowerCase();group=null;gift=null;$('responses').replaceChildren();$('giftForm').hidden=true;
 if(!validCode(code))throw Error('Invalid invitation code.');
 const g=await repo.group(code);if(!g||!matchesName(g,$('name').value))throw Error('Invitation not found. Check the link and name.');
 group=g;const controls=g.nomes.map((name,i)=>{let row=node('div','','answer'),s=node('select');s.setAttribute('aria-label','Response for '+name);for(const [v,t] of [['pendente','Choose'],['confirmado','I will attend'],['recusado','I cannot attend']]){let o=node('option',t);o.value=v;s.append(o);}s.value=g.respostas[i];row.append(node('strong',name),s);$('responses').append(row);return s;});
 $('responses').append(btn('Save responses',async()=>{await repo.respond(code,controls.map(c=>c.value));$('rsvpStatus').textContent='Responses saved.';},'primary'));
 $('rsvpStatus').textContent='Invitation found. Select each response.';
 },e=>$('rsvpStatus').textContent=e.message);};
for(const it of catalog){let card=node('article','','gift-card');card.append(node('span',String(it.id).padStart(2,'0'),'number'),node('strong',it.name),node('span',money(it.cents),'amount'),btn('Choose gift',async()=>{if(!group){$('rsvpStatus').textContent='Find your private invitation first.';$('rsvp').scrollIntoView();return;}item=it;gift=null;$('chosen').textContent=it.name+' · '+money(it.cents);$('giftForm').hidden=false;$('payment').hidden=true;$('giftStatus').textContent='';$('person').replaceChildren();for(const [i,n] of [[-1,'Whole family'],...group.nomes.entries()]){let o=node('option',n);o.value=String(i);$('person').append(o);}$('giftForm').scrollIntoView();}));$('catalog').append(card);}
$('request').onclick=()=>run($('request'),async()=>{gift=await repo.createGift(code,Number($('person').value),item.id);$('giftStatus').textContent='Gift registered. No payment has been confirmed.';$('payment').hidden=false;$('simulatedMethods').hidden=repo.mode!=='demo';const live=repo.mode==='firebase'&&config.pix.key&&config.pix.recipient&&config.pix.city;
 for(const id of ['qr','payload','copyPix'])$(id).hidden=!live;
 if(live){const payload=pixPayload(config.pix,gift.valorCentavos,gift.txid);$('payload').value=payload;drawQR(payload,$('qr'));}else $('giftStatus').textContent+=' This session does not generate a real Pix code.';
 },e=>$('giftStatus').textContent=e.message);
$('copyPix').onclick=()=>run($('copyPix'),async()=>{await navigator.clipboard.writeText($('payload').value);$('giftStatus').textContent='Copied. Verify recipient in your bank.';},e=>$('giftStatus').textContent=e.message);
$('report').onclick=()=>run($('report'),async()=>{if(!gift)throw Error('Choose a gift first.');await repo.inform(gift.id);$('giftStatus').textContent='Payment reported; awaiting manual reconciliation.';},e=>$('giftStatus').textContent=e.message);

$('cardDemo').onclick=()=>run($('cardDemo'),async()=>{
 if(repo.mode!=='demo'||!gift)throw Error('Card simulation is available only for a registered demonstration gift.');
 await repo.inform(gift.id);
 $('giftStatus').textContent='Mock card authorization approved. This is a simulation; no charge was made. Awaiting manual reconciliation.';
},e=>$('giftStatus').textContent=e.message);

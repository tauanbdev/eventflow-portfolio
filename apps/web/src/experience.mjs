import { countdownParts } from './presentation.mjs';
const button = document.querySelector('#openInvite');
button?.addEventListener('click', () => {
  const open = button.getAttribute('aria-expanded') !== 'true';
  button.setAttribute('aria-expanded', String(open));
  button.textContent = open ? 'Close the envelope' : 'Open the envelope';
  button.closest('.envelope-stage').classList.toggle('is-open', open);
});
function updateCountdown(){
  const parts=countdownParts(new Date().getTime(),Date.parse('2027-04-18T16:00:00-03:00'));
  for(const key of ['days','hours','minutes','seconds']) document.getElementById(key).textContent=String(parts[key]).padStart(2,'0');
  if(parts.done) document.getElementById('countdownStatus').textContent='The fictional event date has arrived.';
}
updateCountdown();
setInterval(updateCountdown,1000);

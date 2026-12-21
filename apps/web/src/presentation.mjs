// @ts-check
/** @param {number} now @param {number} target */
export function countdownParts(now, target) {
  if (!Number.isFinite(now) || !Number.isFinite(target)) throw new TypeError('Valid timestamps are required.');
  const remaining = Math.max(0, Math.floor((target - now) / 1000));
  return { days: Math.floor(remaining / 86400), hours: Math.floor(remaining / 3600) % 24,
    minutes: Math.floor(remaining / 60) % 60, seconds: remaining % 60, done: now >= target };
}
/** @param {{yes:number,no:number,pending:number}} totals */
export function responsePercentages(totals) {
  const counts = [totals.yes, totals.no, totals.pending];
  if (counts.some(v => !Number.isInteger(v) || v < 0)) throw new TypeError('Counts must be nonnegative integers.');
  const all=counts.reduce((sum,value)=>sum+value,0);
  return counts.map(value=>all===0?0:value*100/all);
}

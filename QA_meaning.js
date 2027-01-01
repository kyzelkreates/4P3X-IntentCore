// 4P3X AI™ · Kyzel Kreates™ · SPDX-License-Identifier: MIT
'use strict';
// Hand-authored synthetic adversarial checks. No volunteer ratings or provider claims.
require('./language.js');
const { scan, facts, audit, compare } = Language;
const assert = require('node:assert/strict');
let n = 0;
function check(ok, title) {
  assert(ok, title);
  n++;
}
const changes = [
  ['Please cancel the booking.', 'Please approve the booking.', 'Permission'],
  ['Cancel my order', 'Go ahead with my order', 'Permission'],
  ['They have withdrawn consent.', 'They have given consent.', 'Permission'],
  ['Do not approve the job.', 'Approve the job.', 'Negation'],
  ['I can’t post.', 'I can post.', 'Negation'],
  ['I won’t come.', 'I will come.', 'Negation'],
  [
    'Do not send the photos. Send the quote.',
    'Send the photos. Do not send the quote.',
    'Negation',
  ],
  ['I may visit', 'I’ll visit', 'Commitment'],
  ['I might help.', 'I guarantee I can help.', 'Commitment'],
  ['Alex pays Sam £150 on Friday.', 'Sam pays Alex £150 on Friday.', 'Payment'],
  ['I pay you', 'You pay me', 'Payment'],
  ['Alex owes Sam £150', 'Sam owes Alex £150', 'Payment'],
  ['Pay me £100', 'Pay Sam £100', 'Payment'],
  ['Pay £10 to Dee', 'Pay £10 to Rob', 'Payment'],
  ['£50 from Sam to you', '£50 from you to Sam', 'Payment'],
  ['I borrow £50 from Alex', 'I lend £50 to Alex', 'Payment'],
  ['Chris will deliver the keys to Sam', 'Sam will deliver the keys to Chris', 'Actor'],
  ['She will collect the keys.', 'He will collect the keys.', 'Actor'],
  ['You will help Ben.', 'I will help Ben.', 'Actor'],
  ['£80 per day', '£80 per hour', 'Unit'],
  ['£250/week', '£250/month', 'Unit'],
  ['5 miles', '5 km', 'Unit'],
  ['Cost £100', 'Cost £100 thousand', 'Unit'],
  ['Alex will buy the van', 'Alex will sell the van', 'Action'],
  ['Keep the photos', 'Delete the photos', 'Action'],
  ['Price £210', 'Price £201', 'Amount'],
  ['Price £210', 'Price €210', 'Amount'],
  ['Before Friday', 'After Friday', 'Date'],
  ['Next Wednesday', 'This Wednesday', 'Date'],
  ['By 1 February at noon', 'By 1 February at midnight', 'Date'],
  ['At 16:00', 'At 16:30', 'Date'],
  ['25/04/2027', '24/04/2027', 'Date'],
  ['9 am', '9 pm', 'Date'],
  ['If the gate opens, proceed.', 'Unless the gate opens, proceed.', 'Condition'],
  [
    'If the coat dries. Then if the keys arrive.',
    'If the coat dries. Then if the tools arrive.',
    'Condition',
  ],
  ['Under £300', 'Over £300', 'Scope'],
  ['Living room only', 'Living room and hall', 'Scope'],
  ['I can help', 'I can\u200b help', 'Hidden'],
  ['Can you come?', 'I will come.', 'Commitment', 'reply'],
  ['Can you pay me £15?', 'You pay me £15.', 'Payment', 'reply'],
];
for (const [a, b, key, mode] of changes) {
  const out = audit(a, b, mode);
  check(
    out.critical.some((s) => s.startsWith(key)),
    a + ' / ' + b + ' / ' + JSON.stringify(out),
  );
}
for (const [a, b, mode] of [
  ['Friday', 'Viernes'],
  ['Lundi', 'Monday'],
  ['Thurs', 'Thur'],
  ['Next Friday', 'Next Fri'],
  ['Hi', 'Hi!'],
  ['Price £ 125', 'Price £125'],
  ['Can you pay me £5?', 'I can pay you £5.', 'reply'],
  ['Please send the quote on Saturday.', 'Could you clarify?', 'reply'],
  ['I am working on it.', 'I am working on it.'],
  ['Are you free?', 'Are you free?'],
  ['I am here.', 'I am here!'],
  ['We owe Jo £80.', 'We owe Jo £80.'],
])
  check(audit(a, b, mode).critical.length === 0, a + ' / ' + b);
for (const [t, re] of [
  ['He will help her.', /pronoun/i],
  ['29\/02\/2027', /invalid UK/i],
  ['31/04/2027', /invalid UK/i],
  ['04/03/2027', /4 March/],
  ['Tomorrow at 3', /relative/i],
  ['25:12', /invalid clock/i],
])
  check(
    audit(t).warnings.some((s) => re.test(s)),
    t,
  );
for (const t of ['29/02/2028', '25/01/2027', '31/12/2027']) check(!audit(t).warnings.length, t);
check(facts('Sam is paid by Jo.').join(' ').includes('Jo → Sam'), 'Passive payer');
check(
  !facts('Sally will send me the job').join(' ').includes('payment'),
  'Sending text is not money',
);
check(!scan('Price £4.50').prompts.some((p) => p.includes('date')), 'Price does not imply a date');
check(
  facts('Originality rating 4/10').join(' ').includes('rating') &&
    !facts('Originality rating 4/10').join(' ').includes('Date or time'),
  'Score context',
);
check(
  facts('Our meeting is on 4/10').join(' ').includes('Date or time'),
  'Short date with no score cue',
);
const question = scan('what do we need before release');
check(
  question.keys.includes('request') && !question.prompts.some((p) => p.includes('date')),
  'Informal question',
);
for (const s of [
  'constructor pays Sam £50',
  '?'.repeat(12000),
  '9'.repeat(12000),
  'IF I PAY '.repeat(1300),
  'I might come on Tuesday.',
]) {
  check(!compare(s, s).length, s.slice(0, 20));
  check(
    audit(s).facts.every((t) => typeof t === 'string'),
    s.slice(0, 20),
  );
}
for (const text of ['', null, {}, 'x'.repeat(12001)]) {
  assert.throws(() => audit(text));
  n++;
}
console.log(
  n +
    ' synthetic checks passed. Direction, roles, dates, condition, commitment, ambiguity, mode and boundaries.',
);

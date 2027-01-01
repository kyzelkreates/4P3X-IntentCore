// 4P3X AI™ · Kyzel Kreates™ · SPDX-License-Identifier: MIT
'use strict';
const assert = require('node:assert/strict');
for (const f of ['contract', 'core', 'language', 'checks']) require('./' + f);
const checks = Checks.run();
assert.deepEqual(
  checks.filter((x) => !x.pass),
  [],
);
const r = {standalone: true};
const row = Bench.defaultState();
for (const bad of [
  { intent: 'yes ' },
  { limit: -1 },
  { amount: Infinity },
  { grant: true },
  { sources: [''] },
  { links: ['stock', 'stock'] },
  { reads: ['go', null] },
  { met: false },
  { quorum: 0 },
  { __extra: true },
])
  assert.throws(() => Core.analyse({ ...row, ...bad }));
assert.throws(() => Core.transition(row, { grant: 77 }));
const a = Core.transition(row, 'withdraw');
assert.equal(Core.analyse(a).result.reason, 'revoked');
assert.equal(Core.analyse(Core.transition(a, 'grant')).result.reason, 'clear');
assert.equal(Core.analyse({ ...a, grant: 0 }).result.reason, 'revoked');
assert.equal(Core.analyse({ ...row, sources: ['A', 'Ａ'], quorum: 2 }).result.reason, 'evidence');
assert.equal(Language.scan("If tomorrow works I'll try.").cond.length > 0, true);
assert.throws(() => Language.scan('a'.repeat(12001)));
assert.equal(Language.scan('Martes y miércoles').days.join(','), 'tuesday,wednesday');
assert.equal(Language.scan('£300 £300').amounts.length, 2);
assert.equal(
  Language.scan('£350 on Friday, if the paint arrives on Thursday').keys.includes('condition'),
  true,
);
assert.throws(() => Language.scan('    '));
assert.equal(Language.scan('Tuesday €100').amounts[0], '€100');
assert.equal(Language.scan('okay\u202eX').hidden, true);
assert.equal(Language.scan('Je ne peux pas').keys.includes('refusal'), true);
console.log(JSON.stringify({ engine: r, extra: checks }, null, 2));

const combined = Core.analyse({...row, amount:500, fresh:false, reads:['go','wait']});
assert.deepEqual(combined.problems.map(p => p.reason), ['budget','stale','disagree']);
assert.equal(combined.result.decision, 'hold');
assert.deepEqual(combined.result.effects, []);
assert.throws(() => Core.transition({...row, fresh:false}, 'grant'));
assert.throws(() => Core.transition(row, JSON.parse('{"__proto__":{}}')));

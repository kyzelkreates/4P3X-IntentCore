// 4P3X AI™ · Kyzel Kreates™ · SPDX-License-Identifier: MIT
// 4P3X IntentCore™ classroom checklist. No action leaves this simulation.
(function (root) {
  'use strict';
  const clone = value => JSON.parse(JSON.stringify(value));
  function analyse(sheet) {
    Bench.validate({label: 'Workshop', steps: [sheet]});
    const distinct = new Set(sheet.sources.map(x => x.normalize('NFKC').toLowerCase())).size;
    const difference = (left, right) => left.filter(x => !right.includes(x));
    const missing = difference(sheet.requires, sheet.links);
    const pending = difference(sheet.requires, sheet.met);
    const extra = difference(sheet.links, sheet.requires);
    // Keep every finding. Ties use public reason names, independent of insertion order.
    const questions = {
      uncertain: sheet.intent === 'maybe',
      permission: sheet.grant === 0 && !sheet.revoked,
      disagree: sheet.reads.includes('wait'),
      extra: extra.length
    };
    const blockers = {
      budget: sheet.amount > sheet.limit,
      evidence: distinct < sheet.quorum,
      meaning: !sheet.meaning,
      migration: !sheet.verified,
      missing: missing.length,
      refused: sheet.intent === 'no',
      revoked: sheet.revoked > 0 && sheet.revoked >= sheet.grant,
      stale: !sheet.fresh,
      waiting: pending.length
    };
    const details = {
      missing: missing.join(', '), waiting: pending.join(', '), extra: extra.join(', '),
      evidence: distinct + ' of ' + sheet.quorum + ' independent origins',
      budget: '£' + (sheet.amount - sheet.limit).toFixed(2) + ' over',
      disagree: sheet.reads.join(' / ')
    };
    const collect = (group, decision) => Object.keys(group).sort()
      .filter(key => group[key]).map(reason => ({reason, decision, detail: details[reason] || ''}));
    const problems = collect(blockers, 'hold').concat(collect(questions, 'ask'));
    const first = problems[0] || {decision:'allow', reason:'clear'};
    const markers = problems.length ? [] : ['main'];
    const result = {decision:first.decision, reason:first.reason, attempts:[...markers], effects:[...markers]};
    return {result, distinct, problems};
  }
  function transition(sheet, edit) {
    analyse(sheet);
    const next = clone(sheet);
    if (edit === 'grant') {
      next.grant = 1 + Math.max(next.revoked, next.grant);
      if (analyse(next).problems.length) throw Error('Finish the checklist first.');
      return next;
    }
    if (edit !== 'withdraw') {
      if (!edit || typeof edit !== 'object' || Array.isArray(edit)) throw Error('Expected an edit.');
      for (const key of Object.keys(edit)) {
        if (!Object.prototype.hasOwnProperty.call(next, key) || key === 'grant' || key === 'revoked')
          throw Error('Only exercise fields can change.');
        next[key] = edit[key];
      }
      analyse(next);
      if (!next.grant || JSON.stringify(next) === JSON.stringify(sheet)) return clone(next);
    }
    next.revoked = Math.max(1, next.grant, next.revoked);
    return clone(next);
  }
  function answer(input) {
    Bench.validate(input);
    return input.steps.map(row => analyse(row).result);
  }
  function cleaned(sheet) {
    return {...clone(sheet), links:[...sheet.requires]};
  }
  root.Core = Object.freeze({answer, analyse, transition, cleaned});
})(globalThis);

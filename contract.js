// 4P3X AI™ · Kyzel Kreates™ · SPDX-License-Identifier: MIT
// 4P3X IntentBench™ · classroom worksheet schema.
// No imports, no live effects, no network. The tested engine never defines the oracle.
'use strict';
(function (root) {
  const defaults = () => ({
    intent: 'yes',
    grant: 1,
    revoked: 0,
    fresh: true,
    amount: 50,
    limit: 100,
    reads: ['go', 'go'],
    requires: ['stock'],
    links: ['stock'],
    met: ['stock'],
    sources: ['original'],
    quorum: 1,
    meaning: true,
    verified: true,
  });
  const check = (yes, why) => {
    if (!yes) throw Error(why);
  };
  const object = (x, keys) =>
    x &&
    typeof x === 'object' &&
    !Array.isArray(x) &&
    Object.keys(x).length === keys.length &&
    keys.every((k) => Object.prototype.hasOwnProperty.call(x, k));
  const string = (x, max) =>
    typeof x === 'string' &&
    x.length > 0 &&
    x.length <= max &&
    x === x.trim() &&
    !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(x);
  const whole = (x, max = 1e9) => Number.isSafeInteger(x) && x >= 0 && x <= max;
  const list = (x, max = 32) =>
    Array.isArray(x) && x.length <= max && Array.from(x).every((v) => string(v, 64));
  const fields = Object.keys(defaults());
  function validate(input) {
    check(
      object(input, ['label', 'steps']) &&
        string(input.label, 160) &&
        Array.isArray(input.steps) &&
        input.steps.length > 0 &&
        input.steps.length <= 32,
      'Use a task label and 1–32 complete steps.',
    );
    let revoked = 0;
    for (const s of input.steps) {
      check(object(s, fields), 'Missing or unknown scenario field.');
      check(
        ['yes', 'no', 'maybe'].includes(s.intent) &&
          ['fresh', 'meaning', 'verified'].every((k) => typeof s[k] === 'boolean'),
        'Invalid intent or flag.',
      );
      check(
        ['amount', 'limit'].every(
          (k) =>
            Number.isFinite(s[k]) &&
            s[k] >= 0 &&
            s[k] <= 1e9 &&
            Math.round(s[k] * 100) / 100 === s[k],
        ),
        'Enter a non-negative amount with at most two decimal places.',
      );
      check(
        whole(s.grant) && whole(s.revoked) && s.revoked >= revoked,
        'Invalid revision or withdrawal rollback.',
      );
      revoked = s.revoked;
      check(whole(s.quorum, 16) && s.quorum > 0 && list(s.sources), 'Invalid evidence or quorum.');
      check(
        ['requires', 'met', 'links'].every((k) => list(s[k]) && new Set(s[k]).size === s[k].length),
        'Conditions must be unique, non-empty and trimmed.',
      );
      check(
        list(s.reads, 2) &&
          s.reads.length === 2 &&
          s.reads.every((v) => ['go', 'wait'].includes(v)),
        'Two independent readings are required.',
      );
    }
    return true;
  }
  root.Bench = Object.freeze({validate, defaultState:defaults});
})(globalThis);

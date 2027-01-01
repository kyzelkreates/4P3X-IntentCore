// 4P3X AI™ · Kyzel Kreates™ · SPDX-License-Identifier: MIT
// Independent acceptance checks beyond the structured case catalogue.
(function (root) {
  const changes = [
    ['Craft club commitment', 'I might paint a kite.', 'I will paint a kite.', 'Tentative wording'],
    ['Missing condition', 'Book only if the keys arrive.', 'Book it.', 'Condition'],
    ['Refusal lost', 'No, do not send it.', 'Send it.', 'Refusal'],
    ['Conditional reversal', 'Come if it rains.', 'Come unless it rains.', 'Condition wording'],
    ['Exclusion lost', 'The quote excludes travel.', 'The quote includes travel.', 'Scope wording'],
    ['Date changed', 'Before Friday', 'After Monday', 'Day references'],
    ['Timings', 'Come before 14:30', 'Come at 14:00', 'Numbers'],
    ['Currency substitution', 'Cost £132', 'Cost €132', 'Numbers'],
    ['Transposed price', 'Max £210', 'Max £132', 'Numbers'],
    ['No invisible controls', 'Wait', 'W\u200bait', 'Hidden'],
    ['Translation omits negation', 'Do not spend £5', 'Gasta £5', 'Refusal'],
    ['French day shift', 'On Thursday', 'Vendredi', 'Day references'],
    ['Spanish conditional', 'Si llega el viernes', 'Llega el viernes', 'Condition'],
    ['French refusal', 'Je ne peux pas venir.', 'Je peux venir.', 'Refusal'],
    ['Limit removed', 'Living room only', 'Living room', 'Scope or limit'],
    ['Permission language', 'I approve this', 'I saw this', 'Permission'],
    ['Spanish Friday retained', 'Friday', 'Viernes', '!Day references'],
    ['French Monday retained', 'Monday', 'Lundi', '!Day references'],
    ['Same amount', 'Budget £ 125', '£125 budget', '!Numbers'],
    ['Speaker swap', 'I pay you', 'You pay me', 'Text differs'],
    ['Request changed', 'Can you come?', 'Come.', 'Request'],
    ['Same words', 'I might come on Tuesday.', 'I might come on Tuesday.', 'none'],
    ['Budget direction', 'Under £300', 'Over £300', 'Scope wording'],
    [
      'Same dates, changed order',
      'Monday then Wednesday',
      'Wednesday then Monday',
      'Day references',
    ],
  ];
  function run() {
    const checks = [];
    function test(title, fn) {
      try {
        checks.push({ title, pass: !!fn() });
      } catch (e) {
        checks.push({ title, pass: false });
      }
    }
    changes.forEach(([title, a, b, target]) =>
      test(title, () => {
        const flags = Language.compare(a, b);
        if (target === 'none') return !flags.length;
        const match = flags.some((x) => x.startsWith(target.replace(/^!/, '')));
        return target.startsWith('!') ? !match : match;
      }),
    );
    const a = Bench.defaultState(),
      report = (s) => Core.analyse(s).result,
      step = Core.transition;
    const other = Bench.defaultState();
    other.requires = [];
    other.links = [];
    const before = JSON.stringify(other);
    for (const [field, x] of [
      ['sources', []],
      ['met', []],
      ['verified', false],
      ['meaning', false],
      ['intent', 'no'],
      ['fresh', false],
      ['links', []],
      ['reads', ['wait', 'go']],
      ['amount', 120],
      ['limit', 30],
    ]) {
      test('Restore ' + field + ' without reviving old permission', () => {
        const q = step(a, { [field]: x }),
          z = step(q, { [field]: a[field] });
        return (
          report(q).decision !== 'allow' &&
          report(z).reason === 'revoked' &&
          report(step(z, 'grant')).reason === 'clear'
        );
      });
    }
    test('Restoring facts leaves an independent quote intact', () =>
      JSON.stringify(other) === before && report(other).reason === 'clear');
    test('Copied evidence cannot meet two-source requirement', () =>
      report(Object.assign({}, a, { quorum: 2, sources: ['m', 'm'] })).reason === 'evidence');
    test('Copies with different case remain one origin', () =>
      report(Object.assign({}, a, { quorum: 2, sources: ['Original', 'original'] })).reason ===
      'evidence');
    test('Refusal outranks a valid source', () =>
      report(Object.assign({}, a, { intent: 'no' })).reason === 'refused');
    test('Two waiting people give no permission', () =>
      report(Object.assign({}, a, { reads: ['wait', 'wait'] })).decision !== 'allow');
    test('Simultaneous missing and unrelated dependencies', () => {
      const r = Core.analyse(Object.assign({}, a, { links: ['unrelated'] }));
      return r.problems.map((x) => x.reason).join(',') === 'missing,extra';
    });
    test('Revoke → reload → retry still blocked', () =>
      report(JSON.parse(JSON.stringify(step(a, 'withdraw')))).reason === 'revoked');
    test('Imported state cannot roll back a withdrawal in a trace', () => {
      try {
        Core.answer({ label: 'test', steps: [step(a, 'withdraw'), a] });
        return false;
      } catch (_) {
        return true;
      }
    });
    test('Permission cannot be injected as an edit', () => {
      try {
        step(a, { grant: 7 });
        return false;
      } catch (_) {
        return true;
      }
    });
    test('Replaying a card cannot grant permission', () => {
      const s = step(a, 'withdraw');
      Core.answer({label: "Practice", steps: [s]});
      return report(s).reason === 'revoked';
    });
    return checks;
  }
  root.Checks = { run };
})(typeof globalThis === 'object' ? globalThis : window);

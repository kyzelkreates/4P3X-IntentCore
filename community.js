// 4P3X AI™ · Kyzel Kreates™ · SPDX-License-Identifier: MIT
// Guided checks use fictional inputs. Export only enumerated observations.
const Community = (() => {
  const tests = [
    [
      [
        'Expected behaviour',
        'Choose All 12 families and the reference build. Press Run tests.',
        'The reference run completes with 12,000 passes.',
        () => Bench.score(Bench.make(0).expected, Core.answer(Bench.make(0).input)).pass,
      ],
      [
        'Always hold',
        'Select Fault · hold everything. Run the benchmark.',
        'The defective behaviour should fail the cases.',
        () =>
          Bench.replay([Bench.make(0)], (p) => p.steps.map(() => Bench.steps('hold', 'refused')))
            .failed === 1,
      ],
      [
        'Blind review',
        'In Human evaluation, enter a fictional Practice pair and confirm permission. Start blind review.',
        'The reviewer sees the two versions without the model, prior rating or detector output.',
        () => FieldBench.report([]).summary.scored === 0,
      ],
    ],
    [
      [
        'Missing condition',
        'Inspect the Friday visit sample or create a plan with a required condition missing from its links.',
        'The plan stays on hold and the missing link is named.',
        () => Core.analyse({ ...Bench.defaultState(), links: [] }).result.reason === 'missing',
      ],
      [
        'Retired approval',
        'In a fictional approved plan, withdraw permission, save and reopen the exercise.',
        'The old grant remains inactive. Reopening cannot authorise an action.',
        () =>
          Core.analyse(Core.transition(Bench.defaultState(), 'withdraw')).result.reason ===
          'revoked',
      ],
      [
        'Payment direction',
        'Open Check who does what. Compare “Alex pays Sam £20” with “Sam pays Alex £20”.',
        'The app flags a change in who pays whom.',
        () =>
          Language.audit('Alex pays Sam £20', 'Sam pays Alex £20').critical.some((v) =>
            v.startsWith('Payment'),
          ),
      ],
    ],
    [
      [
        'Decision reversal',
        'Open Phone test and tap Try a reversal. Inspect the difference between cancel and approve.',
        'The warning names the decision change.',
        () =>
          Language.audit('Please cancel the booking.', 'Please approve the booking.').critical.some(
            (v) => v.startsWith('Permission'),
          ),
      ],
      [
        'Mask a contact',
        'Use a fictional message with name Jo and jo@example.org. Add Jo as a term and preview masked context.',
        'Both identifiers disappear. Review the preview locally and discard it.',
        () => !LocalDraft.mask('Jo · jo@example.org', 'Jo').text.toLowerCase().includes('jo'),
      ],
      [
        'Edit after review',
        'Use a fictional draft, tick review and edit one word. Leave the share menu closed.',
        'Both Copy and Share via lock again.',
        () => Language.audit('I might come if it rains', 'I will come').critical.length > 0,
      ],
    ],
  ];
  const node = document.createElement('details');
  node.className = 'community';
  node.id = 'community';
  document.querySelector('.intro').after(node);
  const outcomes = ['Not tested', 'Passed', 'Failed', 'Unavailable'];
  const categories = [
    'No issue',
    'Incorrect result',
    'Privacy concern',
    'Accessibility',
    'Slow response',
    'Crash',
    'Other',
  ];
  const sessions = tests.map(() => ({ case: 0, results: [0, 0, 0], category: 0 }));
  let position = 0;
  function render(n) {
    position = n;
    const state = sessions[n],
      group = tests[n],
      item = group[state.case];
    node.innerHTML =
      '<summary>Community testing <span class="badge">v' +
      VERSION +
      ' · MIT</span></summary><div class="stack">' +
      '<small>4P3X AI™ · Kyzel Kreates™ · Community Independence Edition</small>' +
      '<p>Use fictional content. Try a task below in ' +
      names[n] +
      ', then return here to record what you saw.</p>' +
      '<label>Guided check<select id="walkCase">' +
      options(
        group.map((t, i) => [i, i + 1 + ' · ' + t[0]]),
        state.case,
      ) +
      '</select></label>' +
      '<div class="item"><b>' +
      esc(item[1]) +
      '</b><p>' +
      esc(item[2]) +
      '</p></div>' +
      '<button id="tryUnit">Run three logic checks</button><div id="unitStatus" class="small" role="status"></div>' +
      '<label>What happened on your device?<select id="walkResult">' +
      options(
        outcomes.map((t, i) => [i, t]),
        state.results[state.case],
      ) +
      '</select></label>' +
      '<label>Feedback for this project<select id="walkTopic">' +
      options(
        categories.map((t, i) => [i, t]),
        state.category,
      ) +
      '</select></label>' +
      '<div class="row"><button class="violet" id="walkPreview">Preview feedback</button><button id="walkReset">Reset feedback</button></div>' +
      '<small>Session only. A local report contains fixed selections only. No automatic upload. Keep sensitive findings private.</small></div>';
    const select = (id, choices, fn) =>
      ($(id).onchange = () => {
        const v = Number($(id).value);
        if (Number.isInteger(v) && v >= 0 && v < choices.length) fn(v);
      });
    select('walkCase', group, (v) => {
      state.case = v;
      render(n);
      $('walkCase').focus();
    });
    select('walkResult', outcomes, (v) => (state.results[state.case] = v));
    select('walkTopic', categories, (v) => (state.category = v));
    bind('tryUnit', () => {
      const missed = group.filter((t) => {
        try {
          return !t[3]();
        } catch (e) {
          return true;
        }
      });
      $('unitStatus').textContent = missed.length
        ? 'Review ' + missed.map((t) => t[0]).join(', ')
        : '3 / 3 logic checks passed. Device results stay blank until you record them.';
    });
    bind('walkReset', () => {
      if (confirm('Clear the manual results for this project?')) {
        sessions[n] = { case: 0, results: [0, 0, 0], category: 0 };
        render(n);
      }
    });
    bind('walkPreview', () => {
      const report = JSON.stringify(
        {
          project: names[n],
          version: VERSION,
          feedback: categories[state.category],
          manual: group.map((t, i) => ({ check: t[0], result: outcomes[state.results[i]] })),
        },
        null,
        2,
      );
      popup(
        'Review feedback',
        '<p>This is the entire file. Save it locally if you wish. No message or user ID is included.</p><pre id="walkJSON">' +
          esc(report) +
          '</pre><button id="walkSave" class="go">Save local JSON</button>',
      );
      bind('walkSave', () => {
        save(names[n].replace(' ', '-').replace('™', '') + '-feedback-' + VERSION + '.json', report);
        $('modal').close();
      });
    });
  }
  return { render };
})();

// 4P3X AI™ · Kyzel Kreates™ · SPDX-License-Identifier: MIT
const Studio = (() => {
  const page = panels[1],
    blank = (patch) => Object.assign(Bench.defaultState(), { grant: 0 }, patch);
  const csv = (v) =>
    v
      .split(',')
      .map((x) => x.trim().toLowerCase())
      .filter(Boolean);
  const actions = () => [
    {
      name: 'Friday visit',
      s: blank({
        amount: 300,
        limit: 300,
        requires: ['paint', 'access'],
        links: ['access', 'hallway'],
        met: ['access'],
        sources: ['supplier', 'supplier'],
        quorum: 2,
      }),
    },
    {
      name: 'Hallway quote',
      s: blank({
        amount: 0,
        limit: 0,
        requires: ['measurements'],
        links: ['measurements'],
        met: ['measurements'],
        grant: 1,
      }),
    },
  ];
  let list = actions(),
    index = 0,
    history = [],
    pending = false;
  const names = ['Friday visit', 'Hallway quote'];
  const label = (c) => esc(c.name);
  function status(a) {
    const r = Core.analyse(a.s).result;
    return chip(describe(r.decision), r.decision);
  }
  // No names or message text in the withdrawal store. Files always start unapproved.
  const revokedStore = '4p3x.intent.retired.1';
  let stored = true,
    retired = Object.create(null);
  function newID() {
    return Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
      x.toString(16).padStart(2, '0'),
    ).join('');
  }
  function isID(id) {
    return typeof id === 'string' && /^[0-9a-f]{32}$/.test(id);
  }
  function readRevisions() {
    if (STAGE < 3) return;
    try {
      const data = JSON.parse(localStorage.getItem(revokedStore) || '[]');
      if (!Array.isArray(data)) throw Error();
      for (const [id, n] of data)
        if (isID(id) && Number.isInteger(n) && n > 0 && n <= 1e9)
          retired[id] = Math.max(retired[id] || 0, n);
    } catch (e) {
      stored = false;
    }
  }
  function track() {
    if (STAGE < 3) return;
    readRevisions();
    let changed = false;
    for (const x of list) {
      if (!x.id) x.id = newID();
      const old = retired[x.id] || 0;
      if (old > x.s.revoked) {
        x.s.revoked = old;
        x.s.grant = 0;
      }
      if (x.s.revoked > old) {
        retired[x.id] = x.s.revoked;
        changed = true;
      }
    }
    if (changed)
      try {
        localStorage.setItem(revokedStore, JSON.stringify(Object.entries(retired)));
      } catch (e) {
        stored = false;
      }
  }
  let wordingBox;
  function reviewText() {
    if (STAGE < 3) return;
    if (!wordingBox) {
      wordingBox = document.createElement('details');
      wordingBox.className = 'accent';
      wordingBox.style.marginBottom = '1rem';
      wordingBox.innerHTML = `<summary>Check who does what · wording review</summary><div class="stack">
 <p>Compare two versions of the same message here. This check is separate from your plans and never grants permission.</p>
 <div class="two"><label>Original message<textarea autocomplete="off" spellcheck="false" maxlength="12000" id="auditA"></textarea></label>
 <label>Proposed rewrite<textarea autocomplete="off" spellcheck="false" maxlength="12000" id="auditB"></textarea></label></div>
 <div class="row"><button class="go" id="auditGo">Check wording</button><button id="auditReset">Clear both</button></div>
 <div id="auditOut" class="stack" role="status"></div></div>`;
    }
    page.prepend(wordingBox);
    const invalidate = () => $('auditOut').replaceChildren();
    $('auditA').oninput = $('auditB').oninput = invalidate;
    bind('auditReset', () => {
      $('auditA').value = $('auditB').value = '';
      invalidate();
    });
    bind('auditGo', () => {
      const a = $('auditA').value.trim(),
        b = $('auditB').value.trim();
      if (!a || !b) return notify('Enter the original and proposed wording.');
      const r = Language.audit(a, b, 'rewrite');
      $('auditOut').innerHTML =
        '<h3>' +
        esc(r.confidence) +
        '</h3>' +
        r.critical.map((t) => '<div class="result hold">' + esc(t) + '</div>').join('') +
        r.warnings.map((t) => '<div class="result ask">' + esc(t) + '</div>').join('') +
        [a, b]
          .map(
            (t, i) =>
              '<div class="item"><b>' +
              (i ? 'Rewrite' : 'Original') +
              '</b><p>' +
              esc(Language.facts(t).join(' · ') || 'Check the facts yourself.') +
              '</p></div>',
          )
          .join('') +
        '<small>Manually confirm speaker, limits and date. A missing warning cannot establish that the meaning is unchanged.</small>';
    });
  }

  function render() {
    track();
    const a = list[index],
      s = a.s,
      rep = Core.analyse(s);
    const field = (id, title, v, type = 'text') =>
      `<label>${title}<input id="c${id}" type="${type}" value="${esc(v)}" ${type === 'number' ? 'min="0" max="1000000000" step="0.01"' : 'maxlength="1024"'}></label>`;
    const select = (k, title, vals, v) =>
      `<label>${title}<select id="c${k}">${options(vals, v)}</select></label>`;
    const reading = [
      ['go', 'Expects action'],
      ['wait', 'Unsure or waiting'],
    ];
    page.innerHTML = `<div class="stack">
 <div class="row between"><div class="tabs">${list.map((x, i) => `<button class="${i === index ? 'on' : ''}" id="action${i}">${label(x)}</button>`).join('')}</div><button id="resetCore">Reset sample</button></div>
 <div class="grid"><div class="panel stack">
 <div class="row between"><h2>Review the plan</h2>${chip('Sandbox', 'purple')}</div>
 ${field('Label', 'Action name', a.name)}
 <div class="two">${select(
   'Intent',
   'Owner’s position',
   [
     ['yes', 'Agreed'],
     ['no', 'Refused'],
     ['maybe', 'Tentative'],
   ],
   s.intent,
 )}
 ${select(
   'Fresh',
   'Last checked',
   [
     [true, 'Current snapshot'],
     [false, 'Stale or offline'],
   ],
   s.fresh,
 )}</div>
 <div class="two">${field('Price', 'Proposed cost (£)', s.amount, 'number')}${field('Limit', 'Maximum (£)', s.limit, 'number')}</div>
 <hr><h3>Conditions</h3><p class="small">First list what really matters. Compare that with the plan’s links. Use commas between items.</p>
 ${field('Req', 'Required by you', s.requires.join(', '))}${field('Links', 'Linked in plan', s.links.join(', '))}${field('Met', 'Confirmed facts', s.met.join(', '))}
 <div class="row"><button id="repair">Align plan with requirements</button><button id="satisfy">Simulate all met</button></div>
 <div class="two">${select('A', 'Person A', reading, s.reads[0])}${select('B', 'Person B', reading, s.reads[1])}</div>
 ${field('Sources', 'Source origins · repeat names for copies', s.sources.join(', '))}${field('N', 'Independent sources needed (1–16)', s.quorum, 'number')}
 <label class="row"><input type="checkbox" id="cMeaning" ${s.meaning ? 'checked' : ''}> Wording checked against original</label>
 <label class="row"><input type="checkbox" id="cVerified" ${s.verified ? 'checked' : ''}> Assistant version reviewed</label>
 <button class="go" id="applyCore">Apply changes &amp; recheck ${icon('next')}</button>
 </div>
 <div class="stack"><div class="panel stack accent" id="coreOutcome">
 <div class="row between"><h2>${label(a)}</h2>${status(a)}</div>
 <div class="small muted" id="pending">Applied values · no external actions</div>
 <div class="row"><div class="grow"><b class="metric gold">${rep.problems.length}</b><p class="small">Open checks</p></div><div class="grow"><b class="metric">${rep.distinct}/${s.quorum}</b><p class="small">Source origins</p></div></div>
 <div class="stack tight">${rep.problems.length ? rep.problems.map((p) => `<div class="result ${p.decision}">${esc(byReason[p.reason])}${p.detail ? `<p>${esc(p.detail)}</p>` : ''}</div>`).join('') : summary(rep.result)}</div>
 <div class="row">${chip('Grant v' + s.grant, 'purple')}${chip('Withdrawn through v' + s.revoked, 'wait')}</div>
 <div class="two"><button class="violet" id="approveCore" ${rep.problems.some((x) => !['permission', 'revoked'].includes(x.reason)) || rep.result.decision === 'allow' ? 'disabled' : ''}>Grant in rehearsal</button><button class="danger" id="revokeCore">Withdraw</button></div>
 <small>Agreement and owner permission are separate. Changing the terms retires the old permission. This is a simulation only.</small>
 </div>
 <div class="panel stack"><h2>Other actions</h2>${list.map((x, i) => (i === index ? '' : `<div class="row between item"><b>${label(x)}</b>${status(x)}</div>`)).join('')}<small>The form edits a single plan. Use the preview below for shared conditions.</small></div>
 <div class="panel stack" id="impact"></div><div class="panel stack"><h2>Rehearsal tools</h2><button id="addPlan">New action</button>
 ${standalone ? '' : '<button id="toTests">Create a synthetic 4P3X IntentBench™ test</button>'}<div class="row"><button id="saveCore">Save exercise</button><button id="loadCore">Reopen</button><input type="file" id="coreFile" accept=".json" hidden></div><small>Only save fictional examples. Reopening resets approvals and freshness. A file cannot confer permission. ${STAGE < 3 ? '' : stored ? 'This device remembers withdrawal numbers against random plan IDs. No wording is stored.' : 'Persistent storage unavailable. Save the current exercise before closing.'}</small>
 </div></div></div>
 <details><summary>Change log · ${history.length} recent changes</summary><div class="stack tight">${history.map((h) => `<div class="item">${esc(h)}</div>`).join('') || 'No changes yet.'}</div></details></div>`;
    reviewText();
    const facts = Array.from(
      new Set(list.reduce((acc, o) => acc.concat(o.s.requires, o.s.links), [])),
    );
    $('impact').innerHTML = facts.length
      ? `<h2>If a fact changes</h2><p class="small">Try a missing or restored fact across the applied plans. Only actions requiring that fact can change.</p>
 <label>Condition<select id="changeFact">${options(facts)}</select></label><label>New evidence<select id="changeValue"><option value="absent">No longer confirmed</option><option value="present">Confirmed now</option></select></label>
 <div class="stack tight" id="impactRows"></div><button id="applyImpact">Apply preview in rehearsal</button>`
      : '<p>Add a condition to test its impact across actions.</p>';
    if (facts.length) {
      function project() {
        const fact = $('changeFact').value,
          up = $('changeValue').value === 'present';
        return list.map((x) => {
          const st = x.s,
            depends = st.requires.includes(fact),
            changed = depends && st.met.includes(fact) !== up;
          if (!changed)
            return {
              after: st,
              detail: depends
                ? 'Fact already in this state'
                : st.links.includes(fact)
                  ? 'Unrelated plan link · review'
                  : 'Independent · unchanged',
              changed: false,
            };
          const met = up ? st.met.concat([fact]) : st.met.filter((t) => t !== fact);
          const after = Core.transition(st, { met });
          const a = Core.analyse(st).result,
            b = Core.analyse(after).result;
          return {
            after,
            detail:
              describe(a.decision) + ' → ' + describe(b.decision) + ' · ' + byReason[b.reason],
            changed: true,
          };
        });
      }
      function paintImpact() {
        try {
          const sim = project();
          $('impactRows').innerHTML = sim
            .map(
              (x, i) =>
                `<div class="item"><b class="${x.changed ? 'gold' : ''}">${label(list[i])}</b><p>${esc(x.detail)}</p></div>`,
            )
            .join('');
          $('applyImpact').disabled = !sim.some((x) => x.changed);
        } catch (e) {
          $('applyImpact').disabled = true;
          $('impactRows').textContent = e.message;
        }
      }
      $('changeFact').onchange = $('changeValue').onchange = paintImpact;
      bind('applyImpact', () => {
        if (pending) return notify('Apply your form changes before using this preview.');
        const sim = project();
        sim.forEach((x, i) => {
          if (x.changed) {
            list[i].s = x.after;
            history.unshift(list[i].name + ' · ' + $('changeFact').value + ' · ' + x.detail);
          }
        });
        history = history.slice(0, 50);
        render();
        notify(
          'Updated ' +
            sim.filter((x) => x.changed).length +
            ' dependent action(s). No outside changes.',
        );
      });
      paintImpact();
    }

    let dirty = false;
    pending = false;
    for (const el of page.querySelectorAll(
      'input:not([type=file]), select[id^=c]:not(#changeFact):not(#changeValue)',
    ))
      el.oninput = () => {
        pending = true;
        dirty = true;
        $('pending').textContent = 'Edits pending · apply changes to update this result';
        $('approveCore').disabled = true;
      };
    list.forEach((x, i) =>
      bind('action' + i, () => {
        if (!dirty || confirm('Discard unapplied edits?')) {
          index = i;
          render();
        }
      }),
    );
    const v = (id) => $('c' + id).value.trim();
    function num(k) {
      if (!v(k)) throw Error('Complete all numeric fields.');
      return Number(v(k));
    }
    function collect() {
      const name = v('Label'),
        q = {
          intent: v('Intent'),
          fresh: v('Fresh') === 'true',
          amount: num('Price'),
          limit: num('Limit'),
          requires: csv(v('Req')),
          links: csv(v('Links')),
          met: csv(v('Met')),
          sources: csv(v('Sources')),
          quorum: num('N'),
          reads: [v('A'), v('B')],
          meaning: $('cMeaning').checked,
          verified: $('cVerified').checked,
        };
      Bench.validate({ label: name, steps: [Object.assign({}, s, q)] });
      if (list.some((o) => o !== a && o.name.toLowerCase() === name.toLowerCase()))
        throw Error('Each action needs a distinct name.');
      return { name, q };
    }
    function commit(change) {
      try {
        let next,
          name = a.name;
        if (change === 'withdraw' || change === 'grant') {
          if (change === 'grant' && STAGE >= 3) {
            readRevisions();
            if ((retired[a.id] || 0) > s.revoked) {
              render();
              return notify('A newer withdrawal was recorded. Recheck first.');
            }
          }
          next = Core.transition(s, change);
        } else {
          const r = collect();
          name = r.name;
          if (change === 'repair') r.q.links = r.q.requires.slice();
          if (change === 'satisfy') r.q.met = r.q.requires.slice();
          next = Core.transition(s, r.q);
          if (name !== a.name && s.grant) next = Core.transition(next, 'withdraw');
        }
        const keys = Object.keys(s).filter((k) => JSON.stringify(s[k]) !== JSON.stringify(next[k]));
        const before = Core.analyse(s).result.reason,
          after = Core.analyse(next).result.reason;
        history.unshift(
          name +
            ' · ' +
            change +
            ' · ' +
            before +
            ' → ' +
            after +
            ' · ' +
            (keys.join(', ') || 'no state change'),
        );
        history = history.slice(0, 50);
        a.s = next;
        a.name = name;
        render();
        $('coreOutcome').scrollIntoView({ block: 'nearest' });
        notify(
          change === 'withdraw' && dirty
            ? 'Permission withdrawn on last applied values. Edits discarded.'
            : 'Updated ' + name + ' only.',
        );
      } catch (e) {
        notify(e.message);
      }
    }
    bind('repair', () => commit('repair'));
    bind('satisfy', () => commit('satisfy'));
    bind('applyCore', () => commit('edit'));
    bind('approveCore', () => {
      if (!dirty) commit('grant');
    });
    bind('revokeCore', () => commit('withdraw'));
    bind('resetCore', () => {
      if (confirm('Replace the current rehearsal with the two example plans?')) {
        index = 0;
        list = actions();
        history = [];
        render();
      }
    });
    bind('addPlan', () =>
      dirty
        ? notify('Apply changes before adding another action.')
        : newPlan(
            'Action',
            blank({
              intent: 'maybe',
              requires: [],
              links: [],
              met: [],
              sources: [],
              reads: ['wait', 'wait'],
              amount: 0,
              limit: 0,
            }),
          ),
    );
    if (!standalone)
      bind('toTests', () => {
        if (dirty) return notify('Apply edits first.');
        // Create shape-preserving substitutes. No names, amount, origin text or condition labels.
        const mask = clone(s),
          labels = new Map(),
          ids = new Map();
        function anon(m, p, x) {
          if (!m.has(x)) m.set(x, p + (m.size + 1));
          return m.get(x);
        }
        for (const k of ['requires', 'met', 'links'])
          mask[k] = s[k].map((x) => anon(labels, 'condition', x));
        mask.sources = s.sources.map((x) => anon(ids, 'source', x));
        mask.amount = s.amount > s.limit ? 101 : s.amount === s.limit ? 100 : 99;
        mask.limit = 100;
        mask.revoked = s.revoked ? 1 : 0;
        mask.grant = s.grant ? (s.grant > s.revoked ? 2 : 1) : 0;
        Lab.bring({ label: 'Fictional task', steps: [mask] }, [], 'Review this boundary');
      });
    bind('saveCore', () =>
      dirty
        ? notify('Apply edits first.')
        : save('4P3X-IntentCore-exercise.json', JSON.stringify({ version: 1, list })),
    );
    bind('loadCore', () => $('coreFile').click());
    $('coreFile').onchange = () =>
      readFile(
        $('coreFile'),
        (txt) => {
          const o = parseSafe(txt);
          if (
            !o ||
            o.version !== 1 ||
            !Array.isArray(o.list) ||
            !o.list.length ||
            o.list.length > 8
          )
            throw Error('Invalid exercise.');
          readRevisions();
          const plans = o.list.map((x) => {
            Bench.validate({ label: x.name, steps: [x.s] });
            if (x.id !== undefined && !isID(x.id)) throw Error('Invalid plan ID.');
            const id = x.id || newID(),
              revoked = Math.max(x.s.revoked, retired[id] || 0);
            return {
              name: x.name,
              id,
              s: Object.assign({}, x.s, { grant: 0, revoked, fresh: false, verified: false }),
            };
          });
          if (new Set(plans.map((x) => x.id)).size !== plans.length)
            throw Error('Duplicate plan IDs.');
          if (new Set(plans.map((x) => x.name.toLowerCase())).size !== plans.length)
            throw Error('Duplicate names.');
          if (confirm('Replace the rehearsal? Loaded data needs a fresh review.')) {
            list = plans;
            index = 0;
            history = [];
            render();
          }
        },
        250000,
      );
  }
  function newPlan(name, s) {
    if (pending) return notify('Apply your 4P3X IntentCore™ edits first.');
    if (list.length >= 8) return notify('Rehearsal full. Save and reset before adding more.');
    let title = name,
      i = 1;
    while (list.some((x) => x.name.toLowerCase() === title.toLowerCase())) title = name + ' ' + ++i;
    Core.analyse(s);
    list.push({ name: title, s });
    index = list.length - 1;
    render();
    showProject(1);
    return true;
  }
  render();
  return { newPlan };
})();

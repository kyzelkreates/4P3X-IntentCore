// 4P3X AI™ · Kyzel Kreates™ · SPDX-License-Identifier: MIT
// Community wording heuristics. No service, private vocabulary or production policy import.
// Local phrase detector. All readings are suggestions. No translation service or LLM.
(function (root) {
  const rules = [
    [
      'refusal',
      'Refusal or exclusion',
      /\b(?:no|nope|nah|never|cannot|not|[a-z]+n['’]t|without|refuse[ds]?|declin(?:e[ds]?|ing)|reject(?:ed)?|nunca|sin|jamais|pas|sans|aucun|refus)\b/gi,
    ],
    [
      'condition',
      'Condition',
      /\b(?:only if|if|unless|provided(?: that)?|subject to|as long as|once|depending on|depends on|on condition that|until|assuming|si|a menos que|hasta que|sauf si|tant que|à condition que)\b/gi,
    ],
    [
      'maybe',
      'Tentative wording',
      /\b(?:may|might|could|perhaps|possibly|probably|hopefully|maybe|provisional(?:ly)?|tentative(?:ly)?|try|aim|expect to|not sure|should be able|podría|tal vez|quizás|posiblemente|peut-être|pourrais|probablement)\b/gi,
    ],
    [
      'promise',
      'Commitment wording',
      /\b(?:will|[a-z]+['’]ll|definitely|guarantee|agreed|confirmed|promise|booked|i agree|we agree|count me in|yes|aye|confirmo|confirmado|prometo|je confirme|promets|garanti)\b/gi,
    ],
    [
      'scope',
      'Scope or limit',
      /\b(?:only|just|separate(?:ly)?|except|exclud(?:es?|ing|ed)|includ(?:es?|ed)|at most|up to|less than|more than|under|over|per|each|including|solo|solamente|aparte|seulement|uniquement|sauf|compris)\b/gi,
    ],
    [
      'request',
      'Request',
      /\b(?:can you|can we|could you|would you|please|confirm whether|do you|puedes|pourriez-vous|(?:what|how|when|where|why|who) (?:do|does|did|can|could|should|will|would|is|are|needs?|has|have)|any chance|pls|plz)\b|\?/gi,
    ],
    [
      'permission',
      'Permission wording',
      /\b(?:authori[sz]e[ds]?|permit(?:ted)?|approv(?:e[ds]?|al)|permission|go ahead|consent(?:ed)?|allow(?:ed)?|withdr(?:aw(?:n|ing)?|ew)|revok(?:e[ds]?|ing)|cancel(?:led|ed|ling|ing)?|autorizo|autorise|annule)\b/gi,
    ],
  ];
  const dayList = [
    'monday lunes lundi',
    'tuesday martes mardi',
    'wednesday miércoles mercredi',
    'thursday jueves jeudi',
    'friday viernes vendredi',
    'saturday sábado samedi',
    'sunday domingo dimanche',
    'today hoy aujourd’hui',
    'tomorrow mañana demain',
    'yesterday ayer hier',
  ];
  const dayRE = new RegExp(
    '(?:^|[^a-zà-ÿ])(' + dayList.join(' ').split(' ').join('|') + ')(?=$|[^a-zà-ÿ])',
    'gi',
  );
  const risk = /[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/;
  const uniq = (x) => Array.from(new Set(x));
  function scan(raw) {
    if (typeof raw !== 'string' || raw.length > 12000 || !raw.trim())
      throw Error('Use 1–12,000 characters of plain text.');
    const text = raw.normalize('NFKC').replace(/\s+/g, ' ').trim(),
      hints = [];
    for (const [key, title, re] of rules) {
      const matches = text.match(re) || [];
      if (matches.length) hints.push({ key, title, hits: matches });
    }
    const amounts = (
      text.match(
        /(?:[£€$]\s*)?\d+(?:[.,:/-]\d+)*(?:\s?(?:am|pm|%|pounds?|euros?|dollars?|gbp|usd|eur)\b|%)?/gi,
      ) || []
    ).map((x) => x.toLowerCase().replace(/\s/g, ''));
    const days = (text.toLowerCase().match(dayRE) || []).map(
      (x) =>
        dayList
          .find((d) => d.split(' ').includes(x.trim().replace(/^[^a-zà-ÿ]/, '')))
          .split(' ')[0],
    );
    const keys = hints.map((h) => h.key),
      has = (k) => keys.includes(k);
    const clauses = text.split(/(?:[.!?;]\s+|\s+[—–]\s+)/).filter(Boolean);
    const evidence = clauses.filter(
      (c) => rules.some((r) => c.match(r[2])) || c.match(dayRE) || /\d/.test(c),
    );
    const cond = clauses.find((c) => c.match(rules[1][2])) || '';
    const possible = [];
    if (has('request')) possible.push('This could be a request for information or action.');
    if (has('refusal')) possible.push('Part or all of the request may be excluded.');
    if (has('maybe')) possible.push('This may be a possibility rather than a promise.');
    if (has('condition')) possible.push('An action could depend on a condition.');
    if (has('promise')) possible.push('There is commitment wording. Check who is speaking.');
    if (has('scope')) possible.push('Check which items are covered by the limit.');
    if (has('permission'))
      possible.push('Permission is mentioned. That alone gives the app no authority.');
    if (!possible.length)
      possible.push('No reliable commitment found. Check the original with the sender.');
    const prompts = [];
    if (days.length || clockOrDate.test(text))
      prompts.push('Which calendar date and time does this mean?');
    if (amounts.length && moneyCue.test(text)) prompts.push('What is included in each figure?');
    if (has('request')) prompts.push('What answer or next step is being requested?');
    if (unclearActor.test(text)) prompts.push('Which person does each pronoun refer to?');
    if (cond) prompts.push('Who will confirm the condition, and by when?');
    if (has('refusal') || has('scope')) prompts.push('What stays outside the agreement?');
    prompts.push('Who is expected to act?');
    return {
      text,
      amounts,
      days,
      hints,
      keys,
      cond,
      evidence,
      possible,
      prompts,
      hidden: risk.test(raw),
    };
  }
  function wording(a, b, x, y) {
    const warnings = [];
    if (x.hidden || y.hidden) warnings.push('Hidden formatting found. Check both originals.');
    if (!same(x.amounts, y.amounts)) warnings.push('Numbers, dates, times or currencies differ.');
    if (!same(x.days, y.days)) warnings.push('Day references differ.');
    for (const [k, title] of rules) {
      const counts = [x, y].map((z) => {
        let a = z.hints.find((t) => t.key === k);
        return a ? a.hits.length : 0;
      });
      if (counts[0] !== counts[1])
        warnings.push(title + ' · ' + counts[0] + ' → ' + counts[1] + ' cues.');
    }
    const scopes = (z) =>
      z.hints
        .filter((h) => h.key === 'scope')
        .map((h) => h.hits.join(' ').toLowerCase())
        .join('');
    if (scopes(x) !== scopes(y))
      warnings.push('Scope wording changed. Recheck limits and exclusions.');
    if (x.cond.toLowerCase() !== y.cond.toLowerCase() && (x.cond || y.cond))
      warnings.push('Condition wording changed. Check timing and scope.');
    if (a.trim() !== b.trim())
      warnings.push('Text differs. Verify names, roles, units and meaning manually.');
    return uniq(warnings);
  }
  // Additional checks below are local lexical comparisons, never a grant of authority.
  const moneyCue =
    /[£€$]|\b(?:pay[s]?|paid|owe[s]?|lend|bill|costs?|funds?|amount|pounds?|euros?|dollars?|gbp|eur|usd|invoice|budget|price|refund|charge|transfer|borrow|deposit)\b/i;
  const unclearActor = /\b(?:he|she|him|her|they|them|their|his|someone|somebody)\b/i;
  const clockOrDate =
    /\b(?:today|tomorrow|tonight|noon|midnight|weekend|next (?:month|week)|yesterday|(?:\d{1,2}:\d{2}\s*(?:am|pm)?|(?:at|by|after|before) \d{1,2}\.\d{2}|\d{1,2}\s*(?:am|pm))|\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|(?:january|february|march|april|june|july|august|september|october|november|december))\b/i;

  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const fold = (s) =>
    s
      .toLowerCase()
      .replace(/[’‘]/g, "'")
      .replace(/\bwon't\b/g, 'will not')
      .replace(/\bcan't\b|\bcannot\b/g, 'can not')
      .replace(/n't\b/g, ' not')
      .replace(/'ll\b/g, ' will')
      .replace(/\b(?:dont|cant|wont|isnt|shouldnt|couldnt|wouldnt|didnt)\b/g, 'not');
  const denial = /\b(?:no|not|never|without|none|nunca|jamais|sans|pas|sin|nah|nope)\b/;
  const positive =
    /^(?:approv(?:e[ds]?|al)|authori[sz]e[ds]?|consent(?:ed)?|allow(?:ed)?|permi(?:t|tted|ssion)|proceed|goahead|accept(?:ed)?|yes|aye|agree[ds]?|confirmed|book(?:ed)?|autorizo|autorise)$/;
  const negative =
    /^(?:declin(?:e[ds]?|ing)|reject(?:ed)?|cancell?(?:ed|ing)?|revok(?:e[ds]?|ing)|withdraw(?:n|ing)?|withdrew|refus(?:e[ds]?)?|stop|forbid|deny|annule|no|nope|nah)$/;
  const pay =
    /^(?:pays?|paid|owes?|owed|lends?|lent|repa(?:y|ys|id)|refund(?:s|ed)?|transfers?|transferred|sends?|sent|gives?|gave)$/;
  const collect = /^(?:charge[ds]?|bill(?:s|ed)?|borrow(?:s|ed)?|receiv(?:e[ds]?))$/;
  const action =
    /^(?:collect|deliver|pick|call|meet|buy|sell|arrive|attend|bring|visit|repair|finish|leave|confirm|sign|post|share|work|do|come|complete|book|cancel|approve|decide|agree|take|go|drive|order|upload|send|provide|organise|organize|handle|start|contact|fetch|drop|join|paint|help|wait|return|ask|run|publish|release|turn|make|include|exclude)(?:s|ed)?$/;
  const skip =
    /^(?:will|can|would|might|may|must|should|could|shall|do|does|did|has|have|had|not|never|just|only|to|be|is|are|was|were|also|please|probably|definitely|still|already|now|then|going|able|cannot|need|needs|happy|agreed|really|possibly|actually|later|must|won|shall|stop)$/;
  const blocked =
    /^(?:no|none|yes|so|it|this|that|a|an|the|us[d]|gbp|eur|in|on|of|from|for|with|who|what|why|how|which|if|when|where|then|and|but|or|before|after|by|at|per|next|each|only|your|my|our|their|one|all|any|as|via|today|tonight|tomorrow|yesterday|back|out|up|down|into|later|until|am|pm|pounds?|euros?|dollars?|full|more|less|over|under|noon|morning|afternoon|evening|now|daily|weekly|monthly|twice|every|half|soon|cash|deposit|rent|invoice|back|exactly|about|again|today|late|early|yet|fine|fee|total|amount|cost|unless|some|money|[a-z]*day)$/;
  function actor(t) {
    if (
      !t ||
      t.length > 38 ||
      !/^[a-zà-ÿ]/.test(t) ||
      blocked.test(t) ||
      skip.test(t) ||
      pay.test(t) ||
      action.test(t) ||
      collect.test(t)
    )
      return '';
    return { __proto__: null, me: 'i', us: 'we', him: 'he', her: 'she', them: 'they' }[t] || t;
  }
  function events(text) {
    const payments = [],
      people = [],
      signs = [],
      negates = [],
      strength = [];
    for (const clause of text
      .replace(/\bgo ahead\b/g, 'goahead')
      .split(/[!?;\n]|[.,](?!\d)|\b(?:but|however|and then)\b/)) {
      const t = clause.match(/[a-zà-ÿ]+(?:['-][a-zà-ÿ]+)*|[£€$]?\d+(?:[.,]\d+)*/g) || [];
      const who = (i) => actor(t[i]);
      for (let i = 0; i < t.length; i++) {
        const v = t[i],
          before = t.slice(Math.max(i - 4, 0), i).join(' '),
          neg = denial.test(before);
        if (denial.test(v))
          negates.push(
            t
              .slice(i + 1, i + 6)
              .filter((k) => !skip.test(k))
              .join(' ') || '–',
          );
        if (positive.test(v) || negative.test(v)) {
          const status = positive.test(v) ? 'permit' : 'decline';
          signs.push(neg ? 'not ' + status : status);
        }
        if (
          /^(?:will|definitely|confirmed|booked|promise|guarantee|agreed|agree|accept|yes|certainly|aye|absolutely|sure|count)$/.test(
            v,
          ) &&
          !neg &&
          t[i + 1] !== 'not'
        )
          strength.push(v);
        const reversed = collect.test(v);
        if ((!action.test(v) && !pay.test(v) && !reversed) || (v === 'do' && skip.test(t[i + 1])))
          continue;
        let j = i - 1;
        while (j >= 0 && j >= i - 8 && skip.test(t[j])) j--;
        let from = who(j),
          to = who(i + 1);
        const end = Math.min(i + 8, t.length);
        for (let k = i + 1; k < end; k++) {
          if (
            /^(?:and|then|but|if|unless|when)$/.test(t[k]) ||
            pay.test(t[k]) ||
            collect.test(t[k])
          )
            break;
          if (t[k] === 'to' || t[k] === 'from' || t[k] === 'by') {
            if (who(k + 1)) {
              if (t[k] === 'to' || (reversed && t[k] === 'from')) to = who(k + 1);
              else if (
                t[k] === 'by' &&
                /^(?:paid|sent|given|received|delivered|collected|approved|transferred|refunded)$/.test(
                  v,
                )
              ) {
                to = from;
                from = who(k + 1);
              } else if (t[k] === 'from') from = who(k + 1);
            }
            k++;
          }
        }
        if (reversed) [from, to] = [to, from];
        if (!from && !to) continue;
        if (
          (reversed || pay.test(v)) &&
          (moneyCue.test(clause) || !/^(?:send|sent|sends|give|gives|gave|receive[ds]?)$/.test(v))
        ) {
          payments.push({ from, to });
        } else people.push({ from, to });
      }
      if (!t.some((w) => pay.test(w) || collect.test(w)) && moneyCue.test(clause)) {
        const f = t.indexOf('from'),
          z = t.indexOf('to');
        if (f >= 0 && z >= 0 && who(f + 1) && who(z + 1))
          payments.push({ from: who(f + 1), to: who(z + 1) });
      }
    }
    return { payments, people, signs, negates, strength };
  }
  const showActor = (a) => (a === 'i' ? 'I' : a ? a[0].toUpperCase() + a.slice(1) : '?');
  const view = (r) => showActor(r.from) + ' → ' + showActor(r.to);
  const dates =
    /\b(?:(?:before|after|by|on|from|until|at|this|next|last|within|in|since|no later than)\s+)?(?:mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?|today|yesterday|tomorrow|tonight|tmr(?:w)?|noon|midnight|weekend|(?:next|this|last)\s+(?:week|month|year)|(?:morning|afternoon|evening)|\d{1,4}[\/-]\d{1,2}(?:[\/-]\d{2,4})?|\d{1,2}\.\d{1,2}\.\d{2,4}|\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?:\s+\d{4})?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?|\d+\s+(?:minutes?|hours?|days?|weeks?|months?|years?)|\d{1,2}(?::[0-5]\d(?:\s*[ap]\.?m\.?)?|\s*[ap]\.?m\.?|\.[0-5]\d\s*[ap]\.?m\.?|\s*o'clock)|(?:half(?: past)?|quarter (?:to|past))\s+\w+|(?:gmt|bst|utc)|(?:by|after|at|before)\s+\d{1,2})\b/g;
  function describeText(s) {
    const input = fold(s.text),
      e = events(input);
    // A short fraction can be a score. Keep the source numbers for comparison.
    const isScore = /\b(?:rating|score|originality|rated|marks|scored|stars|points)\b/.test(input);
    const scored = isScore ? input.replace(/\b\d{1,2}\/(?:5|10|100)\b(?!\/\d)/g, 'score') : input;
    const calendar = scored.replace(
      dayRE,
      (chunk, day) =>
        chunk.slice(0, -day.length) + dayList.find((d) => d.split(' ').includes(day)).split(' ')[0],
    );
    const times = (calendar.match(dates) || []).map((t) =>
      t.replace(
        /\b(?:mon|tues?|wed|thu(?:rs?)?|fri|sat|sun)\b/g,
        (u) => dayList.find((d) => d.startsWith(u)).split(' ')[0],
      ),
    );
    const prices =
      input.match(
        /[£€$]\s*\d+(?:[.,]\d+)*\s*[km]?\b|\b\d+(?:[.,]\d+)*\s*(?:pounds?|quid|euros?|dollars?|gbp|usd|eur|pence)\b|\b(?:gbp|eur|usd)\s*\d+(?:[.,]\d+)*/g,
      ) || [];
    const conditions = (
      input.match(
        /\b(?:only if|if|unless|provided(?: that)?|subject to|as long as|once|depending on|depends on|on condition that|until|assuming|si|a menos que|hasta que|sauf si|tant que|à condition que)\b[^,;.?!]{0,300}/g,
      ) || []
    ).map((t) => t.trim());
    const scope =
      input.match(
        /\b(?:including|includes?|excluded?|excludes|excluding|except|only|separate(?:ly)?|at most|up to|less than|no more than|more than|at least|minimum|maximum|under|over|before|after|per|each|both|all|plus|minus|extra)\b|[<>]=?/g,
      ) || [];
    const units =
      input.match(
        /\b(?:(?:per|each|every|a|an)\s+(?:working\s+)?(?:minute|hour|day|night|week|fortnight|month|quarter|year|mile|metre|job|person|unit|room|item|visit|session)|(?:hourly|daily|weekly|fortnightly|monthly|annually|yearly|gross|net|vat|tax|one.off|recurring)|thousand|million|billion)\b|\/(?:hr|h|hour|day|week|wk|year|month|mo|person|item|unit|mile)\b|\b\d+\s*(?:km|kg|mm|miles?|metres?|litres?|hours?|minutes?|days?|weeks?|months?|years?)\b/g,
      ) || [];
    const opposites =
      input.match(
        /\b(?:buy|sell|start|stop|arrive|leave|depart|open|close|add|remove|lend|borrow|increase|decrease|raise|lower|keep|delete|pick up|drop off|give|take|accept|reject|pause|resume)(?:s|d|ed|ing)?\b/g,
      ) || [];
    const roles = uniq(e.payments.map(view)).slice(0, 3),
      names = uniq(
        e.people
          .map((r) => r.from)
          .filter(Boolean)
          .map(showActor),
      ).slice(0, 4);
    const facts = [],
      warnings = [];
    if (scored !== input) facts.push('Possible rating · confirm the scale.');
    if (roles.length) facts.push('Possible payment direction · ' + roles.join(', '));
    if (names.length) facts.push('Possible actor · ' + names.join(', '));
    if (prices.length)
      facts.push(
        'Money mentioned · ' +
          prices
            .slice(0, 5)
            .map((x) => x.trim())
            .join(', '),
      );
    if (times.length) facts.push('Date or time wording · ' + times.slice(0, 6).join(', '));
    if (conditions.length) facts.push('Check the condition · ' + conditions[0].slice(0, 110));
    if (e.signs.length) facts.push('Check any approval or refusal in the original wording.');
    if (unclearActor.test(input))
      warnings.push('A pronoun may refer to more than one person. Check who is meant.');
    if (/\b(?:today|tonight|tomorrow|tmrw?|yesterday|this|next|last)\b/.test(input) && times.length)
      warnings.push(
        'A relative date depends on when the message was written. Confirm a calendar date.',
      );
    if (/\b(?:will|can|did|does|would)\s+(?:i|you|we|they)\b/.test(input) && e.strength.length)
      warnings.push('A question containing “will” may be asking rather than promising.');
    if (s.keys.includes('maybe') && e.strength.length)
      warnings.push('Tentative and firm words appear together. Confirm the intended commitment.');
    if (/\b(?:not|no|never)\s+(?:not|never|without)\b/.test(input))
      warnings.push('Double negative. Ask for a positive statement of what is meant.');
    if (
      /\b(?:half|quarter|by|at|before|after)\s+(?:(?:past|to)\s+)?\d{1,2}\b(?![:.]\d|\s*(?:am|pm))/.test(
        input,
      )
    )
      warnings.push('The time may need an explicit morning or evening marker.');
    for (const m of input.matchAll(/\b(\d{1,2})([./-])(\d{1,2})\2(\d{2,4})\b/g)) {
      const d = +m[1],
        mo = +m[3],
        y = m[4].length === 2 ? 2000 + Number(m[4]) : Number(m[4]);
      const dt = new Date(Date.UTC(y, mo - 1, d));
      if (dt.getUTCDate() !== d || dt.getUTCMonth() + 1 !== mo)
        warnings.push('Invalid UK calendar date. Check day, month and year.');
      else if (d <= 12 && d !== mo)
        warnings.push(
          'Ambiguous numeric date. UK day/month order suggests ' +
            d +
            ' ' +
            'January February March April May June July August September October November December'.split(
              ' ',
            )[mo - 1] +
            '. Confirm it in words.',
        );
      if (m[4].length === 2) warnings.push('Check the full four-digit year.');
      if (warnings.length > 10) break;
    }
    if (
      /\b(?:(?:2[4-9]|[3-9]\d):\d\d|\d{1,2}:[6-9]\d|(?:1[3-9]|[2-9]\d|0)(?::\d\d)?\s*(?:am|pm))\b/.test(
        input,
      )
    )
      warnings.push('Invalid clock time. Ask for the exact time.');
    return {
      input,
      e,
      times,
      units,
      opposites,
      prices: prices.map((x) => x.replace(/\s/g, '')),
      conditions,
      scope,
      facts,
      warnings: uniq(warnings),
    };
  }
  function audit(a, b = '', mode = 'rewrite') {
    const x = scan(a),
      p = describeText(x),
      reply = mode === 'reply',
      critical = [],
      warnings = p.warnings.slice();
    const facts = p.facts.slice();
    if (x.hidden) critical.push('Hidden formatting found. Check the original.');
    if (b !== '' && b != null) {
      const y = scan(b),
        q = describeText(y);
      if (y.hidden) critical.push('Hidden formatting found. Check the second text.');
      if (!reply) warnings.push(...wording(a, b, x, y));
      warnings.push(...q.warnings);
      if (a.trim() !== b.trim()) {
        const both = (u, v) => !reply || (u.length && v.length);
        const shift = (u, v) => both(u, v) && !same(u, v);
        const X = p.e,
          Y = q.e;
        if (shift(X.signs, Y.signs) || (!X.signs.length && Y.signs.length && reply))
          critical.push(
            'Permission or decision changed. Check approval, cancellation and refusal.',
          );
        if (
          shift(X.negates, Y.negates) ||
          (reply &&
            X.negates.length !== Y.negates.length &&
            (X.signs.length || Y.signs.length || X.strength.length || Y.strength.length))
        )
          critical.push('Negation changed or moved. Check what is refused.');
        if (
          (!X.strength.length && Y.strength.length) ||
          (!reply && X.strength.length && !Y.strength.length) ||
          (x.keys.includes('maybe') && !y.keys.includes('maybe') && Y.strength.length)
        )
          critical.push('Commitment changed. Check whether a possibility became a promise.');
        if (
          shift(p.conditions, q.conditions) ||
          (reply && p.conditions.length && !q.conditions.length && Y.strength.length)
        )
          critical.push('Condition wording changed. Confirm every prerequisite.');
        if (shift(p.scope, q.scope))
          critical.push('Scope or limit changed. Check inclusions, exclusions and ceilings.');
        if (shift(p.units, q.units))
          critical.push(
            'Unit or rate changed. Check how often, how much and what each price covers.',
          );
        if (p.opposites.length && q.opposites.length && !same(p.opposites, q.opposites))
          critical.push('Action wording changed. Check whether the requested action was reversed.');
        if (
          shift(p.times, q.times) ||
          (!p.times.length && !q.times.length && shift(x.days, y.days))
        )
          critical.push(
            'Date or time changed. Check deadlines and whether a time moved before or after the limit.',
          );
        if (
          shift(p.prices, q.prices) ||
          (reply && !p.prices.length && q.prices.length) ||
          (shift(x.amounts, y.amounts) && (moneyCue.test(p.input) || moneyCue.test(q.input)))
        )
          critical.push(
            'Amount, currency or associated figure changed. Check the original price and units.',
          );
        else if (shift(x.amounts, y.amounts))
          critical.push('Numbers or units changed. Check quantities and dates.');
        const swap = (t) =>
          reply ? { __proto__: null, i: 'you', we: 'you', you: 'i' }[t] || t : t;
        for (const key of ['payments', 'people']) {
          const left = X[key],
            right = Y[key];
          const changed =
            left.some((r, i) => {
              const s = right[i];
              if (!s) return !reply;
              return ['from', 'to'].some((k) => both(r[k], s[k]) && r[k] !== swap(s[k]));
            }) ||
            (!reply && right.length !== left.length);
          if (changed)
            critical.push(
              key === 'payments'
                ? 'Payment direction or participant changed. Check who pays whom.'
                : 'Actor or recipient changed. Check who does what and for whom.',
            );
        }
        if (reply && !critical.length)
          warnings.push(
            'Check the reply against your own intention. The speaker may have changed.',
          );
      }
    }
    const confidence = critical.length
      ? 'Review required'
      : warnings.length
        ? 'Ambiguous or changed wording'
        : facts.length
          ? 'Partial clues only'
          : 'Limited evidence';
    return { warnings: uniq(warnings), critical: uniq(critical), facts, confidence };
  }
  function facts(text) {
    return describeText(scan(text)).facts;
  }
  function compare(a, b) {
    const r = audit(a, b);
    return uniq(r.critical.concat(r.warnings));
  }
  root.Language = Object.freeze({ scan, compare, audit, facts });
})(typeof globalThis === 'object' ? globalThis : window);

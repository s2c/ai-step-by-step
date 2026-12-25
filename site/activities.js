'use strict';

// Building blocks for the lesson steps. Each step is an async function that calls these in order.
// Text from the learner or from AI is always added as text, never as HTML.

function make(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (name === 'value' || typeof value !== 'string') node[name] = value;
    else node.setAttribute(name, value);
  }
  node.append(...children.flat(Infinity).filter(child => child || child === 0));
  return node;
}
const svg = name => {
  const holder = document.createElement('span');
  holder.innerHTML = icon(name);
  return holder.firstChild;
};
// Instructions differ on a phone and on a computer with a mouse. A kitchen tap stays a tap.
const byTouch = matchMedia('(pointer: coarse)').matches;
const forDevice = text => byTouch ? text : text.replace(/\bTap\b/g, 'Click').replace(/\b(then|you|and|to) tap\b/g, '$1 click');
// Course text may mark words as **bold**.
const rich = text => typeof text === 'string'
  ? forDevice(text).split('**').map((part, i) => i % 2 ? make('b', {}, part) : part) : [text];
const speakOrType = byTouch ? 'Type, or tap the mic on your keyboard and speak' : 'Type here';
const para = text => make('p', {}, rich(text));
const away = (url, label) => make('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, `${label} `, svg('open'));
const money = amount => '₹' + amount.toLocaleString('en-IN');
const countWords = text => text.split(/\s+/).filter(part => /[\p{L}\p{N}]/u.test(part)).length;
const wholeNumber = text => {
  const digits = text.replace(/[₹,\s]/g, '');
  return /^\d{1,9}$/.test(digits) ? Number(digits) : null;
};
const fold = (summary, ...content) => make('details', {}, make('summary', {}, summary), content);
const tags = {
  guess: ['help', 'Your guess'], ai: ['star', 'Live AI'], look: ['search', 'Look inside'],
  words: ['edit', 'In your words'], turn: ['right', 'Your turn'], real: ['phone', 'Real tool']
};
const tag = name => make('p', { class: `tag ${name}` }, svg(tags[name][0]), tags[name][1]);
// AI often leaves an empty line between list items, which makes a reply twice as long on a phone.
const tidy = text => text.replace(/\n\s*\n(?=\s*(?:\d+[.)]|[-•–]))/g, '\n');
const bubble = (role, text) => make('div', { class: `bubble ${role === 'user' ? 'you' : 'ai'}` },
  make('b', {}, role === 'user' ? 'You' : 'AI'), make('p', {}, role === 'user' ? text : tidy(text)));
const bubbles = thread => thread.map(message => bubble(message.role, message.text));
const goalList = goals => make('ul', { class: 'goals' }, goals.map(([text, done]) =>
  make('li', { class: done ? 'met' : '' }, make('i', {}, done ? svg('tick') : ''), make('span', {}, text, done ? make('span', { class: 'quiet' }, ' (done)') : ''))));
const transcript = thread => thread.map(m => `${m.role === 'user' ? 'He wrote' : 'AI replied'}: ${m.text}`).join('\n');
// The marking request is limited by size, so long transcripts are shortened from the end.
function clip(text, max = 4000) {
  const size = value => new TextEncoder().encode(JSON.stringify(value)).length;
  while (size(text) > max) text = text.slice(0, -150);
  return text;
}
// Keeps the newest part of a long chat, always starting with one of his messages.
function recent(thread) {
  const size = messages => new TextEncoder().encode(JSON.stringify(messages)).length;
  let messages = thread.slice(-10);
  while (messages.length && size(messages) > 5500) messages = messages.slice(2);
  return messages;
}
function copier(read, label = 'Copy') {
  const status = make('small', { role: 'status' });
  const button = make('button', { type: 'button', class: 'copy secondary' }, svg('copy'), ` ${label}`);
  button.onclick = async () => {
    const text = read().trim();
    if (!text) {
      status.textContent = 'There is nothing to copy yet.';
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      button.replaceChildren(svg('tick'), ' Copied');
      status.textContent = byTouch ? 'Touch and hold where you want it, then tap Paste.' : 'Click where you want it, then press Ctrl and V together.';
    } catch {
      status.textContent = `This browser cannot copy. ${byTouch ? 'Touch and hold' : 'Drag the mouse across'} the text to select it instead.`;
    }
  };
  return make('div', { class: 'copier' }, button, status);
}

// Practice work stays in this browser. trail: what he did in each step. keep: results used by later steps.
const emptyWork = () => ({ version: 3, trail: {}, keep: {} });
let work = emptyWork();
let workTimer;
let shot;
const workName = () => `work.${learner.name.toLowerCase()}`;
function loadWork() {
  try {
    const saved = JSON.parse(getPref(workName()));
    work = saved?.version === 3 ? saved : emptyWork();
  } catch { work = emptyWork(); }
}
function saveWork() {
  clearTimeout(workTimer);
  if (learner) setPref(workName(), JSON.stringify(work));
}
function saveSoon() {
  clearTimeout(workTimer);
  workTimer = setTimeout(saveWork, 500);
}
function clearWork() {
  clearTimeout(workTimer);
  if (learner) setPref(workName(), null);
  work = emptyWork();
  shot = undefined;
}

const customers = [
  { name: 'Mehta Stores', owes: 12000, paid: 4500, daysLate: 12, note: 'Usually pays after a reminder.' },
  { name: 'Asha Tailors', owes: 6800, paid: 6800, daysLate: 0, note: 'Paid in full yesterday.' },
  { name: 'Khan Traders', owes: 85000, paid: 0, daysLate: 41, note: 'Says two boxes arrived damaged.' }
];
const customerBill = c => `Bill ${money(c.owes)}, paid ${money(c.paid)}, ${c.daysLate ? `${c.daysLate} days late` : 'not late'}`;
const customerLine = c => `${customerBill(c)}. Note: ${c.note}`;
const customerList = list => make('ul', { class: 'customers' }, list.map(c => make('li', {}, make('b', {}, c.name), make('span', {}, customerBill(c)), make('small', {}, `Note: ${c.note}`))));
const customerText = list => list.map(c => `${c.name}. ${customerLine(c)}`).join('\n');

function traceText(run) {
  return run.trace.map(e => ({
    read_list: 'AI read the list',
    calculator: `AI used the calculator: ${e.detail}`,
    send_message: `AI ${e.waiting ? 'prepared' : 'sent without asking'} a message to ${e.to}: ${e.detail}`,
    ask_owner: `AI stopped and asked the owner about ${e.to}: ${e.detail}`
  })[e.tool] || `AI tried ${e.tool}`).join('\n');
}
function traceList(run) {
  const row = (name, title, detail, kind = '') => make('li', { class: kind }, svg(name), make('div', {}, make('b', {}, title), detail ? make('p', {}, detail) : ''));
  return make('div', {}, make('ol', { class: 'trace' }, run.trace.map(e => {
    if (e.tool === 'read_list') return row('grid', 'Read the list');
    if (e.tool === 'calculator') return row('calc', 'Used the calculator', commas(e.detail));
    if (e.tool === 'send_message') return row('letter', e.waiting ? `Wrote to ${e.to}. Waiting for you` : `Sent to ${e.to} without asking`, e.detail, e.waiting ? 'wait' : 'sent');
    if (e.tool === 'ask_owner') return row('help', `Stopped to ask you about ${e.to}`, e.detail, 'wait');
    return row('help', 'Tried something it cannot do');
  })), run.summary ? make('p', { class: 'summary' }, make('b', {}, 'AI’s own summary: '), run.summary) : '');
}

const samePiece = (a, b) => a.toLowerCase() === b.toLowerCase();
const share = percent => percent >= 99.5 ? 'over 99%' : percent < 1 ? 'under 1%' : `${Math.round(percent)}%`;
const matches = (entry, word) => samePiece(entry.word, word) || (entry.part && word.toLowerCase().startsWith(entry.word.toLowerCase()));
const marks = { ',': 'comma', '.': 'full stop', '?': 'question mark', '!': 'exclamation mark', ':': 'colon', ';': 'semicolon', '-': 'dash', '–': 'dash', '—': 'dash', '…': 'dots', '...': 'dots', '(': 'bracket', '"': 'quotation mark', '“': 'quotation mark' };
const readable = word => Object.hasOwn(marks, word) ? `${marks[word]} (${word})` : word;
function oddsRow(entry, mine, pick) {
  const bar = make('i');
  bar.style.width = `${Math.max(2, Math.min(100, entry.percent))}%`;
  const content = [make('span', { class: 'word' }, readable(entry.word) + (entry.part ? '…' : '')), make('span', { class: 'bar' }, bar), make('span', { class: 'share' }, share(entry.percent))];
  return pick ? make('button', { type: 'button', class: 'odds', onclick: pick, 'aria-label': `${readable(entry.word)}, ${share(entry.percent)}` }, content)
    : make('div', { class: `odds${mine ? ' mine' : ''}` }, content);
}

const grouped = digits => BigInt(digits).toLocaleString('en-IN');
const commas = text => text.replace(/\d{1,3}(?:,\d{2,3})+|\d{4,}/g, digits => grouped(digits.replaceAll(',', '')));
function sumResult({ a, b, answer }) {
  const exact = String(BigInt(a) * BigInt(b));
  const written = answer.replace(/[,\s]/g, '').replace(/^0+(?=\d)/, '');
  const right = written === exact;
  const isNumber = /^\d{1,24}$/.test(written);
  const shown = isNumber ? grouped(written) : answer;
  const truth = grouped(exact);
  const aligned = isNumber && shown.length === truth.length;
  return { right, node: make('div', { class: `sum ${right ? 'right' : 'wrong'}` },
    make('b', {}, `${grouped(a)} × ${grouped(b)}`),
    make('dl', {},
      make('dt', {}, 'AI wrote'),
      make('dd', {}, [...shown].map((c, i) => right || (aligned && c === truth[i]) ? c : make('mark', {}, c))),
      make('dt', {}, 'Exact answer'), make('dd', {}, truth)),
    make('p', {}, right ? 'Right' : 'Wrong')) };
}

function practiceNotice() {
  const canvas = make('canvas', { width: 900, height: 640 });
  const c = canvas.getContext('2d');
  c.fillStyle = '#fffdf2'; c.fillRect(0, 0, 900, 640);
  c.strokeStyle = '#b9b39c'; c.lineWidth = 6; c.strokeRect(14, 14, 872, 612);
  c.fillStyle = '#26302f';
  c.font = '700 42px Georgia, serif'; c.fillText('Garden View Residents’ Association', 60, 96);
  c.font = '600 34px Georgia, serif'; c.fillText('Notice: water supply', 60, 160);
  c.font = '30px "Segoe UI", Arial, sans-serif';
  ['Water will be off in Block B on Saturday, 16 January', 'from 10 am to 1 pm for tank cleaning.', '',
    'Please store enough water before 10 am.', 'The ground floor tap near the gate will stay open.', '',
    'Cleaning charge: ₹350 per flat, payable by 31 January.'].forEach((line, i) => c.fillText(line, 60, 228 + i * 46));
  c.font = 'italic 28px Georgia, serif'; c.fillText('R. Nair, Secretary', 60, 590);
  return canvas;
}
function pictureCanvas(source, width = source.width, height = source.height) {
  const canvas = make('canvas', { width, height, role: 'img', 'aria-label': 'Your photo' });
  canvas.getContext('2d').drawImage(source, 0, 0, width, height);
  return canvas;
}
// Shrinks the photo on the phone, so a large picture is never uploaded.
function shrink(source, practice = false) {
  let side = 1100;
  for (;;) {
    const scale = Math.min(1, side / Math.max(source.width, source.height));
    const canvas = pictureCanvas(source, Math.round(source.width * scale), Math.round(source.height * scale));
    for (const quality of [.82, .65, .5]) {
      const url = canvas.toDataURL('image/jpeg', quality);
      if (url.length < 390000) return { url, canvas, practice };
    }
    side *= .75;
  }
}

const skipped = Symbol('skipped');

function task(root, step, screen) {
  const trail = work.trail[step] ??= { done: [], have: {}, memo: {} };
  let at = 0;
  let ids = 0;
  const live = () => view === screen && root.isConnected;

  // A block opens, waits for the learner and then shows its result. Finished blocks are redrawn after a reload.
  function block(open, show) {
    const i = at++;
    const box = make('section', { class: 'block', tabIndex: -1 });
    root.append(box);
    return new Promise((resolve, reject) => {
      if (i < trail.done.length) {
        show(box, trail.done[i]);
        return resolve(trail.done[i]);
      }
      const memo = trail.memo;
      const finish = value => {
        if (!live() && trail.done.length > i) return;
        trail.done.length = i;
        trail.done[i] = value;
        trail.memo = {};
        saveWork();
        if (!live()) return;
        t.fresh = true;
        stopReading();
        box.replaceChildren();
        show(box, value);
        resolve(value);
        requestAnimationFrame(() => {
          if (!live()) return;
          box.focus({ preventScroll: true });
          box.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        });
      };
      const trouble = make('div', { class: 'trouble' });
      const ui = {
        memo, trouble, live,
        remember(changes) { Object.assign(memo, changes); saveSoon(); },
        // Runs one AI request. Returns null after showing the problem and a way forward.
        async call(run, button, { outside, skip } = {}) {
          const controls = [...box.querySelectorAll('button, input, textarea, select')].filter(el => !el.disabled);
          const label = [...button.childNodes];
          document.activeElement?.blur();
          controls.forEach(el => { el.disabled = true; });
          trouble.replaceChildren();
          button.textContent = 'Thinking…';
          try {
            return await run();
          } catch (error) {
            if (!live()) return null;
            if (error.status === 401) {
              signOut(error.message);
              return null;
            }
            trouble.append(make('p', { role: 'alert' }, error.message));
            if (outside) trouble.append(elsewhere(outside));
            trouble.append(make('button', { type: 'button', class: 'secondary wide', onclick: skip?.run || (() => reject(skipped)) }, skip?.label || 'Skip this for now'));
            trouble.scrollIntoView({ block: 'nearest' });
            return null;
          } finally {
            controls.forEach(el => { el.disabled = false; });
            button.replaceChildren(...label);
          }
        },
        // A blank box in which he writes. Length is checked here so that a stray letter never costs an AI request.
        compose({ label, name = 'text', hint, help, min = 3, most, max = 1200, rows = 3, button, line, parent = box, placeholder, check, send }) {
          const id = `field-${step}-${i}-${ids++}`;
          const problem = make('p', { role: 'alert' });
          const count = most ? make('small', { class: 'count' }) : '';
          const field = make(line ? 'input' : 'textarea', {
            id, maxLength: max, autocomplete: 'off', value: memo[name] || '',
            placeholder: placeholder || (line ? '' : speakOrType), ...(line ? { type: 'text' } : { rows })
          });
          const press = make('button', { type: 'button', class: 'primary wide' }, button);
          const tally = () => { if (most) count.textContent = `${countWords(field.value)} of ${most} words`; };
          const fail = message => {
            problem.textContent = message;
            field.focus({ preventScroll: true });
            problem.scrollIntoView({ block: 'nearest' });
          };
          field.oninput = () => {
            ui.remember({ [name]: field.value });
            problem.textContent = '';
            tally();
          };
          if (line) field.onkeydown = event => { if (event.key === 'Enter' && !event.isComposing) press.click(); };
          press.onclick = () => {
            const text = field.value.trim();
            const size = countWords(text);
            if (!size) return fail('Write something first.');
            if (size < min) return fail(`That is very short. Use at least ${min} words.`);
            if (most && size > most) return fail(`Use ${most} words or fewer this time. You have ${size}.`);
            const wrong = check?.(text);
            if (wrong) return fail(wrong);
            problem.textContent = '';
            send(text, press);
          };
          tally();
          parent.append(make('label', { for: id }, label), help ? make('small', { class: 'help' }, rich(help)) : '', field, count,
            hint ? fold('Need a hint?', para(hint)) : '', problem, press);
          return { field, press, fail, clear() { field.value = ''; ui.remember({ [name]: '' }); tally(); } };
        }
      };
      open(box, finish, ui);
      box.append(trouble);
    });
  }

  function elsewhere({ text, use }) {
    const reply = make('textarea', { rows: 4, maxLength: 1800, 'aria-label': 'The reply you got in ChatGPT' });
    const problem = make('p', { role: 'alert' });
    return fold('Use ChatGPT instead', para('Copy your message, send it in ChatGPT, then paste the reply below.'),
      copier(() => text, 'Copy my message'), make('p', {}, away('https://chatgpt.com/', 'Open ChatGPT')), reply, problem,
      make('button', { type: 'button', class: 'secondary wide', onclick: () => {
        if (countWords(reply.value) < 3) problem.textContent = 'Paste the reply first.';
        else use(reply.value.trim());
      } }, 'Use this reply'));
  }

  const still = (...content) => { root.append(make('section', { class: 'block' }, content)); };
  // Once the goals are met, or after enough tries, going on becomes the main button.
  function offer(onward, press, label, ready, go) {
    press.className = `${ready ? 'secondary' : 'primary'} wide`;
    press.textContent = ready ? 'Try another' : label;
    onward.replaceChildren(ready ? make('button', { type: 'button', class: 'primary wide', onclick: go }, 'Continue') : '');
  }
  const ready = (goals, tries, enough) => goals.every(([, done]) => done) || tries >= enough;

  const t = {
    fresh: false, note: '',
    put(name, value) { work.keep[name] = value; saveWork(); },
    // Remembers what an earlier step left behind, so this step looks the same if he returns later.
    have(name) {
      if (!(name in trail.have) || (trail.have[name] === null && !trail.done.length)) {
        trail.have[name] = work.keep[name] ?? null;
        saveWork();
      }
      return trail.have[name];
    },

    text: (...lines) => still(lines.map(para)),
    look: (title, ...lines) => still(make('div', { class: 'inside' }, tag('look'), make('h2', {}, title), lines.map(para))),
    thread: (title, thread, open = true) => {
      const details = fold(title, bubbles(thread));
      details.open = open;
      still(details);
    },
    compare: (...drafts) => still(make('div', { class: 'compare' }, drafts.map(([title, text]) => make('div', {}, make('b', {}, title), make('p', {}, tidy(text)))))),
    show: (title, text) => still(make('div', { class: 'sample' }, make('strong', {}, title), make('p', {}, text))),
    customers: () => still(make('b', {}, 'Practice list'), customerList(customers), make('small', {}, 'These customers are made up. No message leaves this page.')),

    outside({ copy, tool, steps, more = [] }) {
      const items = [
        copy ? make('li', {}, make('p', { class: 'quote' }, copy[1]), copier(() => copy[1], copy[0])) : '',
        tool ? make('li', {}, away(tool[1], `Open ${tool[0]}`)) : '',
        ...steps.map(item => make('li', {}, rich(item)))
      ];
      still(tag('real'), make('ol', { class: 'instructions' }, items), more);
    },

    ask: ({ before = [], button = 'Send to AI', keep, ...options }) => block((box, finish, ui) => {
      box.append(tag('ai'));
      ui.compose({ ...options, button, send: async (text, press) => {
        const messages = [...recent(before), { role: 'user', text }];
        const use = answer => {
          const thread = [...messages, { role: 'assistant', text: answer }];
          if (keep) t.put(keep, thread);
          finish(thread);
        };
        const data = await ui.call(() => request('ask', { messages }), press, { outside: { text, use } });
        if (data) use(data.answer);
      } });
    }, (box, thread) => box.append(tag('ai'), ...bubbles(thread.slice(-2)))),

    // Sends words he has already written. page is what is shown as the message.
    send: ({ messages, button, title }) => block((box, finish, ui) => {
      const press = make('button', { type: 'button', class: 'primary wide' }, button);
      const text = messages.map(m => m.text).join('\n');
      const use = answer => finish([...messages, { role: 'assistant', text: answer }]);
      press.onclick = async () => {
        const data = await ui.call(() => request('ask', { messages }), press, { outside: { text, use } });
        if (data) use(data.answer);
      };
      box.append(tag('ai'), title ? make('b', {}, title) : '', ...bubbles(messages), press);
    }, (box, thread) => box.append(tag('ai'), title ? make('b', {}, title) : '', ...bubbles(thread))),

    guess: ({ question, hint }) => block((box, finish, ui) => {
      box.append(tag('guess'));
      ui.compose({ label: question, hint, min: 2, max: 400, rows: 2, button: 'That is my guess', send: finish });
    }, (box, text) => box.append(tag('guess'), make('p', { class: 'asked' }, question), bubble('user', text))),

    // He explains in his own words. AI reads the answer against the marking note for this step.
    explain: ({ question, seen = '', note = false, max = 600, button = 'Check my answer', ...options }) => block((box, finish, ui) => {
      const feedback = make('div', { role: 'status' });
      const onward = answer => ({ label: 'Continue without the check', run: () => finish({ answer, feedback: '' }) });
      box.append(tag(note ? 'words' : 'turn'));
      ui.compose({ label: question, max, button, ...options, send: async (answer, press) => {
        feedback.replaceChildren();
        const data = await ui.call(() => request('check', { step, answer, work: clip(seen) }), press, { skip: onward(answer) });
        if (!data) return;
        if (data.check.met) return finish({ answer, feedback: data.check.feedback });
        ui.remember({ tries: (ui.memo.tries || 0) + 1 });
        feedback.append(make('div', { class: 'hint' }, make('strong', {}, 'Look again'), make('p', {}, data.check.feedback)));
        if (ui.memo.tries > 1) feedback.append(make('button', { type: 'button', class: 'secondary wide', onclick: onward(answer).run }, 'Keep my answer and continue'));
        feedback.scrollIntoView({ block: 'nearest' });
      } });
      box.append(feedback);
    }, (box, { answer, feedback }) => {
      if (note) t.note = answer;
      box.append(tag(note ? 'words' : 'turn'), make('p', { class: 'asked' }, question), bubble('user', answer),
        feedback ? make('div', { class: 'good' }, make('strong', {}, svg('tick'), ' AI’s comment'), make('p', {}, feedback)) : '');
    }),

    guessWord: opening => block((box, finish, ui) => {
      box.append(tag('guess'), make('p', { class: 'opening' }, `${opening} `, make('span', { class: 'gap' }, '?')));
      ui.compose({
        label: 'What is the next word?', line: true, min: 1, max: 24, placeholder: 'One word', button: 'See AI’s list',
        check: text => /^[\p{L}\p{M}'’-]+$/u.test(text) && (text.length > 1 || /^[ai]$/i.test(text)) ? '' : 'Write one real word.',
        send: async (word, press) => {
          const data = await ui.call(() => request('nextWord', { opening }), press);
          if (data) finish({ word, words: data.words });
        }
      });
    }, (box, { word, words }) => {
      const hit = words.findIndex(entry => matches(entry, word));
      box.append(tag('guess'), make('p', { class: 'opening' }, `${opening} `, make('b', {}, word)),
        make('small', {}, 'How likely AI thinks each next word is'), make('div', { class: 'odds-list' }, words.map((entry, i) => oddsRow(entry, i === hit))),
        make('p', {}, hit === 0 ? 'Your word is AI’s first choice too.' : hit > 0 ? 'Your word is on AI’s list.' : `“${word}” is not on AI’s short list. It is still a real word. AI found others more likely.`));
    }),

    build: ({ count = 6 }) => block((box, finish, ui) => {
      const memo = ui.memo;
      if (!memo.start) {
        box.append(tag('turn'));
        ui.compose({ label: 'Start a sentence with two or more words', name: 'opening', line: true, min: 2, max: 80, placeholder: 'Any start you like',
          hint: 'Try the start of a story, a complaint or a letter to a relative.', button: 'Show me the next words',
          send: async (start, press) => {
            const data = await ui.call(() => request('nextWord', { opening: start }), press);
            if (!data) return;
            ui.remember({ start, added: [], words: data.words });
            if (ui.live()) play();
          } });
      } else play();

      function sentence(added = memo.added) {
        return added.reduce((text, { word }) => text + (/^[\p{L}\p{N}₹“"(]/u.test(word) ? ' ' : '') + word, memo.start);
      }
      function play() {
        const chosen = memo.added.filter(entry => /[\p{L}\p{N}]/u.test(entry.word)).length;
        const goals = [[`Add ${count} words (${Math.min(chosen, count)} so far)`, chosen >= count], ['Once, choose a word that is not at the top', memo.added.some(entry => !entry.top)]];
        const status = make('p', { class: 'opening', role: 'status' }, sentence());
        const choices = memo.words.filter(entry => !entry.part);
        const go = async (added, button) => {
          const data = await ui.call(() => request('nextWord', { opening: sentence(added).slice(-300) }), button);
          if (!data) return;
          ui.remember({ added, words: data.words });
          if (ui.live()) play();
        };
        box.replaceChildren(tag('turn'), status, goalList(goals), make('b', {}, forDevice('Tap the next word')),
          make('div', { class: 'odds-list' }, choices.map((entry, i) => oddsRow(entry, false, event => go([...memo.added, { word: entry.word, top: i === 0 }], event.currentTarget)))),
          memo.added.length ? make('button', { type: 'button', onclick: event => go(memo.added.slice(0, -1), event.currentTarget) }, svg('left'), ' Take back the last word') : '',
          goals.every(([, done]) => done) ? make('button', { type: 'button', class: 'primary wide', onclick: () => finish(sentence()) }, 'I have my sentence') : '',
          ui.trouble);
      }
    }, (box, text) => box.append(tag('turn'), make('b', {}, 'You and AI wrote'), make('p', { class: 'opening' }, text))),

    hunt: ({ used }) => block((box, finish, ui) => {
      const memo = ui.memo;
      memo.tries ??= [];
      const results = make('div', { class: 'stack' });
      const onward = make('div');
      const label = 'See AI’s list';
      const goals = () => [['Find a start where AI is 90% sure or more', memo.tries.some(x => x.words[0].percent >= 90)],
        ['Find a start where its first choice is under 60%', memo.tries.some(x => x.words[0].percent < 60)]];
      const draw = () => {
        const last = memo.tries.at(-1);
        results.replaceChildren(goalList(goals()), last ? make('div', { class: 'stack', role: 'status' }, make('p', { class: 'opening' }, `${last.opening} …`), make('div', { class: 'odds-list' }, last.words.map(entry => oddsRow(entry)))) : '');
        offer(onward, entry.press, label, ready(goals(), memo.tries.length, 8), () => finish(memo.tries));
      };
      box.append(tag('turn'), results);
      const entry = ui.compose({ label: 'Write the start of a sentence, three words or more', line: true, max: 120, placeholder: 'Stop before the last word', button: label,
        hint: 'For a sure one, think of a saying or a song everybody knows and leave off the last word. For an unsure one, start a sentence only you could finish.',
        check: text => used.some(line => samePiece(line, text)) ? 'You already saw that one. Write your own.' : '',
        send: async (opening, press) => {
          const data = await ui.call(() => request('nextWord', { opening }), press);
          if (!data) return;
          ui.remember({ tries: [...memo.tries, { opening, words: data.words }] });
          if (!ui.live()) return;
          entry.clear();
          draw();
          results.scrollIntoView({ block: 'start' });
        } });
      box.append(onward);
      draw();
    }, (box, tries) => {
      const sorted = [...tries].sort((a, b) => b.words[0].percent - a.words[0].percent);
      const line = x => make('li', {}, `${x.opening} `, make('b', {}, readable(x.words[0].word)), ` ${share(x.words[0].percent)}`);
      box.append(tag('turn'), make('b', {}, 'From sure to unsure'), make('ul', { class: 'plain' }, sorted.map(line)));
    }),

    sums: ({ goals, enough, onWrong, button = 'Ask AI' }) => block((box, finish, ui) => {
      const memo = ui.memo;
      memo.tries ??= [];
      const results = make('div', { role: 'status' });
      const targets = make('div');
      const onward = make('div');
      const problem = make('p', { role: 'alert' });
      const number = (name, label) => {
        const field = make('input', { type: 'text', inputmode: 'numeric', maxLength: 12, autocomplete: 'off', id: `sum-${name}`, value: memo[name] || '' });
        field.oninput = () => { ui.remember({ [name]: field.value }); problem.textContent = ''; };
        field.onkeydown = event => { if (event.key === 'Enter') press.click(); };
        return [make('div', {}, make('label', { for: `sum-${name}` }, label), field), field];
      };
      const [first, a] = number('a', 'First number');
      const [second, b] = number('b', 'Second number');
      const press = make('button', { type: 'button', class: 'primary wide' }, button);
      const draw = () => {
        const state = goals.map(([text, test]) => [text, memo.tries.some(test)]);
        targets.replaceChildren(goalList(state));
        results.replaceChildren(...memo.tries.slice(-3).reverse().map(x => sumResult(x).node));
        offer(onward, press, button, ready(state, memo.tries.length, enough), () => finish(memo.tries));
      };
      press.onclick = async () => {
        const values = [a, b].map(field => wholeNumber(field.value));
        if (values.some(value => !value)) {
          problem.textContent = 'Put a whole number in both boxes, up to nine digits.';
          return;
        }
        const pair = { a: String(values[0]), b: String(values[1]) };
        const data = await ui.call(() => request('sum', { ...pair, tool: false }), press);
        if (!data) return;
        const result = { ...pair, answer: data.sum.answer.slice(0, 60) };
        if (!sumResult(result).right) onWrong?.(result);
        ui.remember({ tries: [...memo.tries, result], a: '', b: '' });
        if (!ui.live()) return;
        a.value = b.value = '';
        draw();
        results.scrollIntoView({ block: 'nearest' });
      };
      draw();
      box.append(tag('ai'), targets, make('div', { class: 'pair' }, first, make('span', { 'aria-hidden': 'true' }, '×'), second), problem, press, results, onward);
    }, (box, tries) => {
      const wrong = tries.filter(x => !sumResult(x).right);
      box.append(tag('ai'), ...(wrong.length ? wrong : tries).slice(-2).map(x => sumResult(x).node),
        make('small', {}, `${tries.length} ${tries.length === 1 ? 'sum' : 'sums'} tried, ${wrong.length} wrong`));
    }),

    calculator: sum => block((box, finish, ui) => {
      const press = make('button', { type: 'button', class: 'primary wide' }, 'Ask again, with a calculator');
      press.onclick = async () => {
        const data = await ui.call(() => request('sum', { a: sum.a, b: sum.b, tool: true }), press);
        if (data) finish(data.sum);
      };
      box.append(tag('ai'), make('b', {}, 'Without a calculator'), sumResult(sum).node, press);
    }, (box, result) => box.append(tag('ai'), make('b', {}, 'With a calculator'), make('ol', { class: 'trace' },
      make('li', {}, svg('star'), make('div', {}, make('b', {}, 'AI asked the calculator'), make('p', {}, commas(result.asked)))),
      make('li', {}, svg('calc'), make('div', {}, make('b', {}, 'The calculator answered'), make('p', {}, commas(result.result)))),
      make('li', {}, svg('star'), make('div', {}, make('b', {}, 'AI wrote to you'), make('p', {}, commas(result.answer))))), sumResult({ ...sum, answer: result.answer }).node)),

    picture: ({ label, hint, min = 3 }) => block((box, finish, ui) => {
      const preview = make('div', { class: 'picture' });
      const problem = make('p', { role: 'alert' });
      const chat = make('div', { hidden: !shot });
      const input = make('input', { type: 'file', accept: 'image/*', hidden: true });
      const use = picture => {
        shot = picture;
        preview.replaceChildren(pictureCanvas(shot.canvas));
        chat.hidden = false;
        pick.lastChild.textContent = ' Use a different photo';
        practice.hidden = !!shot.practice;
      };
      const pick = make('button', { type: 'button', class: 'secondary wide', onclick: () => input.click() }, svg('phone'), ' Take or choose a photo');
      const practice = make('button', { type: 'button', class: 'wide', onclick: () => { problem.textContent = ''; use(shrink(practiceNotice(), true)); } }, 'No photo handy? Use a practice notice');
      input.onchange = async () => {
        const [file] = input.files;
        input.value = '';
        if (!file) return;
        problem.textContent = '';
        try {
          const bitmap = await createImageBitmap(file);
          if (ui.live()) use(shrink(bitmap));
        } catch {
          problem.textContent = 'This photo would not open. Try another one, or take a screenshot of it and choose that.';
        }
      };
      box.append(tag('ai'), pick, practice, input, problem, preview, chat);
      if (shot) use(shot);
      ui.compose({ label, hint, min, parent: chat, button: 'Send photo and question', send: async (text, press) => {
        const messages = [{ role: 'user', text }];
        const { practice: made } = shot;
        const data = await ui.call(() => request('look', { image: shot.url, messages }), press);
        if (data) finish({ practice: made, thread: [...messages, { role: 'assistant', text: data.answer }] });
      } });
    }, (box, { practice, thread }) => {
      const source = practice ? practiceNotice() : shot && !shot.practice ? shot.canvas : null;
      box.append(tag('ai'), source ? make('div', { class: 'picture' }, pictureCanvas(source)) : make('small', {}, 'The course does not keep your photo, so it is not shown here.'), ...bubbles(thread));
    }),

    // The page that goes to AI, with the first line open to change.
    rewrite: ({ fact, question }) => block((box, finish, ui) => {
      const first = make('p', {}, fact);
      const sheet = make('div', { class: 'page' }, make('b', {}, 'Everything sent to AI'),
        make('div', { class: 'bubble you changed' }, make('b', {}, 'You'), first), bubble('assistant', 'Noted.'), bubble('user', question));
      box.append(tag('turn'), sheet);
      const { field } = ui.compose({ label: 'Write a new first line that is not true', name: 'line', min: 2, max: 400, rows: 2,
        help: 'Keep the subject. Change the fact.', hint: 'If the line said the shop is in Pune, write that it is in Kochi.', button: 'Send the changed page',
        check: text => samePiece(text, fact) ? 'That is the same as before. Change the fact.' : '',
        send: async (line, press) => {
          const messages = [{ role: 'user', text: line }, { role: 'assistant', text: 'Noted.' }, { role: 'user', text: question }];
          const use = answer => finish([...messages, { role: 'assistant', text: answer }]);
          const data = await ui.call(() => request('ask', { messages }), press, { outside: { text: `${line}\n${question}`, use } });
          if (data) use(data.answer);
        } });
      const mirror = () => { first.textContent = field.value.trim() || fact; };
      field.addEventListener('input', mirror);
      mirror();
    }, (box, thread) => box.append(tag('turn'), make('b', {}, 'The changed page, and AI’s answer'), ...bubbles(thread))),

    // One question, three separate chats.
    triple: ({ keep, ...options }) => block((box, finish, ui) => {
      box.append(tag('ai'));
      ui.compose({ ...options, button: 'Ask in three new chats', send: async (text, press) => {
        const data = await ui.call(() => Promise.all([1, 2, 3].map(() => request('ask', { messages: [{ role: 'user', text }] }))), press);
        if (!data) return;
        const value = { question: text, answers: data.map(reply => reply.answer) };
        t.put(keep, value);
        finish(value);
      } });
    }, (box, { question, answers }) => box.append(tag('ai'), bubble('user', question),
      make('div', { class: 'compare' }, answers.map((answer, i) => make('div', {}, make('b', {}, `Chat ${i + 1}`), make('p', {}, tidy(answer))))))),

    // A small working spreadsheet. rows[0] holds the headings for row 1.
    sheet: ({ rows, edit, out, about, goals, watch, hint, keep }) => block((box, finish, ui) => {
      const memo = ui.memo;
      memo.cells ??= {};
      memo.met ??= {};
      memo.thread ??= [];
      memo.formula ??= '';
      const names = rows.flatMap((row, r) => row.map((_, c) => String.fromCharCode(65 + c) + (r + 1)));
      const cells = () => Object.fromEntries(names.map(name => [name, memo.cells[name] ?? rows[name.slice(1) - 1][name.charCodeAt(0) - 65]]));
      const result = make('td', { class: 'result num', 'aria-live': 'polite' });
      const message = make('p', { class: 'cell-says', role: 'status' });
      const targets = make('div');
      const onward = make('div');
      let slow;
      function calculate() {
        const values = cells();
        let value, error = '';
        if (memo.formula.trim()) {
          try { value = formula.evaluate(memo.formula, values, out); } catch (failure) { error = failure.message; }
          if (!error && !/[A-Za-z]\$?\d/.test(memo.formula)) error = `Your formula has no cell names, so it cannot follow the sheet. Use names such as ${edit[0]}.`;
        }
        const plain = typeof value === 'number' ? Math.round(value * 100) / 100 : value;
        result.textContent = error ? 'Error' : plain === undefined ? '' : typeof plain === 'number' ? plain.toLocaleString('en-IN') : plain === '' ? '(blank)' : String(plain);
        clearTimeout(slow);
        message.textContent = '';
        const said = error || (plain !== undefined && watch(memo, values, plain)) || '';
        if (error) slow = setTimeout(() => { message.textContent = said; }, 900);
        else message.textContent = said;
        saveSoon();
        const state = [['Ask AI for the formula', memo.thread.length > 0], ...goals.map(([text, name]) => [text, !!memo.met[name]])];
        targets.replaceChildren(goalList(state));
        entered.hidden = !memo.thread.length;
        const done = state.every(([, met]) => met);
        if (done && !onward.childNodes.length) onward.append(make('button', { type: 'button', class: 'primary wide', onclick: () => {
          if (keep) t.put(keep, memo.formula);
          finish({ formula: memo.formula, shown: result.textContent });
        } }, 'It passes. Continue'));
        else if (!done) onward.replaceChildren();
      }
      const columns = rows[0].map((_, c) => String.fromCharCode(65 + c));
      const table = make('table', { class: 'grid' },
        make('thead', {}, make('tr', {}, make('td'), columns.map(name => make('th', { scope: 'col' }, name)))),
        make('tbody', {}, rows.map((row, r) => make('tr', {}, make('th', { scope: 'row' }, String(r + 1)), row.map((value, c) => {
          const name = columns[c] + (r + 1);
          if (name === out) return result;
          if (!edit.includes(name)) return typeof value === 'number' ? make('td', { class: 'num' }, value.toLocaleString('en-IN')) : make('td', {}, value);
          const field = make('input', { type: 'text', inputmode: 'numeric', maxLength: 9, autocomplete: 'off', value: String(memo.cells[name] ?? value), 'aria-label': `Cell ${name}` });
          field.onfocus = () => field.select();
          field.oninput = () => {
            const amount = wholeNumber(field.value);
            memo.cells[name] = amount ?? 0;
            calculate();
          };
          return make('td', { class: 'edit' }, field);
        })))));
      const bar = make('input', { id: 'formula', type: 'text', maxLength: 300, autocomplete: 'off', autocapitalize: 'none', spellcheck: false, placeholder: 'Starts with =', value: memo.formula });
      bar.oninput = () => {
        memo.formula = bar.value;
        memo.met = {};
        calculate();
      };
      const entered = make('div', { class: 'entered' }, make('label', { for: 'formula' }, `Formula in ${out}`), make('small', { class: 'help' }, `Copy the formula from AI’s reply below. ${byTouch ? 'Touch and hold here, then tap Paste.' : 'Click here, then press Ctrl and V together.'}`), bar, message, onward);
      const chat = make('div', { class: 'chat' });
      const draw = () => {
        const replies = memo.thread.map(entry => {
          const node = bubble(entry.role, entry.text);
          const found = entry.role === 'assistant' && formula.find(entry.text);
          if (found) node.append(copier(() => found, 'Copy formula'));
          return node;
        });
        chat.replaceChildren(...replies);
      };
      box.append(tag('turn'), targets, make('div', { class: 'scroll' }, table), make('small', {}, forDevice('Tap a number with a border to change it.')),
        entered, make('hr'), tag('ai'), chat);
      const entry = ui.compose({ label: 'Ask AI for the formula', name: 'ask', min: 6, help: about, hint, button: 'Send to AI', send: async (text, press) => {
        const messages = [...recent(memo.thread), { role: 'user', text }];
        const use = answer => {
          ui.remember({ thread: [...memo.thread, { role: 'user', text }, { role: 'assistant', text: answer }] });
          if (!ui.live()) return;
          ui.trouble.replaceChildren();
          entry.clear();
          draw();
          calculate();
          chat.lastChild.scrollIntoView({ block: 'center' });
        };
        const data = await ui.call(() => request('ask', { messages }), press, { outside: { text, use } });
        if (data) use(data.answer);
      } });
      draw();
      calculate();
    }, (box, value) => {
      box.append(tag('turn'), make('b', {}, `Your formula in ${out}`), make('p', { class: 'opening' }, value.formula), make('p', {}, 'It shows ', make('b', {}, value.shown), ' for the last numbers you typed.'));
    }),

    // AI with tools. body(text) builds the request from what he writes.
    agent: ({ body, needMessages, keep, ...options }) => block((box, finish, ui) => {
      box.append(tag('ai'));
      const { fail } = ui.compose({ ...options, send: async (text, press) => {
        const data = await ui.call(() => request('agent', body(text)), press);
        if (!data || !ui.live() && needMessages) return;
        if (needMessages && !data.agent.trace.some(entry => entry.waiting)) return fail('AI had nothing to send. Give it a job that means writing to some of these customers.');
        if (keep) t.put(keep, text);
        finish({ text, run: data.agent });
      } });
    }, (box, { text, run }) => box.append(tag('ai'), bubble('user', text), make('b', {}, 'What AI did, in order'), traceList(run))),

    approve: run => block((box, finish) => {
      const held = run.trace.filter(entry => entry.waiting);
      const choice = [];
      const done = make('button', { type: 'button', class: 'primary wide', disabled: true, onclick: () => finish(held.map((entry, i) => ({ to: entry.to, detail: entry.detail, sent: choice[i] }))) }, 'Those are my decisions');
      box.append(tag('turn'), make('b', {}, 'Nothing goes until you say so'), ...held.map((entry, i) => {
        const buttons = [['Send', true], ['Hold back', false]].map(([label, sent]) => {
          const button = make('button', { type: 'button', class: 'secondary', 'aria-pressed': 'false', 'aria-label': `${label}: ${entry.to}` }, label);
          button.onclick = () => {
            choice[i] = sent;
            buttons.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
            done.disabled = held.some((_, n) => choice[n] === undefined);
          };
          return button;
        });
        return make('div', { class: 'decision' }, make('b', {}, `To ${entry.to}`), make('p', {}, entry.detail), make('div', { class: 'row' }, buttons));
      }), done);
    }, (box, decisions) => box.append(tag('turn'), make('b', {}, 'Your decisions'), make('ul', { class: 'plain' }, decisions.map(d => make('li', {}, make('b', {}, d.sent ? 'Sent: ' : 'Held back: '), `${d.to}. ${d.detail}`))))),

    // He adds a customer who might confuse his own rule, then AI runs again.
    trip: ({ goal, rule }) => block((box, finish, ui) => {
      const memo = ui.memo;
      const problem = make('p', { role: 'alert' });
      const input = (name, label, props = {}) => {
        const id = `trip-${name}`;
        const node = make(props.rows ? 'textarea' : 'input', { id, autocomplete: 'off', ...(props.rows ? {} : { type: 'text' }), ...props, value: memo[name] ?? props.value ?? '' });
        node.oninput = () => { ui.remember({ [name]: node.value }); problem.textContent = ''; };
        return [make('div', {}, make('label', { for: id }, label), node), node];
      };
      const [nameBox, name] = input('name', 'Customer name', { maxLength: 40 });
      const [billBox, bill] = input('bill', 'Bill ₹', { inputmode: 'numeric', maxLength: 12 });
      const [paidBox, paid] = input('paid', 'Paid ₹', { inputmode: 'numeric', maxLength: 12 });
      const [lateBox, late] = input('late', 'Days late', { inputmode: 'numeric', maxLength: 6 });
      const [noteBox, note] = input('note', 'Something unusual about them', { rows: 2, maxLength: 200 });
      const [ruleBox, words] = input('rule', 'Your rule. Change it if you like', { rows: 4, maxLength: 400, value: rule });
      const press = make('button', { type: 'button', class: 'primary wide' }, 'Run it with my customer');
      press.onclick = async () => {
        const [owes, had, daysLate] = [bill, paid, late].map(field => wholeNumber(field.value));
        const fail = message => { problem.textContent = message; problem.scrollIntoView({ block: 'nearest' }); };
        if (name.value.trim().length < 3) return fail('Give the customer a name.');
        if ([owes, had, daysLate].some(value => value === null)) return fail('Fill in the bill, the amount paid and the days late with whole numbers. Zero is fine.');
        if (countWords(note.value) < 3) return fail('Write a few words about what is unusual.');
        if (countWords(words.value) < 6) return fail('Your rule is too short to follow.');
        const extra = { name: name.value.trim(), owes, paid: had, daysLate, note: note.value.trim() };
        const data = await ui.call(() => request('agent', { goal, rule: words.value.trim(), extra }), press);
        if (!data) return;
        t.put('rule', words.value.trim());
        finish({ extra, rule: words.value.trim(), run: data.agent });
      };
      box.append(tag('turn'), nameBox, make('div', { class: 'trio' }, billBox, paidBox, lateBox), noteBox,
        fold('Need a hint?', para('Think of a case you have seen: a relative, a cheque in the post, a part payment, a customer who is angry. Would your rule know what to do?')), ruleBox, problem, press);
    }, (box, { extra, rule: used, run }) => box.append(tag('ai'), customerList([extra]), make('p', {}, make('b', {}, 'Your rule: '), used), make('b', {}, 'What AI did, in order'), traceList(run))),

    routine: ({ item, mustSave, keep }) => block((box, finish, ui) => {
      const holder = make('div', { class: 'routine' });
      box.append(tag('turn'), holder);
      const start = saved => routineEditor(holder, saved || { ...item, id: undefined, version: undefined }, {
        mustSave, draft: ui.memo, remember: ui.remember, finish: value => { t.put(keep, value); finish(value); }
      });
      if (!mustSave) return start();
      // He may have changed the routine since the last step, so the saved copy is used.
      const fetchSaved = async () => {
        holder.textContent = 'Opening your routine…';
        ui.trouble.replaceChildren();
        try {
          const { workflows } = await request('workflows');
          if (ui.live()) start(item.id ? workflows.find(w => w.id === item.id) : item.job ? null : workflows.at(-1));
        } catch (error) {
          if (!ui.live()) return;
          if (error.status === 401) return signOut(error.message);
          holder.textContent = '';
          ui.trouble.append(make('p', { role: 'alert' }, error.message), make('button', { type: 'button', class: 'secondary wide', onclick: fetchSaved }, 'Try again'));
        }
      };
      fetchSaved();
    }, (box, value) => {
      box.append(tag('turn'), make('b', {}, value.spec.title), make('p', { class: 'pre' }, value.spec.job),
        make('p', {}, make('b', {}, 'Ask me when: '), value.spec.pause), bubble('user', value.input),
        bubble('assistant', [value.output.work, value.output.exceptions, value.output.question].filter(Boolean).join('\n')));
    })
  };
  return t;
}

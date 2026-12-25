'use strict';

function dailyActivity(kind) {
  if (kind === 'day') {
    return `<div class="day-tasks">${dayTasks.map(text => `<button aria-pressed="false">${text}</button>`).join('')}</div>
      <label for="own-task">Or add your own</label>
      <div class="row"><input id="own-task" maxlength="70" placeholder="One short task"><button class="secondary" id="add-task">Add</button></div>
      <div class="sample"><strong>Your request</strong><p id="day-text" aria-live="polite"></p></div>
      <button id="check" class="primary wide">Use my list ${icon('right')}</button>`;
  }
  if (kind === 'keep') {
    return `<label for="my-note">${notes.revised ? 'Your plan' : 'Example plan · Change it to suit you'}</label>
      <textarea id="my-note" rows="7" maxlength="1800"></textarea>${copyButton('Copy my plan')}
      <label for="first-action">What will you do first?</label>
      <input id="first-action" placeholder="Type or use the keyboard mic" maxlength="120">
      <button class="primary wide spaced" id="check">Finish my plan</button>`;
  }
  const revise = kind === 'revise';
  return `${revise ? `<details><summary>${notes.plan ? 'See your first plan' : 'See the example plan'}</summary><p class="pre" id="original"></p></details>` : ''}
    <label for="minutes">Time available: <output id="duration" for="minutes"></output></label>
    <div class="row slider"><button id="less" aria-label="15 minutes less">−</button>
    <input type="range" id="minutes" min="15" max="180" step="15" value="60">
    <button id="more-time" aria-label="15 minutes more">+</button></div>
    ${revise ? '<label for="change">Any other change? (optional)</label><input id="change" maxlength="160" placeholder="For example, it’s raining">' : ''}
    <div class="sample"><strong>${revise ? 'Your follow-up' : notes.tasks ? 'Your request' : 'Example request · Use Previous step to change it'}</strong><p id="day-text"></p></div>
    <small>Live AI · This request goes to Azure OpenAI. Leave out private details.</small>
    <button id="make-plan" class="primary wide spaced">${icon('star')} ${revise ? 'Adjust my plan' : 'Make my plan'}</button>
    <div id="plan-result" class="good" hidden><strong>${revise ? 'Revised plan' : 'AI’s suggestion'}</strong><p id="plan-text" aria-live="polite"></p></div>
    <div id="alternative" hidden><p role="alert"></p>
      <details><summary>Try it in ChatGPT instead</summary>
      <p class="pre" id="outside-text"></p>${copyButton()}<p>${link(chat[1], 'Open ChatGPT')}</p>
      <label for="outside-plan">Paste the plan you received</label><textarea id="outside-plan" rows="5" maxlength="1800"></textarea>
      <button id="use-outside" class="secondary wide">Use this plan</button></details></div>`;
}

function wireDay(kind, finish, hint) {
  if (kind === 'day') {
    const list = $('.day-tasks');
    const custom = $('#own-task');
    const chosen = () => [...list.querySelectorAll('[aria-pressed=true]')].map(b => b.textContent);
    const update = () => {
      const items = chosen();
      $('#day-text').textContent = items.length ? `Help me plan: ${items.join(' · ')}` : 'Tap two tasks above to get started.';
      $('#feedback').replaceChildren();
    };
    const bind = (button, selected) => {
      button.setAttribute('aria-pressed', String(selected));
      button.onclick = () => {
        const add = button.getAttribute('aria-pressed') !== 'true';
        if (add && chosen().length === 3) return hint('Tap a selected item to remove it before adding a new one.');
        button.setAttribute('aria-pressed', String(add));
        update();
      };
    };
    list.querySelectorAll('button').forEach(b => bind(b, !!notes.tasks?.includes(b.textContent)));
    const add = text => {
      const b = document.createElement('button');
      b.textContent = text;
      list.append(b);
      bind(b, true);
    };
    notes.tasks?.filter(text => !dayTasks.includes(text)).forEach(add);
    $('#add-task').onclick = () => {
      const text = custom.value.trim();
      if (!text) return hint('Type a task in the box first.');
      if (chosen().length >= 3) return hint('Remove a selected item first. Keep this list to three things.');
      const existing = [...list.children].find(b => b.textContent.toLowerCase() === text.toLowerCase());
      if (existing) existing.setAttribute('aria-pressed', 'true');
      else add(text);
      custom.value = '';
      update();
    };
    custom.onkeydown = event => { if (event.key === 'Enter') $('#add-task').click(); };
    $('#check').onclick = () => {
      if (custom.value.trim()) return hint('Tap Add to include the task you typed, or clear the box.');
      if (chosen().length < 2) return hint('Tap at least two things to do. There is no right answer.');
      notes.tasks = chosen();
      delete notes.plan;
      delete notes.revised;
      finish();
    };
    update();
    return;
  }
  if (kind === 'keep') {
    $('#my-note').value = notes.revised || 'Review invoices for 15 minutes.\nCall a friend for 10 minutes.\nKeep 5 minutes free. Buy vegetables later.';
    $('#check').onclick = () => {
      if (!$('#my-note').value.trim() || !$('#first-action').value.trim()) return hint('Keep a short plan and name the first thing you will do.');
      notes.revised = $('#my-note').value.trim();
      finish();
    };
    return;
  }
  const revise = kind === 'revise';
  const previous = notes.plan || { question: dayPrompt(exampleDay, 60), answer: '20 minutes for invoices, 25 minutes for vegetables, 10 minutes to call a friend. Keep 5 minutes spare.' };
  const time = $('#minutes');
  const initial = notes.minutes || 60;
  time.value = revise ? (initial === 15 ? 30 : initial - 15) : initial;
  const send = $('#make-plan');
  const screen = view;
  const update = () => {
    const minutes = time.valueAsNumber;
    $('#duration').textContent = `${minutes} minutes`;
    $('#less').disabled = minutes === 15;
    $('#more-time').disabled = minutes === 180;
    $('#day-text').textContent = revise ? `Now I have ${minutes} minutes. ${$('#change').value.trim()} Revise the plan. What should wait?` : dayPrompt(notes.tasks || exampleDay, minutes);
    $('#alternative').hidden = true;
    $('#feedback').replaceChildren();
  };
  if (revise) {
    $('#original').textContent = previous.answer;
    $('#change').oninput = update;
  }
  time.oninput = update;
  $('#less').onclick = () => { time.stepDown(); update(); };
  $('#more-time').onclick = () => { time.stepUp(); update(); };
  update();
  function accept(question, answer) {
    if (revise) notes.revised = answer;
    else {
      notes.minutes = time.valueAsNumber;
      notes.plan = { question, answer };
      delete notes.revised;
    }
    $('#alternative').hidden = true;
    $('#plan-text').textContent = answer;
    $('#plan-result').hidden = false;
    send.hidden = true;
    finish();
  }
  $('#use-outside').onclick = () => {
    const answer = $('#outside-plan').value.trim();
    if (!answer) return hint('Paste the plan first.');
    accept($('#day-text').textContent, answer);
  };
  send.onclick = async () => {
    const question = $('#day-text').textContent;
    if (revise && time.valueAsNumber === initial && !$('#change').value.trim()) {
      return hint('Change the time or add one instruction so the new plan is different.');
    }
    const controls = [...$('#exercise').querySelectorAll('button,input,textarea')];
    controls.forEach(el => { el.disabled = true; });
    send.textContent = 'Planning…';
    try {
      const response = await request('coach', { lesson: 1, question, previous: revise ? previous : undefined });
      if (view === screen) accept(question, response.answer);
    } catch (error) {
      if (view !== screen) return;
      if (error.status === 401) return signOut(error.message);
      controls.forEach(el => { el.disabled = false; });
      update();
      send.textContent = 'Try again';
      $('#alternative').hidden = false;
      $('#alternative p').textContent = error.message;
      $('#outside-text').textContent = revise ? `${previous.answer}\n${question}` : question;
    }
  };
}

const shortcutDefaults = {
  title: 'Dinner ideas', job: 'Plan two simple dinners using the food I already have.',
  pause: 'Ask before adding ingredients to my shopping list.', mode: 'exceptions', cadence: 'manual'
};

function showShortcuts(items) {
  const list = $('#saved-list');
  const open = item => {
    $('#routine').hidden = false;
    routineEditor($('#routine'), item);
    $('#routine').scrollIntoView({ block: 'start' });
  };
  list.textContent = items.length ? '' : 'Start with dinner ideas, or replace the example with a task of your own.';
  for (const item of items) {
    const button = document.createElement('button');
    button.className = 'secondary wide';
    button.textContent = item.title;
    button.onclick = () => open(item);
    list.append(button);
  }
  $('#new-shortcut').disabled = false;
  $('#new-shortcut').onclick = () => open({ ...shortcutDefaults });
}

async function shortcuts() {
  if (history.state?.home) history.pushState({ shortcuts: true }, '');
  page(`<div class="study wrap"><button id="return-home">${icon('left')} Lessons</button>
    <section class="paper task"><h1>My shortcuts</h1>
      <p class="spaced">Save a job you repeat. Next time, just add the new details.</p>
      <div id="saved-list" aria-live="polite">Finding your shortcuts…</div>
      <button id="new-shortcut" class="primary wide spaced" disabled>Make a shortcut</button>
      <div id="routine" hidden></div>
    </section></div>`);
  $('#return-home').onclick = home;
  const list = $('#saved-list');
  try {
    const result = await request('workflows');
    if (list.isConnected) showShortcuts(result.workflows);
  } catch (error) {
    if (!list.isConnected) return;
    if (error.status === 401) return signOut(error.message);
    list.textContent = error.message;
  }
}

function routineEditor(root, item, finish) {
  const modes = {
    organise: 'Organise only. Leave decisions to me.',
    draft: 'Prepare a draft for my review.',
    exceptions: 'Finish routine work. Ask only about exceptions.'
  };
  const cadence = { manual: 'When I open it', daily: 'Every morning', weekly: 'Every Monday morning', monthly: 'First morning of each month' };
  const options = values => Object.entries(values).map(([id, text]) => `<option value="${id}">${text}</option>`).join('');
  root.innerHTML = `<label for="short-name">Shortcut name</label><input id="short-name" maxlength="55">
    <label for="job">What AI should do</label><textarea id="job" rows="3" maxlength="450"></textarea>
    <label for="mode">How much should AI do?</label><select id="mode">${options({organise:'Organise only',draft:'Draft for review',exceptions:'Ask only if needed'})}</select><p class="example" id="division"></p>
    <label for="pause">When to ask me</label><textarea id="pause" rows="2" maxlength="250"></textarea>
    <label for="input">Today’s details · Not saved</label><textarea id="input" rows="3" maxlength="1600" placeholder="For example: rice, dal, tomatoes, two people"></textarea>
    <small>Use non-private details. AI can prepare work here, not send, book or buy.</small>
    <button class="primary wide spaced" id="run">${icon('star')} Run my shortcut</button>
    <div id="run-result" hidden><div class="good"><strong>AI prepared</strong><p id="work"></p>${copyButton('Copy result')}</div>
      <div class="hint"><strong id="review-label"></strong><p id="question"></p></div>
      <label for="decision">Add your decision or a change</label><textarea id="decision" rows="2" maxlength="500" placeholder="For example: use only what I have"></textarea>
      <button class="secondary wide" id="rerun">Apply my change</button></div>
    <details class="spaced"><summary>Want it to repeat?</summary>
      <label for="cadence">Preferred timing</label><select id="cadence">${options(cadence)}</select>
      <div id="repeat" hidden><p>To schedule this outside the course, copy the request below to ChatGPT. Do not send it again if you already scheduled it.</p>
        <p id="repeat-text" class="sample pre"></p>${copyButton('Copy schedule request')}
        <p>${link(chat[1], 'Open ChatGPT')}</p>
        <p>Check for a task under Scheduled. You can edit, pause or delete it there. The course does not activate a schedule. Lesson 11 shows how.</p></div></details>
    <p id="routine-error" role="alert"></p><p id="routine-status" role="status"></p>
    <button class="secondary wide spaced" id="save-routine">Save shortcut</button>
    <small>Save only the name, instructions, rules and timing to your account. Your details and replies are not saved.</small>
    ${finish ? '<button class="primary wide spaced" id="complete" hidden>Finish this step</button>' : '<button id="exit-routine" class="wide">Back to my shortcuts</button><button id="remove" class="wide" hidden>Remove shortcut</button>'}`;
  wireCopy(root);
  const el = id => root.querySelector('#' + id);
  el('short-name').value = item.title;
  for (const key of ['job','pause','mode','cadence']) el(key).value = item[key];
  if (!finish) {
    el('remove').hidden = !item.id;
    el('exit-routine').onclick = shortcuts;
  }
  const spec = () => ({
    title: el('short-name').value.trim(), job: el('job').value.trim(), pause: el('pause').value.trim(),
    mode: el('mode').value, cadence: el('cadence').value
  });
  const update = () => {
    const data = spec();
    el('division').textContent = {
      organise: 'You choose the next action. AI sorts the information.',
      draft: 'Read and approve the draft yourself before using it.',
      exceptions: 'AI returns a finished result for ordinary cases and flags anything that needs you.'
    }[data.mode];
    el('repeat').hidden = data.cadence === 'manual';
    el('repeat-text').textContent = `Create a recurring task called “${data.title}”. ${cadence[data.cadence]}, India time: ${data.job} ${modes[data.mode]} ${data.pause} If fresh details are needed, ask me for them instead of reusing old information. Show me the result. Do not send, book, pay or file anything.`;
  };
  update();
  root.oninput = event => {
    el('routine-error').textContent = el('routine-status').textContent = '';
    if (!['decision','cadence','short-name'].includes(event.target.id)) {
      el('run-result').hidden = true;
      el('decision').value = '';
      if (finish) el('complete').hidden = true;
    }
    update();
  };
  async function perform(action, revise = false) {
    const data = spec();
    const error = el('routine-error');
    const status = el('routine-status');
    const input = el('input').value.trim();
    const decision = revise ? el('decision').value.trim() : '';
    error.textContent = '';
    if (action !== 'removeWorkflow' && Object.values(data).some(value => !value)) {
      error.textContent = 'Add a name, a job and a rule for when to ask you.';
      return;
    }
    if (action === 'runWorkflow' && (!input || (revise && !decision))) {
      error.textContent = revise ? 'Type your change first.' : 'Add today’s details so AI has something to work with.';
      el(revise ? 'decision' : 'input').focus();
      return;
    }
    const run = action === 'runWorkflow';
    const button = el(run ? (revise ? 'rerun' : 'run') : action === 'saveWorkflow' ? 'save-routine' : 'remove');
    const label = button.innerHTML;
    const controls = root.querySelectorAll('button,select,textarea,input');
    controls.forEach(c => { c.disabled = true; });
    button.textContent = run ? 'Working…' : 'Updating…';
    status.textContent = '';
    const active = () => root.isConnected && button.isConnected;
    try {
      const response = await request(action, run ? { workflow: data, input, decision } : { workflow: data, id: item.id, version: item.version });
      if (!active()) return;
      if (run) {
        const {work, exceptions, question} = response.output;
        const review = exceptions || question || data.mode !== 'exceptions';
        el('work').textContent = work;
        el('review-label').textContent = review ? 'Your turn' : 'Routine work complete';
        el('question').textContent = [exceptions, question].filter(Boolean).join('\n') || (review ? 'Review the result before using it.' : 'No exception reported. Nothing was sent or changed outside this page.');
        el('run-result').hidden = false;
        el('run-result').scrollIntoView({ block: 'start' });
        if (finish) el('complete').hidden = false;
      } else if (action === 'removeWorkflow') {
        shortcuts();
      } else {
        item = item.id ? response.workflows.find(w => w.id === item.id) : response.workflows.at(-1);
        status.textContent = 'Saved to My shortcuts. No schedule has been started.';
        if (!finish) {
          el('remove').hidden = false;
          showShortcuts(response.workflows);
        }
      }
    } catch (failure) {
      if (!active()) return;
      if (failure.status === 401) return signOut(failure.message);
      error.textContent = failure.message;
      error.scrollIntoView({ block: 'nearest' });
    } finally {
      if (active()) {
        controls.forEach(c => { c.disabled = false; });
        button.innerHTML = label;
      }
    }
  }
  el('run').onclick = () => perform('runWorkflow');
  el('rerun').onclick = () => perform('runWorkflow', true);
  el('save-routine').onclick = () => perform('saveWorkflow');
  if (finish) el('complete').onclick = () => { el('mode').disabled = el('cadence').disabled = true; finish(); };
  else el('remove').onclick = () => {
    if (confirm('Remove this shortcut from your account? This does not stop schedules in other apps.')) perform('removeWorkflow');
  };
}

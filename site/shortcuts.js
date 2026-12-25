'use strict';

// My routines: jobs he repeats. The same editor is used inside lesson 12.

const shortcutDefaults = { title: '', job: '', pause: '', mode: 'exceptions', cadence: 'manual' };

function showShortcuts(items) {
  const list = $('#saved-list');
  const editor = $('#editor');
  const open = item => {
    editor.hidden = false;
    routineEditor(editor, item);
    editor.scrollIntoView({ block: 'start' });
  };
  list.replaceChildren(...(items.length
    ? items.map(item => make('button', { type: 'button', class: 'secondary wide', onclick: () => open(item) }, item.title))
    : ['Nothing saved yet. Choose a job you do often, such as planning dinner or sorting expenses.']));
  $('#new-shortcut').disabled = false;
  $('#new-shortcut').onclick = () => open({ ...shortcutDefaults });
}

async function shortcuts() {
  if (history.state?.home) history.pushState({ shortcuts: true }, '');
  page(`<div class="study wrap"><button id="return-home">${icon('left')} Lessons</button>
    <section class="paper task"><h1>My routines</h1>
      <p>Save a job you repeat. Next time, just add the new details.</p>
      <div id="saved-list" aria-live="polite">Finding your routines…</div>
      <button id="new-shortcut" class="primary wide" disabled>Make a routine</button>
      <div id="editor" class="routine" hidden></div>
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

const specFields = ['title', 'job', 'pause', 'mode', 'cadence'];

// In a lesson, finish receives the instructions and the last result. mustSave: he has to save as well as run.
// draft and remember keep half-written work through a reload.
function routineEditor(root, item, { finish, mustSave, draft = {}, remember } = {}) {
  const modes = {
    organise: ['Sort and check only', 'You choose the next action. AI sorts the information.', 'Organise only. Leave decisions to me.'],
    draft: ['Prepare a draft for me', 'Read the draft before you use it.', 'Prepare a draft for my review.'],
    exceptions: ['Finish it. Ask only when needed', 'AI finishes ordinary cases and stops for the ones you describe below.', 'Finish routine work. Ask only about exceptions.']
  };
  const cadence = { manual: 'When I open it', daily: 'Every morning', weekly: 'Every Monday morning', monthly: 'First morning of each month' };
  const options = (values, read) => Object.entries(values).map(([id, text]) => `<option value="${id}">${read ? read(text) : text}</option>`).join('');
  root.innerHTML = `<label for="title">Name</label><input id="title" type="text" maxlength="55" autocomplete="off">
    <label for="job">What should AI do each time?</label><textarea id="job" rows="4" maxlength="450"></textarea>
    <details><summary>Need a hint?</summary><p>For a school: “Sort today’s absences by class. List any child away for three days or more. Give me the total.”</p></details>
    <label for="mode">How much should AI do?</label><select id="mode">${options(modes, text => text[0])}</select><small id="division"></small>
    <label for="pause">When must it stop and ask you?</label><textarea id="pause" rows="2" maxlength="250"></textarea>
    <details><summary>Need a hint?</summary><p>For the school: “When a name is missing or two records disagree.”</p></details>
    <label for="input">Today’s details</label><textarea id="input" rows="4" maxlength="1600"></textarea>
    <small>These are not saved to your account. Leave out private details. AI cannot send, book or pay from here.</small>
    <details><summary>Need a hint?</summary><p>For the school: “Class 5: Ravi, Meena. Class 6: none. Class 7: Arun, third day.”</p></details>
    <button type="button" class="primary wide" id="run">Run it</button>
    <div id="run-result" hidden><div class="bubble ai"><b>AI</b><p id="work"></p></div><div id="copy-work"></div>
      <div class="hint"><strong id="review-label"></strong><p id="question"></p></div>
      <label for="decision">Tell AI your decision or a change</label><textarea id="decision" rows="2" maxlength="500"></textarea>
      <button type="button" class="secondary wide" id="rerun">Run it again with this</button></div>
    <button type="button" class="secondary wide" id="save-routine">Save to My routines</button>
    <p id="routine-error" role="alert"></p><p id="routine-status" role="status"></p>
    <details><summary>Want it to repeat?</summary>
      <label for="cadence">When</label><select id="cadence">${options(cadence)}</select>
      <div id="repeat" hidden><p>Copy this request into ChatGPT to schedule it. If you have already scheduled it, change that task instead.</p>
        <p id="repeat-text" class="quote"></p><div id="copy-repeat"></div>
        <p>${link('https://chatgpt.com/', 'Open ChatGPT')}</p>
        <p>Look for the task under <b>Scheduled</b>. You can edit, pause or delete it there. This page does not start a schedule.</p></div></details>
    ${finish ? '<p id="needed"></p><button type="button" class="primary wide" id="complete" hidden>Use this result</button>'
      : '<button type="button" id="remove" class="wide" hidden>Remove routine</button>'}`;
  const el = id => root.querySelector('#' + id);
  el('copy-work').append(copier(() => el('work').textContent, 'Copy result'));
  el('copy-repeat').append(copier(() => el('repeat-text').textContent, 'Copy schedule request'));
  for (const name of specFields) el(name).value = draft[name] ?? item[name] ?? '';
  el('input').value = draft.input ?? '';
  if (!finish) el('remove').hidden = !item.id;

  let result = null;
  const spec = () => Object.fromEntries(specFields.map(name => [name, el(name).value.trim()]));
  const isSaved = () => !!item.id && specFields.every(name => spec()[name] === item[name]);
  const update = () => {
    const data = spec();
    el('division').textContent = modes[data.mode][1];
    el('repeat').hidden = data.cadence === 'manual';
    el('repeat-text').textContent = `Create a recurring task called “${data.title}”. ${cadence[data.cadence]}, India time: ${data.job} ${modes[data.mode][2]} ${data.pause} If fresh details are needed, ask me for them instead of reusing old information. Show me the result. Do not send, book, pay or file anything.`;
    if (!finish) return;
    const ready = result && (!mustSave || isSaved());
    el('complete').hidden = !ready;
    el('needed').textContent = ready || !mustSave ? '' : result ? 'Save it to finish this step.' : 'Run it and save it to finish this step.';
  };
  update();
  root.oninput = event => {
    el('routine-error').textContent = el('routine-status').textContent = '';
    if (!['decision', 'cadence', 'title'].includes(event.target.id)) {
      result = null;
      el('run-result').hidden = true;
      el('decision').value = '';
    }
    remember?.({ ...spec(), input: el('input').value });
    update();
  };

  async function perform(action, button, revise = false) {
    const data = spec();
    const error = el('routine-error');
    const status = el('routine-status');
    const input = el('input').value.trim();
    const decision = revise ? el('decision').value.trim() : '';
    const run = action === 'runWorkflow';
    const fail = (message, field) => {
      error.textContent = message;
      el(field)?.focus({ preventScroll: true });
      error.scrollIntoView({ block: 'nearest' });
    };
    error.textContent = status.textContent = '';
    if (action !== 'removeWorkflow') {
      if (!data.title) return fail('Give it a name.', 'title');
      if (countWords(data.job) < 4) return fail('Say what AI should do, in at least 4 words.', 'job');
      if (countWords(data.pause) < 2) return fail('Say when AI must stop and ask you.', 'pause');
    }
    if (run && countWords(input) < 2) return fail('Add today’s details so AI has something to work with.', 'input');
    if (revise && !countWords(decision)) return fail('Write your decision or change first.', 'decision');
    const label = [...button.childNodes];
    const controls = [...root.querySelectorAll('button, select, textarea, input')].filter(control => !control.disabled);
    controls.forEach(control => { control.disabled = true; });
    button.textContent = run ? 'Thinking…' : 'Saving…';
    const active = () => root.isConnected && button.isConnected;
    try {
      const response = await request(action, run ? { workflow: data, input, decision } : { workflow: data, id: item.id, version: item.version });
      if (!active()) return;
      if (run) {
        const { work: made, exceptions, question } = result = response.output;
        el('work').textContent = made;
        const review = exceptions || question || data.mode !== 'exceptions';
        el('review-label').textContent = review ? 'It needs you' : 'Nothing needs you';
        el('question').textContent = [exceptions, question].filter(Boolean).join('\n') || (review ? 'Read the result before you use it.' : 'AI did not find a case that matches your stop rule.');
        el('run-result').hidden = false;
        el('run-result').scrollIntoView({ block: 'start' });
      } else if (action === 'removeWorkflow') {
        shortcuts();
        return;
      } else {
        item = item.id ? response.workflows.find(saved => saved.id === item.id) : response.workflows.at(-1);
        status.textContent = 'Saved to My routines.';
        if (!finish) {
          el('remove').hidden = false;
          showShortcuts(response.workflows);
        }
      }
      update();
    } catch (failure) {
      if (!active()) return;
      if (failure.status === 401) return signOut(failure.message);
      fail(failure.message);
    } finally {
      if (active()) {
        controls.forEach(control => { control.disabled = false; });
        button.replaceChildren(...label);
      }
    }
  }
  el('run').onclick = event => perform('runWorkflow', event.currentTarget);
  el('rerun').onclick = event => perform('runWorkflow', event.currentTarget, true);
  el('save-routine').onclick = event => perform('saveWorkflow', event.currentTarget);
  if (finish) {
    el('complete').onclick = () => finish({ spec: spec(), id: item.id, version: item.version, input: el('input').value.trim(), output: result });
  } else {
    el('remove').onclick = event => {
      if (confirm('Remove this routine from your account? This does not stop schedules in other apps.')) perform('removeWorkflow', event.currentTarget);
    };
  }
}
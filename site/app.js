'use strict';

// Sign-in, saving, the lessons page and the frame around each step. The steps themselves are in course.js.

const $ = selector => document.querySelector(selector);
const main = $('#main');
const modal = $('#modal');
const api = 'https://ai-pathshala-s2c.azurewebsites.net/api/course/';
const stepsPerLesson = 4;
const total = lessons.length * stepsPerLesson;
const key = 'pathshala.v1.';
let learner;
let pending = false;
let view = 0;
let reading;
let coachSession;

const paths = {
  right: 'M4 12h16m-7-7 7 7-7 7',
  left: 'M20 12H4m7-7-7 7 7 7',
  next: 'm9 5 7 7-7 7',
  tick: 'm4 13 5 5L20 6',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 5 2.2q-2 1-2 3M12 17h.01',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 5v2',
  book: 'M12 6c-3-2-7-2-10-2v15q5-1 10 1 5-2 10-1V4q-6 0-10 2v14',
  user: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2a8 6 0 0 1 16 0v2',
  close: 'm6 6 12 12M18 6 6 18',
  sound: 'M3 9h4l5-4v14l-5-4H3zm13 0q3 3 0 6m3-9q6 6 0 12',
  copy: 'M9 9h12v12H9zM5 15H3V3h12v2',
  open: 'M14 3h7v7m0-7L10 14M10 4H4v16h16v-6',
  star: 'M12 2q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10Z',
  chat: 'M6 4h12q3 0 3 3v8q0 3-3 3H9l-6 4V7q0-3 3-3ZM8 9h8m-8 4h5',
  phone: 'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2ZM10 18h4',
  edit: 'm4 16 13-13 4 4L8 20l-5 1zM14 6l4 4',
  letter: 'M2 5h20v14H2zm0 0 10 8L22 5',
  grid: 'M3 4h18v16H3zM3 9h18M3 14h18M10 9v11',
  calc: 'M5 2h14v20H5zM8 6h8v3H8zM9 13h1m4 0h1m-6 4h1m4 0h1',
  search: 'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-2 6 6 6',
  shield: 'M12 2 3 6q0 12 9 16 9-4 9-16zM8 12l3 3 5-6',
  award: 'M19 9A7 7 0 1 1 5 9a7 7 0 1 1 14 0ZM7 14 5 22l7-3 7 3-2-8m-8-5 2 2 4-4'
};
const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
const art = '<img class="art" src="morning.svg" width="620" height="340" alt="">';
const link = (url, label) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label} ${icon('open')}</a>`;
const getPref = name => {
  try { return localStorage.getItem(key + name); }
  catch { return null; }
};
function setPref(name, value) {
  try {
    if (value) localStorage.setItem(key + name, value);
    else localStorage.removeItem(key + name);
  } catch {
    $('#storage').textContent = 'This browser is not keeping data. Your saved steps are safe, but you may need to sign in again next time.';
  }
}
let token = getPref('access');
document.documentElement.classList.toggle('large', getPref('large') === 'yes');
main.before(make('p', { id: 'storage', role: 'status' }));

const isText = value => typeof value === 'string' && value.trim() !== '';
const replyChecks = {
  register: data => isText(data.token),
  login: data => isText(data.token),
  ask: data => isText(data.answer),
  look: data => isText(data.answer),
  coach: data => isText(data.answer),
  check: data => typeof data.check?.met === 'boolean' && isText(data.check.feedback),
  nextWord: data => Array.isArray(data.words) && data.words.length > 0,
  sum: data => isText(data.sum?.answer),
  agent: data => Array.isArray(data.agent?.trace),
  runWorkflow: data => ['work', 'exceptions', 'question'].every(name => typeof data.output?.[name] === 'string'),
  workflows: data => Array.isArray(data.workflows),
  saveWorkflow: data => Array.isArray(data.workflows),
  removeWorkflow: data => Array.isArray(data.workflows)
};

async function request(action, body = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  let response, data;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ['agent', 'sum'].includes(action) ? 45000 : 30000);
  try {
    response = await fetch(api + action, {
      method: 'POST', body: JSON.stringify(body), headers, signal: controller.signal, cache: 'no-store'
    });
    data = await response.json();
  } catch {
    throw new Error('Could not connect. Check your internet and try again.');
  } finally { clearTimeout(timer); }
  if (!response.ok) {
    const error = new Error(data?.error || 'The course is not answering right now. Try again in a minute.');
    error.status = response.status;
    throw error;
  }
  if (!Number.isInteger(data?.completed) || data.completed < 0 || data.completed > total || !isText(data.name) ||
      typeof data.notebook !== 'object' || !data.notebook || (replyChecks[action] && !replyChecks[action](data))) {
    throw new Error('The reply was not complete. Please try again.');
  }
  return data;
}

function toolbar() {
  const large = document.documentElement.classList.contains('large');
  $('#tools').innerHTML = `<button id="size" aria-label="${large ? 'Standard' : 'Larger'} text"><b>A${large ? '−' : '+'}</b><span>${large ? 'Standard' : 'Larger'} text</span></button>
    <button id="help">${icon('help')} Help</button>
    ${learner ? `<button id="account" aria-label="My account">${icon('user')}<span>Account</span></button>` : ''}`;
  $('#size').onclick = () => {
    document.documentElement.classList.toggle('large');
    setPref('large', large ? null : 'yes');
    toolbar();
    $('#size').focus({ preventScroll: true });
  };
  $('#help').onclick = help;
  if (learner) $('#account').onclick = account;
}

function stopReading() {
  if (!reading) return;
  reading = null;
  speechSynthesis.cancel();
  if ($('#listen')) $('#listen').innerHTML = `${icon('sound')} Listen`;
}

function listen() {
  if (reading) return stopReading();
  const nodes = [...main.querySelectorAll('.task h1, .task h2, .task p, .task label, .task li, .task dt, .task dd')]
    .filter(node => node.getClientRects().length && !node.parentElement.closest('.task li, summary'));
  const lines = nodes.map(node => node.innerText.trim()).filter(Boolean);
  // One short piece at a time, because some phones stop in the middle of a long one.
  const pieces = lines.map(line => {
    const speech = new SpeechSynthesisUtterance(line);
    speech.lang = 'en-IN';
    speech.rate = .9;
    speech.onerror = () => {
      if (reading !== pieces) return;
      stopReading();
      $('#audio-note').textContent = forDevice('Sound is not available on this device. Tap A+ for larger text.');
    };
    return speech;
  });
  reading = pieces;
  pieces.at(-1).onend = () => { if (reading === pieces) stopReading(); };
  $('#listen').textContent = 'Stop reading';
  pieces.forEach(speech => speechSynthesis.speak(speech));
}

function page(html) {
  view++;
  stopReading();
  saveWork();
  if (modal.open) modal.close();
  toolbar();
  main.innerHTML = html;
  document.title = `${main.querySelector('h1')?.innerText || 'Your course'} · AI Pathshala`;
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function popup(title, content) {
  stopReading();
  modal.innerHTML = `<div class="row"><h2 id="modal-title">${title}</h2><button id="close" aria-label="Close">${icon('close')}</button></div>${content}<button id="done" class="secondary wide">Close</button>`;
  $('#done').onclick = $('#close').onclick = () => modal.close();
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}

function openCoach(lesson) {
  if (coachSession?.lesson !== lesson) coachSession = { lesson, input: '' };
  const session = coachSession;
  popup('AI coach', `
    <p class="coach-topic">${icon('star')} Live AI · Knows you are on “${lessons[lesson - 1].name}”</p>
    <div id="exchange" hidden>
      <div class="my-question"></div>
      <div class="coach-answer"><strong>AI reply</strong><p id="answer" aria-live="polite"></p></div>
      <button id="fresh">Start a new question</button>
    </div>
    <label for="ask-text" id="ask-label"></label>
    <textarea id="ask-text" maxlength="1200" rows="4"></textarea>
    <small>Leave out private details. The coach can be wrong. It cannot see what you wrote in the lesson, search the web or send anything.</small>
    <p id="coach-error" role="alert"></p>
    <button id="ask" class="primary wide"></button>`);
  const input = $('#ask-text');
  const submit = $('#ask');
  const error = $('#coach-error');
  const exchange = $('#exchange');
  $('#exchange .coach-answer').append(copier(() => session.previous.answer, 'Copy reply'));
  $('#done').textContent = 'Back to the course';
  const render = () => {
    if (!modal.open || !input.isConnected) return;
    const { previous } = session;
    exchange.hidden = !previous;
    if (previous) {
      $('#exchange .my-question').textContent = previous.question;
      $('#answer').textContent = previous.answer;
    }
    $('#ask-label').textContent = previous ? 'Ask a follow-up' : 'Ask in your own words';
    input.placeholder = speakOrType;
    input.value = session.input;
    input.readOnly = !!session.busy;
    submit.disabled = $('#fresh').disabled = !!session.busy;
    submit.textContent = session.busy ? 'Thinking…' : 'Ask AI';
    error.textContent = session.error || '';
  };
  input.oninput = () => { session.input = input.value; };
  $('#fresh').onclick = () => {
    Object.assign(session, { previous: undefined, input: '', error: '' });
    render();
    input.focus();
  };
  submit.onclick = async () => {
    const question = input.value.trim();
    if (session.busy) return;
    if (!countWords(question)) {
      error.textContent = 'Write your question first.';
      return input.focus();
    }
    session.busy = true;
    session.error = '';
    render();
    try {
      const reply = await request('coach', { lesson, question, previous: session.previous });
      session.previous = { question, answer: reply.answer };
      session.input = '';
    } catch (failure) {
      if (failure.status === 401 && session === coachSession) return signOut(failure.message);
      session.error = failure.message;
    } finally {
      session.busy = false;
      session.render();
    }
  };
  session.render = () => {
    render();
    if (modal.open && input.isConnected) (session.error ? error : $('#answer')).scrollIntoView({ block: session.error ? 'nearest' : 'center' });
  };
  render();
}

function help() {
  popup('How to use this course', forDevice(`${learner
    ? `<p>Tap the green button to go on. You write, AI answers, then you say what you noticed. There is no timer and there are no marks.</p>
       <p>When you explain something, AI reads your answer and tells you what is missing. Change your answer and try again. After two tries you can keep your answer and go on.</p>
       <p>Tap <b>Need a hint?</b> if you are stuck. The hint is about a different subject, so you still write your own words.</p>
       <p>Wait for <b>Saved</b> before you close the page. If you stop in the middle of a step, this device remembers what you wrote.</p>
       <p>Tap <b>Listen</b> to hear the page. Tap <b>A+</b> for larger text.</p>
       <h3>If AI does not answer</h3>
       <p>Wait a minute and try again. You can also send your message in ChatGPT and paste the reply, or skip that part for now.</p>
       <h3>AI coach, My notebook and My routines</h3>
       <p>The <b>AI coach</b> answers questions about the lesson. <b>My notebook</b> keeps one note from each lesson, in your own words. <b>My routines</b> keeps jobs you repeat, so you only add the new details each time.</p>`
    : `<p><b>First visit:</b> choose a username and a new password. Six digits are enough. Tap <b>Create account</b>.</p>
       <p><b>Coming back:</b> tap <b>Sign in</b> and use the same details, on your phone or a computer.</p>
       <p>Write your details down. There is no email here, so a lost password cannot be reset. Do not use your banking password.</p>`}
    <p>ChatGPT, Gemini, Google Sheets and Google Alerts use their own accounts. Your course password does not work there.</p>`));
}

$('#privacy').onclick = () => popup('Your privacy', `
  <h3>Saved in your course account</h3>
  <p>Your username, a scrambled form of your password, your sign-ins, the number of steps you have finished, your notebook and your routines. They are stored in Azure in India. Choose a nickname, not your email or PAN.</p>
  <h3>Saved only on this device</h3>
  <p>What you write in each step and the replies. They are removed from this device when you sign out.</p>
  <h3>Sent to AI</h3>
  <p>Your messages, photos, explanations and routine runs go to Azure OpenAI to get a reply. It may process them outside India. This course does not keep the photos or the chats. Microsoft may keep some for a short time to check for misuse. ${link('https://learn.microsoft.com/en-us/azure/ai-foundry/responsible-ai/openai/data-privacy', 'Microsoft’s data policy')}</p>
  <p>Leave out names, account numbers, PAN, Aadhaar and client details.</p>
  <h3>Other services</h3>
  <p>GitHub and Azure can see ordinary connection details. ChatGPT, Google and your phone’s voice typing have their own privacy settings.</p>`);

$('#sources').onclick = () => popup('Course notes & sources', `
  <p>Reviewed 24 December 2026. Apps change their buttons often, so a screen may look a little different.</p>
  <p>The AI inside this course is GPT-5.5 on Azure OpenAI. The word scores, sums and tool steps you see are its real output. In the sum lesson, its calculator and slower “thinking” are switched off on purpose.</p>
  <h3>How AI works</h3>
  <p>${link('https://help.openai.com/en/articles/8313428-does-chatgpt-tell-the-truth', 'OpenAI: does ChatGPT tell the truth?')}</p>
  <p>${link('https://platform.openai.com/tokenizer', 'OpenAI: see how text is cut into pieces')}</p>
  <p>${link('https://help.openai.com/en/articles/8590148-memory-in-chatgpt', 'OpenAI: memory in ChatGPT')}</p>
  <p>${link('https://openai.com/index/sycophancy-in-gpt-4o/', 'OpenAI: when ChatGPT flattered too much')}</p>
  <h3>Using it</h3>
  <p>${link('https://chatgpt.com/download/', 'Official ChatGPT apps')}</p>
  <p>${link('https://help.openai.com/en/articles/12677804-what-is-chatgpt-faq', 'OpenAI: starting a chat')}</p>
  <p>${link('https://help.openai.com/en/articles/9237897-searching-the-web-with-chatgpt', 'OpenAI: web search and sources')}</p>
  <p>${link('https://help.openai.com/en/articles/8400551-chatgpt-image-inputs-faq', 'OpenAI: photos in a chat')}</p>
  <p>${link('https://support.google.com/docs/table/25273?hl=en', 'Google Sheets: list of formulas')}</p>
  <p>${link('https://support.google.com/gboard/answer/2781851?hl=en', 'Google: voice typing')}</p>
  <p>${link('https://support.apple.com/guide/iphone/dictate-text-iph2c0651d2/ios', 'Apple: dictation')}</p>
  <h3>Work that runs by itself</h3>
  <p>${link('https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt', 'OpenAI: scheduled tasks')}</p>
  <p>${link('https://support.google.com/gemini/answer/17094710?hl=en-IN', 'Google: schedules in Gemini')}</p>
  <p>${link('https://support.google.com/websearch/answer/4815696?hl=en', 'Google: alerts')}</p>`);

function account() {
  popup('Your account', `<p>Signed in as <strong>${learner.name}</strong></p>
    <p>${learner.completed} of ${total} steps saved. Use the same username and password on your other device.</p>
    <p>Signing out removes your practice chats from this device. Your steps, notebook and routines stay in your account.</p>
    <button class="secondary wide" id="out">Sign out</button><p id="logout-error" role="alert"></p>`);
  $('#out').onclick = async event => {
    const button = event.currentTarget;
    button.disabled = true;
    button.textContent = 'Signing out…';
    try {
      await request('logout');
      signOut();
    } catch (error) {
      if (error.status === 401) return signOut();
      button.disabled = false;
      button.textContent = 'Try again';
      $('#logout-error').textContent = error.message;
    }
  };
}

// A message means the sign-in ran out. His practice work then stays on the device for when he signs in again.
function signOut(message = '') {
  if (message) saveWork();
  else clearWork();
  token = null;
  learner = null;
  coachSession = undefined;
  setPref('access', null);
  history.replaceState(null, '');
  auth(false, message);
}

function auth(create, message = '') {
  const action = create ? 'Create account' : 'Sign in';
  page(`<div class="welcome wrap">
    <section class="intro">
      <div class="headline">
        <p class="eyebrow">12 short lessons · At your pace</p>
        <h1>AI for<br><em>every day.</em></h1>
        <p class="lead">It can write a letter in seconds. It can also get a sum wrong and sound completely sure. Find out why, then put it to work for you.</p>
      </div>${art}
    </section>
    <section class="paper signup" aria-labelledby="entry">
      <h2 id="entry">${create ? 'Create your account' : 'Welcome back'}</h2>
      <div class="switch">${create ? 'Already registered?' : 'New here?'} <button id="switch">${create ? 'Sign in' : 'Create account'}</button></div>
      <form id="login" novalidate>
        <label for="name">Username</label>
        <input id="name" name="username" type="text" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="24" placeholder="${create ? 'Choose a name, no spaces' : 'Enter your username'}" required>
        <label for="password">Password</label>
        <div class="pass"><input id="password" name="password" type="password" autocomplete="${create ? 'new' : 'current'}-password" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="128" placeholder="${create ? 'At least 6 characters' : 'Enter your password'}" required>
          <button type="button" id="show" aria-label="Show password">Show</button></div>
        ${create ? '<small>Just 6 digits is fine. Use a new password you’ll remember.</small>' : ''}
        <p role="alert" id="error"></p>
        <button class="primary wide" id="submit">${create ? 'Create account & start' : action} ${icon('right')}</button>
      </form>
      <p class="save-info">${icon('tick')} Your progress is saved for all your devices</p>
    </section>
  </div>`);
  const submitLabel = $('#submit').innerHTML;
  $('#error').textContent = message;
  $('#switch').onclick = () => auth(!create);
  $('#show').onclick = event => {
    const hide = $('#password').type === 'text';
    $('#password').type = hide ? 'password' : 'text';
    event.target.textContent = hide ? 'Show' : 'Hide';
    event.target.setAttribute('aria-label', event.target.textContent + ' password');
  };
  $('#login').onsubmit = async event => {
    event.preventDefault();
    if (pending) return;
    const name = $('#name').value.trim();
    const password = $('#password').value;
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(name)) {
      $('#error').textContent = 'Use 3 to 24 letters, numbers or underscores for your username. No spaces.';
      return $('#name').focus();
    }
    if (password.trim().length < 6) {
      $('#error').textContent = 'Use at least 6 characters. Six digits are enough.';
      return $('#password').focus();
    }
    pending = true;
    $('#error').textContent = '';
    $('#switch').disabled = $('#submit').disabled = true;
    $('#submit').textContent = create ? 'Creating account…' : 'Signing in…';
    try {
      learner = await request(create ? 'register' : 'login', { name, password });
      token = learner.token;
      setPref('access', token);
      setPref('returning', 'yes');
      loadWork();
      if (create) {
        history.replaceState({ home: true }, '');
        openStep(0);
      } else home();
    } catch (error) {
      $('#error').textContent = error.message;
      $('#switch').disabled = $('#submit').disabled = false;
      $('#submit').innerHTML = submitLabel;
    } finally { pending = false; }
  };
}

const badge = name => `<span class="badge">${icon(name)}</span>`;

function home() {
  history.replaceState({ home: true }, '');
  const count = learner.completed;
  const n = Math.floor(count / stepsPerLesson);
  const finished = count === total;
  const step = finished ? null : lessons[n].steps[count % stepsPerLesson];
  page(`<section class="dashboard wrap">
    <div class="hero">
      <div><p class="eyebrow">${finished ? 'All 12 lessons complete' : `Lesson ${n + 1} · Step ${count % stepsPerLesson + 1} of 4`}</p>
        <h1>${finished ? 'What can AI help with today?' : lessons[n].name}</h1>
        <p>${finished ? 'Run one of your routines, or go back to any lesson.' : count ? `Next: <b>${step.title}</b>` : 'Start with your own list for today. AI will put it in order, and you will tell it what it got wrong.'}</p>
        <button class="primary" id="resume">${finished ? 'Open my routines' : count ? 'Continue' : 'Plan my next hour'} ${icon('right')}</button>
      </div>${art}
    </div>
    <div class="row progress-title"><h2>Your progress</h2><strong>${n} of 12 lessons</strong></div>
    <progress aria-label="Course progress" max="${total}" value="${count}"></progress>
    <div class="row status-line"><span>${icon('tick')} ${count} of ${total} steps saved</span></div>
    <div class="mine-row"><button class="secondary" id="notebook">${icon('book')} My notebook</button>
      <button class="secondary" id="shortcuts">${icon('clock')} My routines</button>
      <button class="secondary" id="coach">${icon('star')} AI coach</button></div>
    <div class="modules">${parts.map((part, p) => `<section><h3>${part}</h3><div class="paper module">
      ${lessons.slice(p * 3, p * 3 + 3).map((lesson, i) => {
        const j = p * 3 + i;
        const status = j < n ? 'done' : j === n ? 'current' : 'later';
        return `<button class="lesson ${status}" data-lesson="${j}" ${j > n ? 'disabled' : ''}>${badge(lesson.icon)}
          <span>${j + 1}. ${lesson.name}<small>${j < n ? forDevice('Done. Tap to look back') : j === n ? (count % stepsPerLesson ? `Step ${count % stepsPerLesson + 1} of 4` : 'Up next') : `After lesson ${j}`}</small></span>
          ${icon(j < n ? 'tick' : j === n ? 'next' : 'lock')}</button>`;
      }).join('')}</div></section>`).join('')}</div>
  </section>`);
  $('#resume').onclick = () => finished ? shortcuts() : openStep(learner.completed);
  $('#shortcuts').onclick = () => shortcuts();
  $('#notebook').onclick = notebook;
  $('#coach').onclick = () => openCoach(Math.min(n + 1, lessons.length));
  main.querySelectorAll('[data-lesson]').forEach(button => {
    const i = Number(button.dataset.lesson);
    button.onclick = () => openStep(i === n ? count : i * stepsPerLesson);
  });
  update();
}

const noteList = () => lessons.map((lesson, i) => [i + 1, lesson, learner.notebook[i + 1]]).filter(([, , text]) => text);

function notebook() {
  const list = noteList();
  popup('My notebook', list.length ? '<p>One note from each lesson, in your own words. You can change them.</p><div id="notes"></div>'
    : '<p>Nothing here yet. One answer from each lesson will be kept here, in your own words.</p>');
  if (!list.length) return;
  $('#notes').append(...list.map(([number, lesson, text]) => {
    const id = `note-${number}`;
    const field = make('textarea', { id, rows: 3, maxLength: 1200, value: text });
    const status = make('p', { role: 'status' });
    const problem = make('p', { role: 'alert' });
    const save = make('button', { type: 'button', class: 'secondary', hidden: true }, 'Save change');
    field.oninput = () => {
      save.hidden = !field.value.trim() || field.value.trim() === learner.notebook[number];
      status.textContent = problem.textContent = '';
    };
    save.onclick = async () => {
      const who = learner;
      save.disabled = true;
      try {
        const { notebook: saved } = await request('saveNote', { lesson: number, text: field.value.trim() });
        who.notebook = saved;
        save.hidden = true;
        status.textContent = 'Saved.';
      } catch (error) {
        if (error.status === 401 && learner === who) return signOut(error.message);
        problem.textContent = error.message;
      } finally { save.disabled = false; }
    };
    return make('div', { class: 'note' }, make('label', { for: id }, `${number}. ${lesson.name}`), field, save, status, problem);
  }));
}

async function openStep(index) {
  if (index >= total || index > learner.completed) return home();
  if (history.state?.home) history.pushState({ lesson: true }, '');
  const number = Math.floor(index / stepsPerLesson) + 1;
  const lesson = lessons[number - 1];
  const position = index % stepsPerLesson;
  const step = lesson.steps[position];
  const review = index < learner.completed;
  page(`<div class="study wrap">
    <div class="row top"><button id="back">${icon('left')} Lessons</button>
    <button id="coach">${icon('star')} AI coach</button>
    ${'speechSynthesis' in window ? `<button id="listen">${icon('sound')} Listen</button>` : ''}</div>
    <small role="status" id="audio-note"></small>
    <div class="row step-cap"><span>${review ? `Looking back: lesson ${number}` : `Lesson ${number} of 12`}</span><span>Step ${position + 1} of 4</span></div>
    <div class="progress-dots" aria-hidden="true">${lesson.steps.map((_, i) => `<i class="${i < position ? 'done' : i === position ? 'now' : ''}"></i>`).join('')}</div>
    <section class="paper task">
      <p class="topic">${icon(lesson.icon)} ${lesson.name}</p>
      <h1>${step.title}</h1>
      <p class="lead-in">${forDevice(step.intro)}</p>
      <div id="exercise"></div>
      <div id="save"></div>
      <div id="next"></div>
    </section>
    ${position ? `<button id="previous">${icon('left')} Previous step</button>` : ''}
  </div>`);
  const screen = view;
  const who = learner;
  const here = () => view === screen && learner === who;
  const finalStep = position === stepsPerLesson - 1;
  $('#back').onclick = home;
  $('#coach').onclick = () => openCoach(number);
  if ($('#listen')) $('#listen').onclick = listen;
  if (position) $('#previous').onclick = () => openStep(index - 1);

  const root = $('#exercise');

  const restart = () => {
    delete work.trail[index + 1];
    saveWork();
    openStep(index);
  };
  const showNext = quiet => {
    $('#next').replaceChildren(
      make('button', { type: 'button', class: quiet === true ? 'secondary wide' : 'primary wide', onclick: () => finalStep ? milestone(index) : openStep(index + 1) }, finalStep ? 'Finish the lesson' : quiet === true ? 'Skip to the next step' : 'Next step', svg('right')),
      work.trail[index + 1]?.done.length ? make('button', { type: 'button', class: 'wide', onclick: restart }, 'Do this step again') : '');
  };
  if (review) showNext(true);

  const activity = task(root, index + 1, screen);
  let passed = false;
  try {
    await step.run(activity);
  } catch (error) {
    if (!here()) return;
    if (error !== skipped) {
      console.error(error);
      return root.append(make('p', { role: 'alert' }, 'Something went wrong in this step.'),
        make('button', { type: 'button', class: 'secondary wide', onclick: restart }, 'Do this step again'));
    }
    passed = true;
  }
  if (!here()) return;

  const status = $('#save');
  async function save() {
    const note = activity.note && activity.note !== who.notebook[number] && (!review || activity.fresh) ? activity.note : '';
    if (!note && who.completed > index) return showNext();
    status.replaceChildren(make('p', { class: 'saved', role: 'status' }, 'Saving…'));
    try {
      if (note) who.notebook = (await request('saveNote', { lesson: number, text: note })).notebook;
      if (who.completed <= index) who.completed = (await request('progress', { step: index + 1 })).completed;
    } catch (error) {
      if (!here()) return;
      if (error.status === 401) return signOut(error.message);
      return status.replaceChildren(make('p', { role: 'alert' }, `Not saved yet. ${error.message}`),
        make('button', { type: 'button', class: 'primary wide', onclick: save }, 'Save again'));
    }
    if (here()) {
      status.replaceChildren(make('p', { class: 'saved', role: 'status' }, svg('tick'), passed ? 'Skipped for now. You can come back to it from Lessons' : note ? 'Saved, and your note is in My notebook' : 'Saved'));
      showNext();
    } else if (learner === who && $('#resume')) home();
  }
  save();
}

function milestone(index) {
  const number = (index + 1) / stepsPerLesson;
  const final = number === lessons.length;
  page(`<div class="study wrap"><section class="paper milestone">
    ${badge('award')}<p class="eyebrow">Lesson ${number} of 12 complete</p>
    <h1>${final ? 'You’ve completed the course!' : lessons[number - 1].name}</h1>
    <p>${forDevice(lessons[number - 1].skill)}</p>
    <div id="my-notes"></div>
    <progress max="${total}" value="${learner.completed}" aria-label="Overall progress"></progress>
    <p class="saved">${icon('tick')} ${learner.completed} of ${total} steps saved</p>
    <p>${final ? 'Tomorrow, give AI one real job from your day.' : `Up next: <strong>${lessons[number].name}</strong>`}</p>
    <button class="primary wide" id="more">${final ? 'Open my routines' : `Start lesson ${number + 1}`} ${icon('right')}</button>
    <button id="back">Back to lessons</button>
  </section></div>`);
  const notes = noteList().filter(([n]) => final || n === number);
  if (notes.length) $('#my-notes').append(make('h2', {}, final ? 'Your notes from each lesson' : 'In your words'),
    ...notes.map(([n, lesson, text]) => make('div', { class: 'recall' }, final ? make('b', {}, `${n}. ${lesson.name}`) : '', make('p', {}, text))));
  $('#back').onclick = home;
  $('#more').onclick = () => final ? shortcuts() : openStep(index + 1);
}

async function restore() {
  if (!token) return auth(!getPref('returning'));
  page('<p class="centre" role="status">Finding your saved step…</p>');
  try {
    learner = await request('me');
    loadWork();
    home();
  } catch (error) {
    if (error.status === 401) return signOut(error.message);
    page('<section class="centre"><p role="alert"></p><button class="primary" id="retry">Try again</button></section>');
    $('main p').textContent = error.message;
    $('#retry').onclick = restore;
  }
}

// An open tab can outlive a release, so the course looks for a newer copy whenever a reload would lose nothing.
const versionIn = text => text.match(/app\.js\?v=(\w+)/)?.[1];
const running = versionIn($('script[src*="app.js"]').getAttribute('src'));
async function update() {
  const safe = () => !modal.open && !pending && ($('#resume') || ($('#login') && !$('#name').value && !$('#password').value));
  if (!safe()) return;
  try {
    const response = await fetch('index.html', { cache: 'no-store' });
    const latest = response.ok && versionIn(await response.text());
    if (!latest || latest === running || sessionStorage.getItem(key + 'updated') === latest || !safe()) return;
    sessionStorage.setItem(key + 'updated', latest);
    saveWork();
    location.reload();
  } catch { /* The copy already open still works. */ }
}

async function refreshHome() {
  if (!learner || !$('#resume') || modal.open) return;
  const screen = view;
  try {
    const latest = await request('me');
    if (screen !== view || modal.open) return;
    learner.notebook = latest.notebook;
    if (latest.completed > learner.completed) {
      learner.completed = latest.completed;
      home();
    }
  } catch (error) {
    if (screen !== view) return;
    if (error.status === 401) return signOut(error.message);
    $('.status-line span').textContent = 'Could not refresh. Check your connection and open the course again.';
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    update();
    return refreshHome();
  }
  stopReading();
  saveWork();
});
window.addEventListener('pagehide', saveWork);
window.addEventListener('popstate', () => { if (learner) home(); });
window.addEventListener('pageshow', event => { if (event.persisted && !$('#exercise')) restore(); });
window.addEventListener('storage', event => { if (event.key === key + 'access') location.reload(); });
restore();

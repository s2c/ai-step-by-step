'use strict';

const $ = selector => document.querySelector(selector);
const main = $('#main');
const modal = $('#modal');
const api = 'https://ai-pathshala-s2c.azurewebsites.net/api/course/';
const stepsPerLesson = 4;
const total = lessons.length * stepsPerLesson;
const key = 'pathshala.v1.';
let learner;
let notes = {};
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
  mic: 'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0Zm-4 5a7 7 0 0 0 14 0m-7 7v4m-3 0h6',
  phone: 'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2ZM10 18h4',
  edit: 'm4 16 13-13 4 4L8 20l-5 1zM14 6l4 4',
  letter: 'M2 5h20v14H2zm0 0 10 8L22 5',
  note: 'M5 2h10l4 4v16H5zM9 9h6m-6 4h6m-6 4h4',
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
    $('#storage').textContent = 'This browser blocks storage. You may need to sign in again next time.';
  }
}
let token = getPref('access');
document.documentElement.classList.toggle('large', getPref('large') === 'yes');
const storageWarning = document.createElement('p');
storageWarning.id = 'storage';
storageWarning.setAttribute('role', 'status');
main.before(storageWarning);

async function request(action, body = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  let response, data;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    response = await fetch(api + action, {
      method: 'POST', body: JSON.stringify(body), headers, signal: controller.signal, cache: 'no-store'
    });
    data = await response.json();
  } catch {
    throw new Error('Could not connect. Check your internet and try again.');
  } finally { clearTimeout(timer); }
  if (!response.ok) {
    const error = new Error(data.error || 'The course is unavailable right now. Please retry.');
    error.status = response.status;
    throw error;
  }
  if (!Number.isInteger(data.completed) || data.completed < 0 || data.completed > total ||
      !/^[a-zA-Z0-9_]{3,24}$/.test(data.name) || (['register', 'login'].includes(action) && !data.token) ||
      (action === 'coach' && (typeof data.answer !== 'string' || !data.answer.trim()))) {
    throw new Error('Could not confirm your progress. Please try again.');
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
  if (reading) {
    reading = null;
    speechSynthesis.cancel();
    if ($('#listen')) $('#listen').innerHTML = `${icon('sound')} Listen`;
  }
}

function page(html) {
  view++;
  stopReading();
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
  modal.showModal();
  modal.scrollTop = 0;
}

function caseCheck(lesson) {
  const checks = {
    1: `${rupees(runTotal)} total − ${rupees(invoices[0].amount)} held once = ${rupees(runTotal - invoices[0].amount)} for review.`,
    5: `A: 20 × ₹1,800 + ₹2,000 = ${rupees(20 * 1800 + 2000)}. B: 20 × ₹1,850 = ${rupees(20 * 1850)}. Only A delivers within a week.`,
    12: `On time: ₹40,000 + ₹25,000 − ₹60,000 = ${rupees(40000 + 25000 - 60000)} left. Late: ₹60,000 due − ₹40,000 available = ${rupees(60000 - 40000)} short.`
  };
  return checks[lesson] ? `<details class="case-check" ${learner.completed > (lesson - 1) * stepsPerLesson ? 'open' : ''}>
    <summary>${icon('calc')} Check the original case</summary><p>${checks[lesson]}</p>
    <small>Calculated by the course, not AI. If you changed the figures, recalculate them separately.</small></details>` : '';
}

function openCoach(lesson, draft) {
  if (!coachSession || coachSession.lesson !== lesson || (draft && draft !== coachSession.previous?.question)) {
    coachSession = { lesson, input: draft || '' };
  }
  const session = coachSession;
  const example = lesson === 1 ? 'What evidence should I ask the supplier for?' : 'How could I make this request clearer?';
  popup('AI coach', `
    <p class="coach-topic">${icon('star')} Live · GPT-5.5 · Azure OpenAI</p>
    <p class="coach-context">${lessons[lesson - 1].name}</p>
    <div id="exchange" hidden>
      <div class="my-question"></div>
      <div class="coach-answer"><strong>AI reply</strong><p id="answer" aria-live="polite"></p>${copyButton('Copy reply')}</div>
      ${caseCheck(lesson)}
      <button id="fresh">Start a new question</button>
    </div>
    <label for="ask-text" id="ask-label">Ask in your own words</label>
    <textarea id="ask-text" maxlength="1200" rows="4"></textarea>
    <small>Use made-up details. Your message and the last exchange go to Azure OpenAI. The coach can be wrong. It can’t browse, send or schedule.</small>
    <p id="coach-error" role="alert"></p>
    <button id="ask" class="primary wide"></button>`);
  const input = $('#ask-text');
  const submit = $('#ask');
  const error = $('#coach-error');
  const exchange = $('#exchange');
  const copy = $('#exchange .copy');
  $('#done').textContent = 'Back to course';
  wireCopy(exchange);
  function render() {
    if (!modal.open || !input.isConnected) return;
    const previous = session.previous;
    exchange.hidden = !previous;
    if (previous) {
      $('#exchange .my-question').textContent = previous.question;
      $('#answer').textContent = previous.answer;
      copy.innerHTML = `${icon('copy')} Copy reply`;
      copy.nextElementSibling.textContent = '';
    }
    $('#ask-label').textContent = previous ? 'Ask a follow-up' : 'Ask in your own words';
    input.placeholder = previous ? 'What would you change or check?' : example;
    input.value = session.input;
    input.readOnly = !!session.busy;
    submit.disabled = $('#fresh').disabled = !!session.busy;
    submit.textContent = session.busy ? 'Thinking…' : previous ? 'Ask a follow-up' : 'Ask AI';
    error.textContent = session.error || '';
  }
  input.oninput = () => { session.input = input.value; };
  $('#fresh').onclick = () => {
    session.previous = undefined;
    session.input = '';
    session.error = '';
    render();
    input.focus();
  };
  submit.onclick = async () => {
    const question = input.value.trim();
    if (!question) {
      error.textContent = 'Type your question, or tap the microphone on your keyboard and speak.';
      return input.focus();
    }
    if (session.busy) return;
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
    if (modal.open && input.isConnected) {
      if (session.error) error.scrollIntoView({ block: 'nearest' });
      else $('#answer').scrollIntoView({ block: 'center' });
    }
  };
  render();
}

function help() {
  popup('How to use this course', `${learner
    ? `<p>Tap the green button to continue. Do one small task at a time. A hint means you can try again. There is no timer or mark.</p>
       <p>Wait for “Saved” before leaving. Tap <b>Lessons</b> to see your progress or repeat a completed lesson.</p>
       <p>Tap <b>Listen</b> to hear a step if your device supports it. Tap <b>A+</b> to enlarge the text.</p>`
    : `<p><b>First visit:</b> choose a username and a new password of at least 6 characters. It can be just 6 digits. Tap <b>Create account</b>.</p>
       <p><b>Returning:</b> tap <b>Sign in</b> and use the same details on your phone or computer. If you see a lesson list, you are already signed in.</p>
       <p>Keep your details safe. There is no email or password reset. Never reuse your banking password.</p>`}
    <p>Tap <b>AI coach</b> for a hint or ask a question in your own words. Try <b>Improve my prompt</b> to get feedback. A follow-up uses the last question and reply, not your full history.</p>
    <p>ChatGPT and Google Alerts use their own accounts. Live web research and scheduling happen there, not in the coach.</p>
    <p>Tap <b>Copy message</b>, open the named tool, touch and hold its message box, then tap <b>Paste</b>. Return here with your browser tabs or recent apps.</p>
    <p>Use fictional examples. Only questions you submit to the coach and the last exchange go to Azure OpenAI with the lesson topic. Your progress is separate from your practice text.</p>`);
}

$('#privacy').onclick = () => popup('Your privacy', `
  <p>Choose a nickname, not an email, PAN or client name. The course stores your username, a salted password hash, sign-in records and completed step count in Azure in India.</p>
  <p>Saving progress sends the step number, not your working notes. If you ask the AI coach, the server forwards your question, lesson context and last exchange to Azure OpenAI. Global processing may occur outside India. The course does not store conversations in the progress database.</p>
  <p>Only use made-up examples. A reply may be wrong. This browser remembers your sign-in and text size. Sign out on shared devices.</p>
  <p>GitHub Pages and Azure may process connection information. Your phone’s voice features and external sites such as ChatGPT have their own privacy settings. Never practise with confidential information.</p>`);

$('#sources').onclick = () => popup('Course notes & sources', `
  <p>Reviewed 24 December 2026. These are fictional business examples, not tax advice. Product screens and rules can change.</p>
  <h3>Using AI at work</h3>
  <p>Start with a task from your prompt book. Tell the assistant who will read the result and how you want it laid out. Follow up with “Make it shorter” or “Show me the figures behind that total”.</p>
  <p>Use made-up details for practice. Check dates and amounts against the original records before sending a message.</p>
  <p>${link('https://taxinformation.cbic.gov.in/', 'CBIC: official GST notifications')}</p>
  <h3>Using chat and voice</h3>
  <p>${link('https://chatgpt.com/download/', 'Official ChatGPT apps')}</p>
  <p>${link('https://help.openai.com/en/articles/12677804-what-is-chatgpt-faq', 'OpenAI: starting a chat')}</p>
  <p>${link('https://help.openai.com/en/articles/8313428-does-chatgpt-tell-the-truth', 'OpenAI: checking answers')}</p>
  <p>${link('https://help.openai.com/en/articles/9237897-searching-the-web-with-chatgpt', 'OpenAI: web search and sources')}</p>
  <p>${link('https://support.google.com/websearch/answer/4815696?hl=en', 'Google: create and edit alerts')}</p>
  <p>${link('https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt', 'OpenAI: scheduled tasks')}</p>
  <p>${link('https://support.google.com/gemini/answer/17094710?hl=en-IN', 'Google: schedules in Gemini')}</p>
  <p>${link('https://support.google.com/gboard/answer/2781851?hl=en', 'Google: voice typing')}</p>
  <p>${link('https://support.apple.com/guide/iphone/dictate-text-iph2c0651d2/ios', 'Apple: dictation')}</p>`);

function account() {
  popup('Your account', `<p>Signed in as <strong>${learner.name}</strong></p>
    <p>${learner.completed} of ${total} steps saved. Use the same username and password on your other device.</p>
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
      button.textContent = 'Try sign out again';
      $('#logout-error').textContent = error.message;
    }
  };
}

function signOut(message = '') {
  token = null;
  learner = null;
  notes = {};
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
        <p class="eyebrow">Your first case · 4 minutes</p>
        <h1>Would you<br><em>pay ₹56,000?</em></h1>
        <p class="lead">AI says all four bills are ready to pay. Your client wants a second opinion. Can you spot what it missed?</p>
      </div>${art}
    </section>
    <section class="paper signup" aria-labelledby="entry">
      <h2 id="entry">${create ? 'Create your account' : 'Welcome back'}</h2>
      <div class="switch">${create ? 'Already registered?' : 'New here?'} <button id="switch">${create ? 'Sign in' : 'Create account'}</button></div>
      <form id="login" novalidate>
        <label for="name">Username</label>
        <input id="name" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="24" placeholder="${create ? 'Choose a name, no spaces' : 'Enter your username'}" required>
        <label for="password">Password</label>
        <div class="pass"><input id="password" name="password" type="password" autocomplete="${create ? 'new' : 'current'}-password" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="128" placeholder="${create ? 'At least 6 characters' : 'Enter your password'}" required>
          <button type="button" id="show" aria-label="Show password">Show</button></div>
        ${create ? '<small>Just 6 digits is fine. Use a new password you’ll remember.</small>' : ''}
        <p role="alert" id="error"></p>
        <button class="primary wide" id="submit">${create ? 'Create account & start' : action} ${icon('right')}</button>
      </form>
      <p class="save-info">${icon('tick')} Progress saves across devices</p>
    </section>
  </div>`);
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
      if (create) {
        history.replaceState({ home: true }, '');
        openStep(0);
      } else home();
    } catch (error) {
      $('#error').textContent = error.message;
      $('#switch').disabled = $('#submit').disabled = false;
      $('#submit').textContent = action;
    } finally { pending = false; }
  };
}

const badge = name => `<span class="badge">${icon(name)}</span>`;
function home() {
  history.replaceState({ home: true }, '');
  const count = learner.completed;
  const n = Math.floor(count / stepsPerLesson);
  const finished = count === total;
  const headline = finished ? 'Course complete!' : lessons[n].name;
  const cta = finished ? 'Open my prompt book' : count ? 'Continue learning' : 'Review the four bills';
  page(`<section class="dashboard wrap">
    <div class="hero">
      <div><p class="eyebrow">${finished ? 'All 12 lessons complete' : `Lesson ${n + 1} of ${lessons.length} · Step ${count % 4 + 1} of 4`}</p>
        <h1>${headline}</h1>
        <p>${finished ? 'Choose a business task from your prompt book or revisit any lesson.' : count ? 'Your progress is saved. Take the next step when you’re ready.' : 'The AI assistant says every bill is ready to pay. Your client wants a second opinion.'}</p>
        <button class="primary" id="resume">${cta} ${icon('right')}</button>
      </div>${art}
    </div>
    <div class="row progress-title"><h2>Your progress</h2><strong>${n} of 12 lessons</strong></div>
    <progress aria-label="Course progress" max="${total}" value="${count}"></progress>
    <div class="row status-line"><span>${icon('tick')} ${count} of ${total} steps saved</span>
      <button id="coach">${icon('star')} AI coach</button><button id="guide">${icon('book')} Prompt book</button></div>
    <div class="modules">${parts.map((part, p) => `<section><h3>${part}</h3><div class="paper module">
      ${lessons.slice(p * 3, p * 3 + 3).map((lesson, i) => {
        const j = p * 3 + i;
        const status = j < n ? 'done' : j === n ? 'current' : 'later';
        return `<button class="lesson ${status}" data-lesson="${j}" ${j > n ? 'disabled' : ''}>${badge(lesson.icon)}
          <span>${j + 1}. ${lesson.name}<small>${j < n ? 'Complete · Review' : j === n ? 'Up next · ' + lesson.time + ' min' : lesson.time + ' min · After lesson ' + j}</small></span>
          ${icon(j < n ? 'tick' : j === n ? 'next' : 'lock')}</button>`;
      }).join('')}</div></section>`).join('')}</div>
  </section>`);
  $('#resume').onclick = finished ? guide : () => openStep(learner.completed);
  $('#coach').onclick = () => openCoach(Math.min(n + 1, lessons.length));
  $('#guide').onclick = guide;
  document.querySelectorAll('[data-lesson]').forEach(btn => {
    const i = Number(btn.dataset.lesson);
    btn.onclick = () => openStep(i === n ? count : i * 4);
  });
}

function copyButton(label = 'Copy message') {
  return `<button class="copy secondary">${icon('copy')} ${label}</button><small role="status"></small>`;
}
function wireCopy(container) {
  container.querySelectorAll('.copy').forEach(button => {
    button.onclick = async () => {
      const source = button.previousElementSibling;
      const text = source.value ?? source.textContent;
      if (!text.trim()) {
        button.nextElementSibling.textContent = 'Enter your message first.';
        return;
      }
      try {
        await navigator.clipboard.writeText(text);
        button.innerHTML = `${icon('tick')} Copied`;
        button.nextElementSibling.textContent = 'Touch and hold where you want the text, then tap Paste.';
      } catch {
        button.nextElementSibling.textContent = 'Copy is unavailable. Type the message or use your keyboard microphone instead.';
      }
    };
  });
}

function recipe([label, text]) {
  return `<details><summary>${label}</summary><textarea rows="5" aria-label="Edit example: ${label}">${text}</textarea>${copyButton()}</details>`;
}

function guide() {
  popup('Your business prompt book', `<p>Tap a task, edit the wording for your own business, then copy it into your AI chat. Leave out client identifiers.</p>
    ${recipes.map(recipe).join('')}
    <p>${link(chat[1], 'Open ChatGPT')}</p>
    <p>${link(alerts[1], 'Open Google Alerts')}</p>
    <p><strong>Before using a reply:</strong> check the original, recalculate figures and review anything you send.</p>`);
  wireCopy(modal);
}

function toolHelp(mode) {
  if (mode === 'install') return `<details><summary>Prefer an app?</summary>
    <p>Use the official ChatGPT app by OpenAI. Tap Install on ${link('https://play.google.com/store/apps/details?id=com.openai.chatgpt', 'Android')} or Get on ${link('https://apps.apple.com/app/chatgpt/id6448311069', 'iPhone')}. Open it and sign in. The web version works too.</p></details>`;
  if (mode === 'schedule' || mode === 'manage') return `<details><summary>${mode === 'schedule' ? 'No Scheduled option? Try Gemini' : 'Using Gemini instead?'}</summary>
    <p>Use only one service. ${link('https://gemini.google.com/', 'Open Gemini')} with a personal Google account. Tasks require Gemini History to be on and may not be available for every account.</p>
    ${mode === 'schedule' ? '<p>Tap <b>Task</b> near the message box. Paste the same request, select a weekly daytime window if prompted, and submit. Look for the saved schedule.</p>' : ''}
    <p>In a browser, open Gemini’s menu → <b>Scheduled</b>. Find the active task. Check or edit the timing. Look under the three dots for <b>Run now</b> to test it, or pause it there.</p>
    <p>If neither tool offers scheduling, use the weekly Google Alert you created in lesson 9. The email is automatic, but you will run the AI brief yourself.</p>
    <button id="manual" class="secondary wide">Use my weekly alert instead</button></details>`;
  return '';
}

const observations = {
  install: ['Which question would you ask first?', 'A few words from your agenda'],
  idea: ['What idea will you test?', 'A few words from the answer'],
  trial: ['What would you do on Monday?', 'Name one first action'],
  compare: ['How much does A cost with delivery?', 'Enter the total in rupees'],
  opening: ['Your preferred opening line', 'Use fictional details'],
  guess: ['What did the assistant actually say?', 'Weekday or Not stated'],
  research: ['What did you find?', 'Headline or “No verified update”'],
  source: ['Public notice title or link', 'Paste or type what you opened'],
  briefAction: ['What should a client do next?', 'One action or “Not stated”'],
  scenario: ['Friday shortfall if the receipt is late', 'Enter the amount in rupees'],
  owner: ['What is the first call you would make?', 'Who and why?'],
  schedule: ['Name shown in the saved task', 'Read it from the task list'],
  manage: ['When does it run next?', 'Day and time window'],
  manual: ['Topic shown under My Alerts', 'Your saved alert topic'],
  frequency: ['How often is it set to run?', 'Read the frequency in Google Alerts']
};

const coaching = {
  compare: ['What should AI compare?', 'Ask for the total cost and who can deliver in time.'],
  actions: ['How should the team see the work?', 'Ask for a list with a person and a due date for each task.'],
  research: ['Which GST topic interests you?', 'For example, e-invoicing or input tax credit.', 'Focus on: '],
  excel: ['What rule should the formula use?', 'Ask it to show “Call” only after 30 days and only for a positive balance.'],
  preview: ['What do you want in your weekly briefing?', 'For example, credit for small manufacturers.', 'Give priority to: '],
  scenario: ['What should AI work out?', 'Ask about the Friday balance if the receipt moves to next Monday.'],
  owner: ['What should the owner get?', 'Ask for a short action plan with two calls to make.']
};

function manualBrief(mode) {
  const setup = mode === 'schedule';
  return live(setup ? 'Use a weekly email instead' : 'Check your email alert',
    'This alternative sends matching links automatically. It does not run ChatGPT for you.', setup ? briefing : '',
    setup ? ['Copy this briefing request into a note on your phone.', 'Open Google Alerts. Find your topic from lesson 9 and check that it is still listed.']
      : ['Open Google Alerts. Tap the pencil beside your topic. Confirm At most once a week and the email address. Save any changes.',
         'When a matching email arrives, open the article. Run your saved request in ChatGPT and check the links.'],
    setup ? 'I saved my request' : 'I checked my alert', 'Only the news alert is automated. To stop it, use the bin beside the alert in Google Alerts.',
    alerts, setup ? 'manual' : 'frequency');
}

function exercise(s, lessonNumber) {
  if (s.kind === 'ledger' || s.kind === 'matching') {
    const review = s.kind === 'ledger';
    return `<div class="caseboard">
      ${review ? '<div class="case-top">Practice payment run <small>Nothing will be paid</small></div>' :
        `<div class="case-top">Practice rule <small>Tap to add or remove a field</small></div>
         <div class="rule-fields"><button data-field="supplier" aria-pressed="false">Supplier</button><button data-field="ref" aria-pressed="true">Invoice no.</button></div>`}
      ${invoices.map((b, i) => {
        const line = `<span>${b.supplier}<small>Invoice ${b.ref}</small></span><strong>${rupees(b.amount)}</strong>`;
        return review ? `<button class="bill" data-bill="${i}" aria-pressed="false">${line}<span class="hold">Hold</span></button>` :
          `<div class="bill" data-bill="${i}">${line}<span class="hold"></span></div>`;
      }).join('')}
      <div id="case-total" aria-live="polite"></div></div>
      <button id="check" class="primary wide">${review ? 'Check my payment run' : 'Check my rule'}</button>`;
  }
  if (s.kind === 'live') {
    const [tool, url] = s.tool;
    const observation = observations[s.help];
    const coach = coaching[s.help];
    const inCourse = [3, 4, 5, 6, 7, 10, 12].includes(lessonNumber);
    return `<div class="tag">${icon('open')} ${inCourse ? 'Real task · AI coach or ChatGPT' : `Real task · ${tool}`}</div>
      ${coach ? `<label for="instruction">${coach[0]}</label><small>${coach[1]}</small>
        <textarea id="instruction" rows="2" maxlength="350" placeholder="Type or dictate your instruction"></textarea>` : ''}
      ${s.prompt ? `<div class="sample"><label for="live-text">${s.tool === alerts ? 'Topic to follow' : 'Your message · Edit as you like'}</label>
        <textarea id="live-text" rows="4" maxlength="1200"></textarea>${copyButton()}</div>` : ''}
      ${inCourse ? `<button class="primary wide" id="run-here">${icon('star')} Try my message here</button>
        <p class="example">${s.instructions.at(-1)}</p><details><summary>Use ChatGPT instead</summary>` : ''}
      <a class="launch" href="${url}" target="_blank" rel="noopener noreferrer">Open ${tool} ${icon('open')}</a>
      <ol class="instructions">${s.instructions.map(item => `<li>${item}</li>`).join('')}</ol>
      ${inCourse ? '</details>' : ''}
      ${toolHelp(s.help)}
      <div class="return"><strong>${inCourse ? 'Your turn' : 'Back in the course'}</strong>
      ${observation ? `<label for="observed">${observation[0]}</label><input id="observed" autocomplete="off" maxlength="350" placeholder="${observation[1]}">` : ''}
      <small>${inCourse ? 'Check the answer yourself before continuing.' : `Confirm what you did. The course cannot see your ${tool} activity.`}</small>
      <button class="primary wide" id="tried">${s.confirm} ${icon('tick')}</button></div>`;
  }
  if (s.kind === 'write') {
    return `<label for="entry-text">${s.label}</label><input id="entry-text" maxlength="180" placeholder="Type or use your keyboard mic" autocomplete="off">
      <small class="example">For example: ${s.example}</small>
      <div class="sample"><strong>Your working draft</strong><p id="built">Your words will appear here.</p>${copyButton()}
        <button class="secondary wide" id="improve" hidden>${icon('star')} Improve my prompt</button></div>
      <button id="check" class="primary wide">Use my draft ${icon('right')}</button>`;
  }
  if (s.kind === 'repair') {
    return `<div class="sample"><strong>Original information</strong><p>${s.source}</p></div>
      <label for="correction">${s.label}</label>
      <input id="correction" ${s.numeric ? 'inputmode="numeric"' : ''} autocomplete="off" maxlength="80" value="${s.start}">
      <button class="primary wide" id="check">Check my correction</button>`;
  }
  if (s.kind === 'lab') {
    const [min, max, initial, step] = s.range;
    return `<div class="experiment"><div class="tag">${icon('calc')} Working example · Updates as you move</div>
      <label for="range">${s.label}: <output id="amount" for="range">${initial}</output></label>
      <div class="row slider"><button id="minus" aria-label="Decrease">−</button>
      <input type="range" id="range" min="${min}" max="${max}" value="${initial}" step="${step}">
      <button id="plus" aria-label="Increase">+</button></div>
      <div class="sample"><p id="result" aria-live="polite"></p>${s.carry ? copyButton('Copy my draft') : ''}</div></div>
      <button class="primary wide" id="check">Check the result</button>`;
  }
  if (s.kind === 'trim') {
    return `<div class="phrases">${s.phrases.map(phrase => `<button aria-pressed="false">${phrase}</button>`).join(' ')}</div>
      <div class="sample"><strong>Your revised message</strong><p id="revised" aria-live="polite"></p></div>
      <button class="primary wide" id="check">Check the draft</button>`;
  }
  throw new Error('Unsupported course activity: ' + s.kind);
}

function listen() {
  if (reading) return stopReading();
  const text = [...main.querySelectorAll('h1,.question p,.question label,.bill,.rule-fields button,#case-total,.phrases button,.sample strong,#live-text,li,#feedback p')];
  const speech = new SpeechSynthesisUtterance([...new Set(text.map(node => node.value || node.innerText))].join('. '));
  reading = speech;
  speech.lang = 'en-IN';
  speech.rate = 0.9;
  $('#listen').textContent = 'Stop reading';
  speech.onend = () => { if (reading === speech) stopReading(); };
  speech.onerror = () => {
    if (reading !== speech) return;
    stopReading();
    $('#audio-note').textContent = 'Audio is unavailable on this device. You can use A+ for larger text.';
  };
  speechSynthesis.speak(speech);
}

function openStep(index) {
  if (index >= total || index > learner.completed) return home();
  if (history.state?.home) history.pushState({ lesson: true }, '');
  const lessonNumber = Math.floor(index / stepsPerLesson) + 1;
  const lesson = lessons[lessonNumber - 1];
  const pos = index % 4;
  const original = lesson.steps[pos];
  const s = notes.manualBrief && ['schedule', 'manage'].includes(original.help) ? manualBrief(original.help) : original;
  const review = index < learner.completed;
  page(`<div class="study wrap">
    <div class="row top"><button id="back">${icon('left')} Lessons</button>
    <button id="coach">${icon('star')} AI coach</button>
    ${'speechSynthesis' in window ? `<button id="listen">${icon('sound')} Listen</button>` : ''}</div>
    <small role="status" id="audio-note"></small>
    <div class="row step-cap"><span>${review ? 'Review' : 'Lesson'} ${Math.floor(index / 4) + 1} of 12</span><span>Step ${pos + 1} of 4</span></div>
    <div class="progress-dots" aria-hidden="true">${lesson.steps.map((_, i) => `<i class="${i < pos ? 'done' : i === pos ? 'now' : ''}"></i>`).join('')}</div>
    <section class="paper task">
      <p class="topic">${icon(lesson.icon)} ${lesson.name}</p>
      <h1>${s.title}</h1>
      <div class="question"><p>${s.intro}</p><div id="exercise">${exercise(s, lessonNumber)}</div></div>
      <div id="feedback" role="status"></div>
      <div id="save" aria-live="polite"></div>
      <div id="next"></div>
    </section>
    ${pos ? `<button id="previous">${icon('left')} Previous step</button>` : ''}
  </div>`);
  const screen = view;
  let solved = false;
  $('#back').onclick = home;
  $('#coach').onclick = () => openCoach(lessonNumber);
  if ($('#improve')) $('#improve').onclick = () => openCoach(lessonNumber,
    `Help me improve this business prompt. Give one specific suggestion, then show a better version without adding facts:\n${$('#built').textContent}`);
  if ($('#run-here')) $('#run-here').onclick = () => openCoach(lessonNumber, $('#live-text').value.trim());
  if ($('#listen')) $('#listen').onclick = listen;
  if ($('#previous')) $('#previous').onclick = () => openStep(index - 1);
  const reveal = node => {
    if (node.getBoundingClientRect().bottom > window.innerHeight - 18) node.scrollIntoView({ block: 'end' });
  };
  function hint(text) {
    stopReading();
    $('#feedback').innerHTML = `<div class="hint"><strong>Try again</strong><p>${text}</p></div>`;
    reveal($('#feedback'));
  }
  async function finish(feedback = s.good) {
    if (solved) return;
    solved = true;
    stopReading();
    $('#exercise').querySelectorAll('button:not(.copy, #improve, #run-here),input').forEach(el => { el.disabled = true; });
    $('#exercise').querySelectorAll('textarea').forEach(el => { el.readOnly = true; });
    $('#feedback').innerHTML = `<div class="good"><strong>${icon('tick')} ${s.kind === 'repair' || s.kind === 'trim' || s.kind === 'ledger' ? 'What the AI missed' : 'Step complete'}</strong><p></p></div>`;
    $('#feedback .good p').textContent = feedback;
    if (index === 0 || index === 3) {
      const ask = document.createElement('button');
      ask.className = 'secondary wide coach-invite';
      ask.innerHTML = `${icon('star')} ${index === 0 ? 'Discuss this case with AI' : 'Get feedback on my draft'}`;
      ask.onclick = () => openCoach(lessonNumber, index === 0 ? undefined :
        `Review this supplier message. Does it make any assumptions? Suggest one change and a revised draft:\n${$('#result').textContent}`);
      $('#feedback .good').append(ask);
    }
    await save();
  }
  async function save() {
    const status = $('#save');
    if (!review && learner.completed <= index) {
      const currentUser = learner;
      status.textContent = 'Saving your step…';
      reveal(status);
      try {
        const updated = await request('progress', { step: index + 1 });
        if (currentUser !== learner) return;
        learner.completed = Math.max(learner.completed, updated.completed);
        if (screen !== view) {
          if ($('#resume')) home();
          return;
        }
      } catch (error) {
        if (screen !== view) return;
        if (error.status === 401) return signOut(error.message);
        status.innerHTML = '<p role="alert"></p><button class="primary wide" id="retry">Try saving again</button>';
        status.querySelector('p').textContent = 'Save not confirmed. ' + error.message;
        $('#retry').onclick = save;
        return reveal(status);
      }
    }
    status.innerHTML = `${icon('tick')} ${review ? 'Already saved' : 'Saved'} · ${learner.completed} of ${total} steps`;
    $('#next').innerHTML = `<button class="primary wide">${pos < 3 ? 'Next step' : 'Finish lesson'} ${icon('right')}</button>`;
    $('#next button').onclick = () => pos < 3 ? openStep(index + 1) : milestone(index, review);
    reveal($('#next'));
  }
  wireCopy(main);
  if (s.kind === 'ledger') {
    const bills = [...main.querySelectorAll('.bill')];
    const held = () => bills.filter(b => b.getAttribute('aria-pressed') === 'true');
    const update = () => {
      const amount = held().reduce((sum, b) => sum + invoices[b.dataset.bill].amount, 0);
      $('#case-total').innerHTML = `<span>On hold <b>${rupees(amount)}</b></span><span>Remaining <b>${rupees(runTotal - amount)}</b></span>`;
      $('#feedback').replaceChildren();
    };
    bills.forEach(b => {
      b.onclick = () => {
        const hold = b.getAttribute('aria-pressed') === 'false';
        b.setAttribute('aria-pressed', String(hold));
        b.querySelector('.hold').textContent = hold ? 'Held' : 'Hold';
        update();
      };
    });
    update();
    $('#check').onclick = () => {
      if (!held().length) return hint('Look for the same supplier, invoice number and amount twice. Tap one of those bills.');
      if (held().length > 1) return hint('Hold just one copy of the repeated bill. Tap a held entry to release it.');
      const bill = invoices[held()[0].dataset.bill];
      if (!invoices.some(other => other !== bill && other.supplier === bill.supplier && other.ref === bill.ref && other.amount === bill.amount)) {
        return hint('Check the supplier as well as the invoice number. Tap this entry to release it and try another.');
      }
      finish();
    };
  } else if (s.kind === 'matching') {
    const fields = [...main.querySelectorAll('[data-field]')];
    const update = () => {
      const keys = fields.filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.dataset.field);
      let matches = 0;
      main.querySelectorAll('.bill').forEach((line, i) => {
        const match = keys.length && invoices.some((other, j) => i !== j && keys.every(k => invoices[i][k] === other[k]));
        line.classList.toggle('flag', !!match);
        line.querySelector('.hold').textContent = match ? 'Flag' : 'Clear';
        if (match) matches++;
      });
      const rule = keys.map(k => k === 'ref' ? 'invoice number' : k).join(' and ');
      $('#case-total').textContent = rule ? `“Flag bills with the same ${rule}.” · ${matches} flagged` : 'Add a field to start matching.';
      $('#feedback').replaceChildren();
    };
    fields.forEach(b => {
      b.onclick = () => {
        b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
        update();
      };
    });
    update();
    $('#check').onclick = () => {
      if (fields.some(b => b.getAttribute('aria-pressed') !== 'true')) {
        return hint('Suppliers can reuse invoice numbers. One supplier can also issue many bills. Combine both fields.');
      }
      finish();
    };
  } else if (s.kind === 'lab') {
    const range = $('#range');
    const update = () => {
      const n = range.valueAsNumber;
      $('#amount').textContent = n.toLocaleString('en-IN');
      $('#minus').disabled = n <= Number(range.min);
      $('#plus').disabled = n >= Number(range.max);
      $('#result').textContent = s.calculate(n);
      if (s.carry) {
        $('.copy').innerHTML = `${icon('copy')} Copy my draft`;
        $('.copy').nextElementSibling.textContent = '';
      }
      $('#feedback').replaceChildren();
    };
    range.oninput = update;
    $('#minus').onclick = () => { range.stepDown(); update(); };
    $('#plus').onclick = () => { range.stepUp(); update(); };
    update();
    $('#check').onclick = () => {
      if (!s.target(range.valueAsNumber)) return hint(s.hint);
      if (s.carry) notes[s.carry] = $('#result').textContent;
      finish();
    };
  } else if (s.kind === 'repair') {
    const input = $('#correction');
    input.onfocus = () => input.select();
    $('#check').onclick = () => {
      const value = input.value.trim();
      if (!s.accept(s.numeric ? value.replace(/[₹, ]/g, '') : value)) return hint(s.hint);
      finish();
    };
  } else if (s.kind === 'write') {
    const field = $('#entry-text');
    $('.copy').hidden = true;
    const update = () => {
      const value = field.value.trim();
      $('#built').textContent = value ? s.compose(value, notes) : 'Your words will appear here.';
      $('.copy').hidden = !value;
      $('#improve').hidden = !value;
      $('.copy').innerHTML = `${icon('copy')} Copy message`;
      $('.copy').nextElementSibling.textContent = '';
      $('#feedback').replaceChildren();
    };
    field.oninput = update;
    $('#check').onclick = () => {
      if (!field.value.trim()) return hint('Type a few words or tap the microphone on your keyboard. The example can help you start.');
      if (s.carry) notes[s.carry] = $('#built').textContent;
      finish();
    };
  } else if (s.kind === 'trim') {
    const phrases = [...main.querySelectorAll('.phrases button')];
    const kept = () => phrases.filter(b => b.getAttribute('aria-pressed') === 'false').map(b => b.textContent);
    const update = () => {
      $('#revised').textContent = kept().join(' ') + '.';
      $('#feedback').replaceChildren();
    };
    phrases.forEach(b => {
      b.onclick = () => {
        b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
        update();
      };
    });
    update();
    $('#check').onclick = () => {
      if (kept().join(' ') !== s.phrases.slice(0, 2).join(' ')) return hint(s.hint || 'Keep the request for the register. Remove the deadline and the penalty.');
      finish();
    };
  } else if (s.kind === 'live') {
    const draft = $('#live-text');
    const instruction = $('#instruction');
    if (draft) {
      const base = typeof s.prompt === 'function' ? s.prompt(notes) : s.prompt;
      const update = () => {
        $('.copy').disabled = !draft.value.trim() || !!(instruction && !instruction.value.trim());
        if ($('#run-here')) $('#run-here').disabled = $('.copy').disabled;
        $('.copy').innerHTML = `${icon('copy')} Copy message`;
        $('.copy').nextElementSibling.textContent = '';
        draft.style.height = 'auto';
        draft.style.height = `${draft.scrollHeight + 5}px`;
      };
      draft.value = base;
      draft.oninput = update;
      if (instruction) {
        instruction.oninput = () => {
          const value = instruction.value.trim();
          draft.value = value ? `${base}\n${coaching[s.help][2] || ''}${value}` : base;
          update();
        };
      }
      update();
    }
    if ($('#manual')) $('#manual').onclick = () => { notes.manualBrief = true; openStep(index); };
    $('#tried').onclick = () => {
      if (instruction && !instruction.value.trim()) return hint('Add your own instruction above before trying it in the tool.');
      if (draft && !draft.value.trim()) return hint('Your message is empty. Add your request first.');
      if (s.help === 'preview') notes.preview = draft.value;
      const field = $('#observed');
      if (field) {
        if (!field.value.trim()) return hint('Enter what you found in the tool. You can speak using your keyboard microphone.');
        notes[s.help] = field.value.trim();
        if (s.help === 'guess') {
          const answer = notes.guess.toLowerCase().replace(/[.!?]$/, '');
          if (!/^(not stated|monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/.test(answer)) {
            return hint('Enter only the weekday, or type “Not stated” if the reply said the date was missing.');
          }
          const result = answer === 'not stated' ? 'This time AI spotted the missing date.' : 'That weekday was not promised by Dev. You caught an unsupported claim.';
          return finish(`${result} ${s.good}`);
        }
        if (s.help === 'compare' || s.help === 'scenario') {
          const amount = field.value.replace(/[₹, ]/g, '');
          const expected = s.help === 'compare' ? '38000' : '20000';
          if (amount !== expected) return hint(s.help === 'compare' ? 'Multiply ₹1,800 by 20, then add one ₹2,000 delivery charge. Enter the total, not the unit price.' : 'Friday has ₹40,000 available against ₹60,000 due. Check the gap, not the whole delayed payment.');
        }
      }
      finish();
    };
  }
}

function milestone(index, review) {
  const number = (index + 1) / 4;
  const final = number === lessons.length;
  page(`<div class="study wrap"><section class="paper milestone">
    ${badge('award')}<p class="eyebrow">${review ? 'Review complete' : `Lesson ${number} of 12 complete`}</p>
    <h1>${final ? 'You’ve completed the course!' : lessons[number - 1].name}</h1>
    <p>${number === 11 && notes.manualBrief ? 'You can use an automatic email alert to start a manual AI briefing.' : lessons[number - 1].skill}</p>
    <progress max="${total}" value="${learner.completed}" aria-label="Overall progress"></progress>
    <p class="saved">${icon('tick')} ${learner.completed} of ${total} steps saved</p>
    ${recipe(recipes[number - 1])}
    ${final ? '<p>Keep your prompt book handy for your next client call or business review.</p>' : `<p>Up next: <strong>${lessons[number].name}</strong></p>`}
    <button class="primary wide" id="more">${final ? 'Open my prompt book' : `Start lesson ${number + 1}`} ${icon('right')}</button>
    <button id="back">Back to lessons</button>
  </section></div>`);
  wireCopy(main);
  $('#back').onclick = home;
  $('#more').onclick = final ? guide : () => openStep(index + 1);
}

async function restore() {
  if (!token) return auth(!getPref('returning'));
  page('<p class="centre" role="status">Finding your saved step…</p>');
  try {
    learner = await request('me');
    home();
  } catch (error) {
    if (error.status === 401) return signOut(error.message);
    page('<section class="centre"><p role="alert"></p><button class="primary" id="retry">Try again</button></section>');
    $('main p').textContent = error.message;
    $('#retry').onclick = restore;
  }
}

async function refreshHome() {
  if (!learner || !$('#resume')) return;
  const screen = view;
  try {
    const latest = await request('me');
    if (screen === view && latest.completed > learner.completed) {
      learner.completed = latest.completed;
      home();
    }
  } catch (error) {
    if (screen !== view) return;
    if (error.status === 401) return signOut(error.message);
    $('.status-line span').textContent = 'Unable to refresh. Check your connection and reopen the course.';
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') refreshHome();
  else stopReading();
});
window.addEventListener('popstate', () => { if (learner) home(); });
window.addEventListener('pageshow', event => { if (event.persisted && !$('#exercise')) restore(); });
window.addEventListener('storage', event => { if (event.key === key + 'access') location.reload(); });
restore();

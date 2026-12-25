'use strict';

const { ManagedIdentityCredential } = require('@azure/identity');
const identity = new ManagedIdentityCredential();
const topics = [
  'Review a fictional payment run. Bills: Asha Paper P104 INR 18,000; Asha Paper P209 INR 12,000; Tara Tools P104 INR 8,000; Asha Paper P104 INR 18,000. Checked totals: original 56,000 less ONE possible duplicate 18,000 leaves 38,000 for review (18,000 + 12,000 + 8,000). Do not subtract again. Give only a hint if asked for a clue.',
  'Set up a chat assistant and plan a meeting.',
  'Explain a business concept to a beginner.',
  'Generate practical ideas and design a small trial.',
  'Compare delivered prices and negotiate supplier quotes. In the 20-chair example, A: 20 x 1800 + 2000 = 38000, 5 days. B: 20 x 1850 = 37000, 12 days. Only A meets a 7-day deadline.',
  'Draft client reminders without inventing deadlines or penalties.',
  'Summarise meetings. Original note: Asha will check stock on Monday. Dev will send the ledger.',
  'Check recent business news against a dated official source.',
  'Choose search terms for Google Alerts.',
  'Explain Excel formulas and test boundary cases.',
  'Plan a weekly business briefing, scheduled separately in ChatGPT or Gemini.',
  'Compare a shop’s cash flow. In the example, Friday: 40000 + 25000 - 60000 = 5000 left if paid on time; 40000 - 60000 = 20000 short if receipt delayed to next week.'
];

function validText(text, max) {
  return typeof text === 'string' && text.trim().length > 0 && text.length <= max;
}

function coachMessages({ lesson, question, previous }) {
  if (!Number.isInteger(lesson) || lesson < 1 || lesson > topics.length || !validText(question, 1200)) return null;
  const messages = [{
    role: 'developer',
    content: `You are a practical AI tutor for an experienced Indian accountant learning to use AI. Topic: ${topics[lesson - 1]}
Respond to the learner's business or AI-learning request in plain English. Be specific, respectful and concise: under 100 words, simple lines, no Markdown tables. Do the task first. Where useful, give one improvement to their wording or one check they can perform. Use the checked figures above for the original example, not for changed scenarios. Correct errors in earlier replies. Distinguish assumptions from facts and possible errors from proven ones. Use fictional examples and ₹. Do not request private records or credentials. You have no web, email, file, payment or scheduling tools. Do not invent sources, current facts, or actions taken. Direct live research and scheduling to the relevant external tool. If asked unrelated questions, redirect to business practice.`
  }];
  if (previous !== undefined) {
    if (!previous || !validText(previous.question, 1200) || !validText(previous.answer, 1800)) return null;
    messages.push({ role: 'user', content: previous.question }, { role: 'assistant', content: previous.answer });
  }
  messages.push({ role: 'user', content: question.trim() });
  return Buffer.byteLength(JSON.stringify(messages)) <= 6400 ? messages : null;
}

async function askCoach(messages) {
  const origin = process.env.COURSE_AI_ORIGIN;
  if (!/^https:\/\/[a-z0-9-]+\.openai\.azure\.com$/i.test(origin)) throw new Error('Invalid Azure endpoint');
  const signal = AbortSignal.timeout(22000);
  const token = await identity.getToken('https://cognitiveservices.azure.com/.default', { abortSignal: signal });
  const response = await fetch(`${origin}/openai/v1/chat/completions`, {
    method: 'POST', redirect: 'error', signal,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token.token}` },
    body: JSON.stringify({
      model: 'business-coach', messages, max_completion_tokens: 360, reasoning_effort: 'none', store: false
    })
  });
  if (!response.ok) {
    const detail = response.headers.get('content-type')?.includes('json') ? await response.json() : {};
    throw Object.assign(new Error('Azure OpenAI request failed'), {
      status: response.status, code: detail.error?.code
    });
  }
  const choice = (await response.json()).choices?.[0];
  if (choice?.finish_reason !== 'stop' || !validText(choice.message?.content, 1800)) {
    throw new Error('Incomplete AI answer');
  }
  return choice.message.content.trim();
}

module.exports = { coachMessages, askCoach };

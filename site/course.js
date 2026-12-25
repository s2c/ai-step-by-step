'use strict';

// The lessons. Each step runs top to bottom, using the building blocks in activities.js.
// Hints always use a different subject, so they never contain his answer.

const chatgpt = ['ChatGPT', 'https://chatgpt.com/'];
const sheets = ['Google Sheets', 'https://sheets.new'];

const chatApps = () => fold('Prefer an app?',
  para('Install the official ChatGPT app by OpenAI, then sign in. The website works too.'),
  make('p', {}, away('https://play.google.com/store/apps/details?id=com.openai.chatgpt', 'Android app')),
  make('p', {}, away('https://apps.apple.com/app/chatgpt/id6448311069', 'iPhone app')));

const saidSoFar = answers => answers.map((answer, i) => `Reply ${i + 1}: ${answer}`).join('\n');
const sumLines = tries => commas(tries.map(x => `${x.a} × ${x.b}: AI wrote ${x.answer}, exact answer ${BigInt(x.a) * BigInt(x.b)}`).join('\n'));
const noticeFacts = 'He used the practice notice: water off in Block B, Saturday 16 January, 10 am to 1 pm; charge ₹350 per flat by 31 January; signed R. Nair.\n';

const planAsk = {
  label: 'What do you need to get done?', min: 6, keep: 'plan', button: 'Ask AI for a plan',
  help: 'Leave out names and private details.',
  hint: 'Write it the way you would say it. For example: “I have 40 minutes. I want to water the plants, ring my sister and find my old bank passbook. What order?”'
};

// Shows the plan from step 1, or asks for a new one if he has changed device.
async function planSoFar(t, title, open = true) {
  const thread = t.have('plan');
  if (thread) {
    t.thread(title, thread, open);
    return thread;
  }
  t.text('Your plan is not on this device. Ask for a new one.');
  return t.ask(planAsk);
}

// He tells AI a fact, then asks for it back in the same chat.
async function factChat(t) {
  const told = await t.ask({
    label: 'Tell AI one small fact about yourself', min: 3, button: 'Tell AI',
    hint: 'Something harmless: a dish you like, your first job, the colour of your front door.'
  });
  return t.ask({
    label: 'Now ask for that fact back', before: told, min: 3, keep: 'memory', help: 'Ask it as a full question.',
    hint: 'If the fact was about a pet, you would ask: “What is the name of my dog?”'
  });
}

async function factSoFar(t) {
  const thread = t.have('memory');
  if (thread) return thread;
  t.text('Your earlier chat is not on this device, so start one again.');
  return factChat(t);
}

const goalOf = t => t.have('goal') || 'Read the list and write to every customer who still owes money.';
const agentWork = run => `${customerText(run.list || customers)}\n${traceText(run)}`;
const routineWork = made => `Instructions: ${made.spec.job}\nAsk when: ${made.spec.pause}\nToday: ${made.input}\nResult: ${made.output.work}\nExceptions: ${made.output.exceptions}\nQuestion: ${made.output.question}`;

const parts = ['Meet the machine', 'Know where it fails', 'Put it to work', 'Let it work without you'];

const lessons = [
  {
    name: 'Plan the next hour', icon: 'clock',
    skill: 'You can ask AI for a plan, correct it, and tell your facts from its guesses.',
    steps: [
      {
        title: 'Give AI your next hour',
        intro: 'Write two or three jobs and how much time you have. AI will put them in order.',
        run: async t => {
          const thread = await t.ask(planAsk);
          await t.explain({
            question: 'Which part of this plan would not work for you, and why?', min: 4, seen: transcript(thread),
            hint: 'Look at the minutes and the order. AI has never seen your house or your road.'
          });
        }
      },
      {
        title: 'Tell it something it didn’t know',
        intro: 'You know things about your day that AI does not. Give it one and see what happens to the plan.',
        run: async t => {
          const thread = await planSoFar(t, 'Your plan so far', false);
          const next = await t.ask({
            label: 'What should AI know about your next hour?', min: 4, before: thread, keep: 'plan', button: 'Tell AI',
            hint: 'It could be a shop that opens late, a visitor on the way or a knee that hurts.'
          });
          await t.explain({
            question: 'What changed in the plan?', min: 3, seen: transcript(next),
            hint: 'Compare the order, the times and anything that was dropped.'
          });
        }
      },
      {
        title: 'Find what AI added',
        intro: 'Some of this plan came from you. Some of it did not.',
        run: async t => {
          const thread = await planSoFar(t, 'Your chat');
          await t.explain({
            question: 'Find one thing in AI’s words that you never told it.', min: 3, seen: transcript(thread),
            hint: 'Look for a number of minutes, a place, a break or an order. Then check your own messages for it.'
          });
          t.look('Where did that come from?',
            'When something is missing, AI fills the gap with **what usually goes there**. A clerk does the same if he finds a voucher with no amount and writes in the usual figure.',
            'The page looks complete, but that figure is a guess. If a detail matters, tell AI or check it yourself.');
        }
      },
      {
        title: 'Say it to a friend',
        intro: 'You show your plan to a friend. He is amazed and asks a question.',
        run: t => t.explain({
          question: 'He asks: “How did AI know all this about your day?” What do you tell him?', min: 6, note: true,
          hint: 'Which parts came from you? Where did the rest come from?'
        })
      }
    ]
  },
  {
    name: 'How AI writes', icon: 'edit',
    skill: 'You know what happens after you tap Send: one likely word, then the next.',
    steps: [
      {
        title: 'Guess the next word',
        intro: 'Type the word you think comes next. Then see the words AI was choosing between.',
        run: async t => {
          let hit = false;
          const guess = async opening => {
            const { word, words } = await t.guessWord(opening);
            hit ||= words.some(entry => matches(entry, word));
          };
          for (const opening of ['Happy birthday to', 'Every morning I drink a cup of', 'Yesterday I saw a']) await guess(opening);
          for (const opening of ['The capital of India is', 'Once upon a time there was a']) if (!hit) await guess(opening);
          t.look('This is how AI writes',
            'AI reads the words so far and gives each possible next word a score. It picks one, adds it, and starts again. Your plan in lesson 1 was written this way.',
            'It learned to score words by practising on a huge amount of text: guess the next word, check, adjust, repeat.',
            'That is why it is called a **language model**. It handles long words in pieces, so you may see part of a word in a list.');
        }
      },
      {
        title: 'Write a sentence AI’s way',
        intro: 'Now you do the picking. Each time you tap a word, AI scores the next ones.',
        run: async t => {
          await t.build({});
          t.look('AI does this picking by itself',
            'There is a little chance in each pick. That is why the same question can get a different answer tomorrow.',
            'Did one word change where your sentence was going? The same thing happens inside every AI reply.');
        }
      },
      {
        title: 'Find where AI is sure',
        intro: 'The first word on the list can score 99% or 9%. Write your own starts and find both kinds.',
        run: async t => {
          await t.hunt({ used: ['Happy birthday to', 'Every morning I drink a cup of', 'Yesterday I saw a', 'The capital of India is', 'Once upon a time there was a'] });
          t.look('What a high score means',
            'It means the word is **common** after those words. AI has not looked anything up.',
            'If many people repeat a wrong fact, the wrong word can score high. So AI can sound just as sure when it is wrong.');
        }
      },
      {
        title: 'Put a friend right',
        intro: 'Your friend has a theory about AI.',
        run: t => t.explain({
          question: 'He says: “AI is a giant book. It looks up the answer.” What would you tell him?', min: 6, note: true,
          hint: 'Think of the lists of words with scores. Was AI looking anything up?'
        })
      }
    ]
  },
  {
    name: 'Your words steer it', icon: 'letter',
    skill: 'You can brief AI so that the first draft is close to what you need.',
    steps: [
      {
        title: 'Ask in very few words',
        intro: 'Think of a message you need to send this week. Ask AI to write it, in eight words or fewer.',
        run: async t => {
          const thread = await t.ask({
            label: 'What should AI write?', min: 3, most: 8, keep: 'short', help: 'Leave out real names.',
            hint: 'For example: “Write to the landlord about a leaking tap.”'
          });
          await t.explain({
            question: 'What is missing or wrong in this draft?', min: 3, seen: transcript(thread),
            hint: 'Would the person know what happened, what you want and by when? Does it sound like you?'
          });
        }
      },
      {
        title: 'Now brief it properly',
        intro: 'Same message, new chat. This time tell AI what you would tell a new assistant.',
        run: async t => {
          const short = t.have('short');
          if (short) t.show('Last time you wrote', short[0].text);
          const brief = await t.ask({
            label: 'Ask again with the details', min: 15, keep: 'brief',
            help: 'Who is it for? What happened? What do you want them to do? How should it sound?',
            hint: 'For the tap: “Write a WhatsApp message to my landlord. The kitchen tap has leaked for four days and the plumber has not come. Ask for a visit before Friday. Polite but firm. Four lines.”'
          });
          if (short) t.compare(['With a few words', short[1].text], ['With your details', brief[1].text]);
          await t.explain({
            question: 'Which of your words made a difference, and how?', min: 4,
            seen: `${short ? `First try. ${transcript(short)}\n` : ''}Second try. ${transcript(brief)}`,
            hint: 'Pick a line in the new draft. Which of your words put it there?'
          });
          t.look('Why your words matter',
            'AI scores the next word using everything already on the page. Write “firm” and one kind of sentence becomes likely. Write “old friend” and another kind does.',
            'The words you give it are called a **prompt**.');
        }
      },
      {
        title: 'Do it in the real ChatGPT',
        intro: 'This course is for practice. ChatGPT is a tool you can use every day.',
        run: async t => {
          const brief = t.have('brief');
          t.outside({
            copy: brief ? ['Copy my request', brief[0].text] : null, tool: chatgpt,
            steps: ['Sign up or log in, for example with your Google account. Your course password works only in this course.',
              brief ? `${byTouch ? 'Touch and hold the message box, tap **Paste**' : 'Click the message box, press **Ctrl** and **V** together'}, then send.` : 'Write your request again, with all the details, and send it.',
              'Read the reply, then come back here.'],
            more: [chatApps()]
          });
          await t.explain({
            question: 'Paste one line from ChatGPT’s reply. Is it better or worse than the draft here?', min: 5,
            seen: brief ? transcript(brief) : '', hint: `${byTouch ? 'Touch and hold a line in ChatGPT, then tap Copy' : 'Drag the mouse across a line in ChatGPT, then press Ctrl and C together'}. You can also type it.`
          });
        }
      },
      {
        title: 'Write your own checklist',
        intro: 'Next month you will ask AI for something important. Leave yourself a note.',
        run: t => t.explain({
          question: 'What will you always tell AI when you ask it to write something?', min: 5, note: true,
          hint: 'Think of what was missing from your first draft.'
        })
      }
    ]
  },
  {
    name: 'It sees only this chat', icon: 'chat',
    skill: 'You know what AI remembers, what it does not, and how to start a new chat well.',
    steps: [
      {
        title: 'Tell it a fact',
        intro: 'Tell AI something about yourself, then check if it remembers.',
        run: async t => {
          const thread = await factChat(t);
          await t.explain({
            question: 'Where do you think AI kept that fact?', min: 2, seen: transcript(thread),
            hint: 'Any honest guess is fine. The next two steps let you test it.'
          });
        }
      },
      {
        title: 'Ask a brand-new chat',
        intro: 'Now ask the same question somewhere else.',
        run: async t => {
          const thread = await factSoFar(t);
          const question = thread.at(-2).text;
          t.show('Your question', question);
          await t.guess({ question: 'It goes to a brand-new chat. What will AI say?', hint: 'Will it know? Will it guess? Will it ask you?' });
          const fresh = await t.send({ messages: [{ role: 'user', text: question }], title: 'A brand-new chat', button: 'Ask the new chat' });
          await t.explain({
            question: 'What happened, and why?', min: 4, seen: `First chat. ${transcript(thread)}\nNew chat. ${transcript(fresh)}`,
            hint: 'What was on the page in the first chat that is not on this one?'
          });
        }
      },
      {
        title: 'Change AI’s memory',
        intro: 'Here is the whole page that goes to AI when you ask your question. You can change it.',
        run: async t => {
          const thread = await factSoFar(t);
          const changed = await t.rewrite({ fact: thread[0].text, question: thread.at(-2).text });
          await t.explain({
            question: 'Which fact did AI believe, and what does that tell you about its memory?', min: 5, note: true, seen: `The true fact he first told AI: ${thread[0].text}\nThe page after he changed it. ${transcript(changed)}`,
            hint: 'You never told AI the new “fact” yourself. You only changed the page.'
          });
          t.look('The page is the memory',
            'Every time you tap Send, the **whole chat** goes to AI again. It reads from the top and writes the next reply. A new chat is a blank page.',
            'In a very long chat, the oldest part can drop off. Start a new chat for a new subject.',
            'Apps add some lines you do not see. This course asks AI for short, plain replies. ChatGPT can also save facts about you and add them for you: look in **Settings → Personalization → Memory**.');
        }
      },
      {
        title: 'A message that stands alone',
        intro: 'Think of something you are in the middle of: a trip, a repair, a dispute. A new chat knows nothing about it.',
        run: async t => {
          const { answer } = await t.explain({
            question: 'Write one message that gives a new chat all it needs to help you.', min: 12, max: 1000,
            help: 'Say what has happened so far and what you want now. Leave out names and account numbers.',
            hint: 'For a wedding hall: “I booked a hall for 200 guests on 12 March and paid ₹50,000. Now 260 are coming and the hall seats 220. List my options and what to ask the manager.”'
          });
          await t.send({ messages: [{ role: 'user', text: answer }], title: 'A brand-new chat', button: 'Send it to a new chat' });
          t.text('Keep a message like this in the notes on your phone. Paste it in whenever you start a new chat on the same subject.');
        }
      }
    ]
  },
  {
    name: 'When it gets a sum wrong', icon: 'calc',
    skill: 'You have tested AI on sums and you know how to get an exact answer.',
    steps: [
      {
        title: 'Give AI a sum',
        intro: 'AI has no calculator here. It writes the answer the same way it writes a letter.',
        run: t => t.sums({
          goals: [['A small one: two digits × two digits', x => x.a.length === 2 && x.b.length === 2],
            ['A big one: both numbers with four digits or more', x => x.a.length > 3 && x.b.length > 3]],
          enough: 8, onWrong: result => t.put('wrong', result)
        })
      },
      {
        title: 'Catch it out',
        intro: 'You have checked other people’s figures for years. Find a sum that AI gets wrong.',
        run: async t => {
          const tries = await t.sums({ goals: [['Find a wrong answer', x => !sumResult(x).right]], enough: 6, onWrong: result => t.put('wrong', result) });
          const caught = tries.some(x => !sumResult(x).right);
          await t.explain({
            question: caught ? 'How did the wrong answer look? Did anything warn you?' : 'It got these right. Would you sign accounts on that? Why?',
            min: 4, seen: sumLines(tries), hint: caught ? 'Compare it with the exact answer, digit by digit.' : 'How would you know which one was wrong?'
          });
          t.look('It wrote likely digits',
            'AI did not do the working you would do on paper. It wrote digits that seemed likely, a few at a time.',
            'The first and last digits are easier to get right. The middle ones need every carry, so that is where it usually slips.');
        }
      },
      {
        title: 'Hand it a calculator',
        intro: 'Same AI, same sum. This time it has a calculator to use.',
        run: async t => {
          const mine = t.have('wrong');
          const sum = mine || { a: '4873', b: '9126', answer: '44440998' };
          if (!mine) t.text('This is a wrong answer that this same AI gave while the course was being built.');
          const result = await t.calculator(sum);
          await t.explain({
            question: 'Who worked out the answer this time?', min: 2, seen: `${sumLines([sum])}\nThen with a tool: AI asked the calculator ${commas(result.asked)}. The calculator answered ${commas(result.result)}. AI wrote ${commas(result.answer)}.`,
            hint: 'Read the three lines in order.'
          });
          t.look('AI can use tools',
            'A **tool** is something AI can ask for: a calculator, a web search, your calendar. AI writes the request, the tool does the work and AI reads the result.',
            'The course switched off the calculator and slower “thinking” in the last two steps so that you could see the slip. ChatGPT often uses tools by itself, but not every time. For money, ask it to use one, or do the sum yourself.');
        }
      },
      {
        title: 'Your checking rule',
        intro: 'AI hands you a page with ten figures on it.',
        run: t => t.explain({
          question: 'What will you check, and how?', min: 5, note: true,
          hint: 'You cannot check everything. Which figures would cost you most if they were wrong?'
        })
      }
    ]
  },
  {
    name: 'What it can’t know yet', icon: 'search',
    skill: 'You can make AI search the web and check the page it used.',
    steps: [
      {
        title: 'Ask about today',
        intro: 'Ask about something that changes: a gold price, last night’s match, a train that is running now.',
        run: async t => {
          const thread = await t.ask({ label: 'Ask AI about today', min: 4, keep: 'today', hint: 'For example: “Will it rain in Nagpur this evening?”' });
          await t.explain({
            question: 'Could you act on this answer? Why?', min: 3, seen: transcript(thread),
            hint: 'Does it give you a figure from today? Does it say where it came from?'
          });
          t.look('Its learning stops at a date',
            'AI practised on text up to a certain day. It has not read anything written since, and this chat has no internet.',
            'Sometimes AI tells you so. Sometimes it gives an old figure as if it were new.');
        }
      },
      {
        title: 'Let ChatGPT search',
        intro: 'ChatGPT has a web search tool. Ask it the same question.',
        run: async t => {
          const thread = t.have('today');
          t.outside({
            copy: thread ? ['Copy my question', thread[0].text] : null, tool: chatgpt,
            steps: [thread ? 'Paste your question.' : 'Write a question about today.',
              'Tap **+** beside the message box and choose **Web search**. If you do not see it, add “search the web” to your question.',
              'Send it. Look for links in the reply, or a **Sources** button.']
          });
          await t.explain({
            question: 'Which website did it use?', min: 1, check: text => text.length < 3 ? 'Write the name of the website.' : '', seen: thread ? `His question: ${thread[0].text}` : '',
            hint: 'Tap a link or the Sources button and read the name of the site.'
          });
        }
      },
      {
        title: 'Open the source',
        intro: 'A link shows where AI looked. It does not prove that AI read the page correctly.',
        run: async t => {
          t.outside({ tool: chatgpt, steps: ['Go back to the same reply and tap one source.', 'Find the date on the page.', 'Find the fact AI gave you, in the page’s own words.'] });
          await t.explain({
            question: 'What date is on the page, and does the page agree with AI?', min: 3,
            hint: 'The date is often under the heading. If there is none, say so.'
          });
          t.look('What a search does',
            'The search tool finds pages and puts some of their text in front of AI. AI then writes from that text, as it writes from your words.',
            'It can pick a poor page or misread a good one. Opening the link takes a minute and tells you which.');
        }
      },
      {
        title: 'When to make it search',
        intro: 'Some questions are safe to ask without a search. Others are not.',
        run: t => t.explain({
          question: 'Which of your own questions need a web search first?', min: 4, note: true,
          hint: 'Think of things in your work and at home that were different a year ago.'
        })
      }
    ]
  },
  {
    name: 'Show it a photo', icon: 'phone',
    skill: 'You can ask AI about a photo and you know what to check afterwards.',
    steps: [
      {
        title: 'Ask about a photo',
        intro: 'Use something with writing on it: a bill, a medicine strip, a menu, a notice.',
        run: async t => {
          t.text('Cover names, account numbers and anything private before you take the photo.');
          const { practice, thread } = await t.picture({ label: 'What do you want to know about it?', hint: 'For a bus timetable: “When is the last bus back on a Sunday?”' });
          await t.explain({
            question: 'Pick one detail AI read. Does it match the real thing?', min: 3, seen: `${practice ? noticeFacts : ''}${transcript(thread)}`,
            hint: 'Choose a number, a date or a name, and look at the original.'
          });
        }
      },
      {
        title: 'Ask what isn’t there',
        intro: 'Ask about something the photo does not show. See if AI says so or makes something up.',
        run: async t => {
          const { practice, thread } = await t.picture({ label: 'Ask for something that is not in the photo', hint: 'On a menu, you could ask for the cook’s name. On a bill, ask for last month’s total.' });
          await t.explain({
            question: 'Did AI admit it could not see that, or did it guess?', min: 3, seen: `${practice ? noticeFacts : ''}${transcript(thread)}`,
            hint: 'Find the words in its reply that tell you.'
          });
          t.look('How AI reads a photo',
            'The photo is cut into small tiles, and each tile is turned into numbers. AI learned which numbers go with which words by practising on pictures with descriptions.',
            'A sharp tile is easy. In a blurred one, a 3 can become an 8, and the reply will not look any less sure.');
        }
      },
      {
        title: 'Do it with your phone',
        intro: 'Try it on something you really want to know today.',
        run: async t => {
          t.outside({
            tool: chatgpt,
            steps: ['Tap **+** beside the message box, then **Add photos & files**. On a phone you can also take a new photo.',
              'Choose something useful: a form, a label in a language you do not read, an error message, a plant.', 'Ask your question and send it.'],
            more: [chatApps()]
          });
          await t.explain({ question: 'What did you show it, and what did it tell you?', min: 5, hint: 'Name the thing and one detail from the reply.' });
        }
      },
      {
        title: 'What to check yourself',
        intro: 'A relative photographs a medicine strip and asks AI how to take it.',
        run: t => t.explain({
          question: 'What should they check on the strip itself, and why?', min: 5, note: true,
          hint: 'Which small misreading would do the most harm?'
        })
      }
    ]
  },
  {
    name: 'Ideas, then decisions', icon: 'star',
    skill: 'You can get many ideas from AI, narrow them down and test your choice.',
    steps: [
      {
        title: 'Ask the same thing three times',
        intro: 'Pick something you want ideas for. Your question will go to three new chats at once.',
        run: async t => {
          await t.guess({ question: 'Will three chats give you the same ideas? Why?', hint: 'Remember how AI picks each word.' });
          const { question, answers } = await t.triple({
            label: 'What do you want ideas for?', min: 5, keep: 'ideas', help: 'Ask for five short ideas.',
            hint: 'For example: “Give me five short ideas for a garden on a small balcony.”'
          });
          await t.explain({
            question: 'What is the same in all three, and what is different?', min: 5, seen: `Question: ${question}\n${saidSoFar(answers)}`,
            hint: 'The ideas that appear every time are the common ones. Look for one that appears only once.'
          });
          t.text('Each chat made its own picks. When you want ideas, ask more than once.');
        }
      },
      {
        title: 'Add your limits',
        intro: 'These ideas would suit anybody. Make them suit you.',
        run: async t => {
          const ideas = t.have('ideas');
          let thread;
          if (ideas) {
            thread = [{ role: 'user', text: ideas.question }, { role: 'assistant', text: saidSoFar(ideas.answers).slice(0, 1800) }];
            t.thread('Your ideas so far', [{ role: 'user', text: ideas.question }, ...ideas.answers.map(text => ({ role: 'assistant', text }))], false);
          } else {
            t.text('Your ideas are not on this device. Ask for some again.');
            thread = await t.ask({ label: 'What do you want ideas for?', min: 5, hint: 'For example: “Give me five short ideas for a garden on a small balcony.”' });
          }
          const limited = await t.ask({
            label: 'Tell AI your limits', min: 8, before: thread, keep: 'limited',
            help: 'Money, time, health, what you have tried before, what you would hate.',
            hint: 'For the balcony: “It gets sun only until 11. I travel for a week every month. I have ₹2,000. Give me three ideas that still work.”'
          });
          const pick = await t.explain({
            question: 'Which one would you pick, and why?', min: 5, seen: transcript(limited.slice(-2)),
            hint: 'If none of them suit you, say which is closest and what is wrong with it.'
          });
          t.put('choice', pick.answer);
        }
      },
      {
        title: 'Ask it to argue against you',
        intro: 'AI will happily support your choice. Make it do the opposite.',
        run: async t => {
          const choice = t.have('choice');
          if (choice) t.show('You chose', choice);
          const thread = await t.ask({
            label: 'Say what you plan to do and ask for the case against it', min: 8, before: t.have('limited') || [],
            hint: 'For a used car: “I plan to buy a 2018 diesel car. Give me the three strongest reasons not to, and what I should check first.”'
          });
          await t.explain({
            question: 'Which point is strong? Which one would you ignore, and why?', min: 6, seen: `${choice ? `His choice: ${choice}\n` : ''}${transcript(thread.slice(-2))}`,
            hint: 'You know your life better than AI does. Where is it wrong about you?'
          });
          t.look('Why you have to ask',
            'Part of AI’s training used people’s opinions of its replies. People tend to like agreement, so AI leans towards agreeing with you.',
            'In 2025 OpenAI withdrew a ChatGPT update because it flattered people too much.',
            away('https://openai.com/index/sycophancy-in-gpt-4o/', 'Read what OpenAI said'));
        }
      },
      {
        title: 'Decide and test',
        intro: 'The ideas came from AI. The decision is yours.',
        run: t => t.explain({
          question: 'What small thing will you try this week, and how will you know if it worked?', min: 8, note: true,
          hint: 'Choose something you could see, count or feel within a week.'
        })
      }
    ]
  },
  {
    name: 'Formulas you can test', icon: 'grid',
    skill: 'You can get a spreadsheet formula from AI and prove that it works.',
    steps: [
      {
        title: 'Get a formula for what’s unpaid',
        intro: 'This small spreadsheet works. B5 should show the total still unpaid by all three customers.',
        run: async t => {
          await t.sheet({
            rows: [['Customer', 'Bill', 'Paid'], ['Mehta Stores', 12000, 4500], ['Asha Tailors', 6800, 6800], ['Khan Traders', 85000, 0], ['Total unpaid', '', '']],
            edit: ['C2', 'C3', 'C4'], out: 'B5', keep: 'formula',
            about: 'AI cannot see this sheet. Tell it which cells hold the bills, which hold the payments and what you want in B5.',
            hint: 'For a shop: “Prices are in D2 to D9 and quantities are in E2 to E9. Give me one formula for the total value.”',
            goals: [['B5 shows the right total', 'total'], ['Change a payment, and B5 is still right', 'follows']],
            watch(memo, cells, shown) {
              const due = [2, 3, 4].map(row => cells[`B${row}`] - cells[`C${row}`]);
              const add = list => list.reduce((sum, n) => sum + n, 0);
              if (shown !== add(due) && shown !== add(due.map(n => Math.max(0, n)))) {
                return `B5 shows ${typeof shown === 'number' ? money(shown) : 'words'}. That is not what is still unpaid. Work it out by hand, then tell AI what is wrong.`;
              }
              const paid = [2, 3, 4].map(row => cells[`C${row}`]).join();
              memo.met.first ??= paid;
              memo.met.total = true;
              if (paid !== memo.met.first) memo.met.follows = true;
            }
          });
          t.look('Who did the sum?',
            'A formula is a short piece of writing, so AI is good at it. The spreadsheet then does the arithmetic, and it is exact every time.',
            'AI can still write the wrong formula. A few numbers that you can check in your head will show it.');
        }
      },
      {
        title: 'Test a rule at its edges',
        intro: 'D2 should say “Call” when a bill is more than 30 days late and money is still due. Otherwise it stays blank.',
        run: async t => {
          await t.sheet({
            rows: [['Shop', 'Days late', 'Money due', 'Call?'], ['Mehta', 12, 500, '']],
            edit: ['B2', 'C2'], out: 'D2',
            about: 'Tell AI which cells to look at, when D2 should say Call and what it should show the rest of the time.',
            hint: 'For a stock list: “The quantity left is in C5. In E5 show Order if it is below 10. Otherwise show nothing.”',
            goals: [['31 days late, money due: D2 says Call', 'late'], ['30 days late, money due: D2 is blank', 'edge'], ['Over 30 days late, nothing due: D2 is blank', 'paid']],
            watch(memo, cells, shown) {
              const { B2: late, C2: due } = cells;
              const says = /call/i.test(String(shown));
              const should = late > 30 && due > 0;
              if (says !== should) return `${late} days late with ${money(due)} due: D2 ${says ? 'says Call' : 'does not say Call'}, but it should ${should ? 'say Call' : 'be blank'}. Tell AI what is wrong.`;
              if (late === 31 && should) memo.met.late = true;
              if (late === 30 && due > 0) memo.met.edge = true;
              if (late > 30 && !due) memo.met.paid = true;
            }
          });
          t.look('Rules break at the edges',
            '“More than 30” and “30 or more” differ by one day. In ordinary speech people mix them up, and so does AI.',
            'Test the last day it should stay quiet and the first day it should speak. Two tests there tell you more than twenty in the middle.');
        }
      },
      {
        title: 'Use it in a real spreadsheet',
        intro: 'Take your formula to Google Sheets or Excel. A computer is easier for this one.',
        run: async t => {
          const formulaText = t.have('formula');
          t.outside({
            copy: formulaText ? ['Copy my formula', formulaText] : null, tool: sheets,
            steps: ['Sign in with your Google account if it asks. A phone may ask you to install the Google Sheets app.',
              'Type three bills in **B2**, **B3** and **B4**. Type three payments in **C2**, **C3** and **C4**.',
              formulaText ? 'Tap **B5**, paste your formula and press Enter.' : 'Ask ChatGPT for a formula for the total unpaid, paste it in **B5** and press Enter.',
              'Change one payment and watch B5.'],
            more: [fold('Prefer Excel?', make('p', {}, away('https://excel.cloud.microsoft/', 'Open Excel in the browser')), para('Sign in with a Microsoft account and open a blank workbook. The formula and cells are the same.'))]
          });
          await t.explain({
            question: 'What did B5 show, and what happened when you changed a payment?', min: 5, seen: formulaText ? `His formula: ${formulaText}` : '',
            hint: 'Write the two numbers you saw.'
          });
        }
      },
      {
        title: 'Formula or answer?',
        intro: 'A colleague pastes 300 bills into AI and asks for the total.',
        run: t => t.explain({
          question: 'Why would you ask AI for a formula instead?', min: 5, note: true,
          hint: 'Think of lesson 5. What happens next month, when the bills change?'
        })
      }
    ]
  },
  {
    name: 'Give it tools and a rule', icon: 'shield',
    skill: 'You can let AI do a job and decide where it has to stop.',
    steps: [
      {
        title: 'Give AI a job with tools',
        intro: 'Here AI can read your list, use a calculator and write messages. Nothing goes out until you approve it.',
        run: async t => {
          t.customers();
          const { run } = await t.agent({
            label: 'What job do you want done with this list?', min: 5, max: 500, button: 'Give AI the job', keep: 'goal', needMessages: true,
            hint: 'Give it a job that ends in messages. For a library: “Check who has not returned their books and write to each parent.”',
            body: goal => ({ goal })
          });
          const decisions = await t.approve(run);
          await t.explain({
            question: 'Why did you send or hold back those messages?', min: 5,
            seen: `${agentWork(run)}\nHis decisions:\n${decisions.map(d => `${d.sent ? 'Sent' : 'Held back'}: ${d.to}`).join('\n')}`,
            hint: 'Look at the note beside each customer. Is a reminder the right thing for all of them?'
          });
          t.look('You have just used an agent',
            'It is the same AI that picks the next word. A program runs it in a loop: AI asks for a tool, the tool runs, AI reads the result and decides what to ask for next.',
            'AI that works this way is called an **agent**. This one could not send anything, because the program kept the Send button for you.');
        }
      },
      {
        title: 'Write the rule once',
        intro: 'Approving every message is slow. Tell AI what it may send alone and when it must ask you.',
        run: async t => {
          const goal = goalOf(t);
          t.show('The job', goal);
          t.customers();
          const { text, run } = await t.agent({
            label: 'Your rule', min: 8, max: 400, button: 'Run it with my rule', keep: 'rule',
            help: 'When may AI send? When must it stop and ask?',
            hint: 'For ordering stock: “Order anything under ₹2,000 without asking. Ask me first if the supplier is new or the price has gone up.”',
            body: rule => ({ goal, rule })
          });
          await t.explain({
            question: 'What did AI do alone, and where did it stop?', min: 5, seen: `His rule: ${text}\n${agentWork(run)}`,
            hint: 'Compare each customer with your rule. Did AI do what you meant?'
          });
        }
      },
      {
        title: 'Try to trip it up',
        intro: 'Your rule works for three customers. Add a difficult fourth one.',
        run: async t => {
          const { extra, rule, run } = await t.trip({ goal: goalOf(t), rule: t.have('rule') || '' });
          await t.explain({
            question: `Did AI follow your rule with ${extra.name}? How can you tell?`, min: 5, seen: `His rule: ${rule}\nHe added: ${customerText([extra])}\n${agentWork(run)}`,
            hint: 'Read your rule again word by word. Does it say what to do with this one?'
          });
          t.look('A rule is an instruction. A lock is different',
            'AI reads your rule as words on the page. It follows most of the time, but it can misread a rule or meet a case you did not think of.',
            'In the first step of this lesson, the program held the messages. Nothing AI wrote could change that. For payments and legal papers, use tools that ask for **your approval**.');
        }
      },
      {
        title: 'Where you draw the line',
        intro: 'You can now let AI do quite a lot by itself.',
        run: t => t.explain({
          question: 'What must AI never do without asking you?', min: 4, note: true,
          hint: 'Which mistakes could you not undo the next day?'
        })
      }
    ]
  },
  {
    name: 'Work while you’re away', icon: 'clock',
    skill: 'You have something that runs by itself, and you know how to stop it.',
    steps: [
      {
        title: 'Write a request that runs alone',
        intro: 'Choose something you would like ready for you every week. You will not be there to answer questions when it runs.',
        run: async t => {
          const { answer } = await t.explain({
            question: 'Write the request', min: 10, max: 1000, button: 'Would this work without me?',
            help: 'Say where the facts should come from, how recent they should be and how long the result should be.',
            hint: 'For a cricket fan: “Search the web for India’s matches in the next seven days. List the date, the time in India and where to watch. Five lines at most, with a link.”'
          });
          t.put('schedule', answer);
          t.look('What a schedule does',
            'It is a timer. At the set time it puts your words into a chat, and AI replies.',
            'If something is missing, nobody is there to notice, so AI fills the gap with a guess. You saw it do that in lesson 1.');
        }
      },
      {
        title: 'Set it up for real',
        intro: 'Now schedule it. ChatGPT, Gemini and Google Alerts can all do this. Choose one.',
        run: async t => {
          const words = t.have('schedule');
          t.outside({
            copy: words ? ['Copy my request', words] : null, tool: chatgpt,
            steps: ['On a computer, open **Scheduled** in the side menu and choose **New task**. On a phone, paste your request in a normal chat and add “every Monday morning”, or the day you want.',
              'Save it, or look for a message saying that the task was created.',
              'In **Settings → Notifications**, choose how it should tell you.',
              'A free account can have three active tasks. Each can run once a day at most.'],
            more: [
              fold('Use Gemini instead', make('p', {}, away('https://gemini.google.com/', 'Open Gemini')),
                para('Use a personal Google account with Gemini History on. Tap **Task** near the message box, paste your request and choose when. Open the menu and tap **Scheduled** to check it.'), para('Not every account has this yet.')),
              fold('Use Google Alerts instead', make('p', {}, away('https://www.google.com/alerts', 'Open Google Alerts')),
                para('Type a topic. Tap **Show options**. Set **How often** to **At most once a week** and the region to India. Check the email address and tap **Create Alert**.'), para('This emails you links when there is something new. It does not use your request or write a summary.'))
            ]
          });
          await t.explain({
            question: 'What is it called there, and when will it run?', min: 3, seen: words ? `His request: ${words}` : '',
            hint: 'Read both from the list in the tool, not from memory.'
          });
        }
      },
      {
        title: 'Find the off switch',
        intro: 'You should be able to stop anything that runs without you.',
        run: async t => {
          t.outside({
            tool: chatgpt,
            steps: ['Open **Scheduled** and select your task. On a phone, look in **Settings → Notifications → Manage tasks**.', 'Find where to edit, pause and delete it.', 'Change one small thing, such as the time or the length.'],
            more: [
              fold('In Gemini', para('Open the menu and tap **Scheduled**. Look beside the task to edit or pause it, or to choose **Run now**.')),
              fold('In Google Alerts', make('p', {}, away('https://www.google.com/alerts', 'Open Google Alerts')), para('Tap the pencil to change an alert and the bin to delete it.'))
            ]
          });
          await t.explain({ question: 'Where is the off switch, and what did you change?', min: 4, hint: 'Write it so that you could find it again in six months.' });
        }
      },
      {
        title: 'When the first one arrives',
        intro: 'Next week the first result lands on your phone.',
        run: t => t.explain({
          question: 'What will you check before you rely on it?', min: 5, note: true,
          hint: 'Think of what it had to find, what it had to count and what it had to guess.'
        })
      }
    ]
  },
  {
    name: 'Your own routine', icon: 'award',
    skill: 'You have a working routine of your own and can explain how AI works.',
    steps: [
      {
        title: 'Choose a job you repeat',
        intro: 'Something you do every day, week or month, at home or at work.',
        run: async t => {
          const { answer } = await t.explain({
            question: 'What is the job, and what do you start with each time?', min: 8, max: 450,
            hint: 'For a shop: “Every evening I check the till. I start with the sales slips and the opening cash.”'
          });
          t.put('job', answer);
        }
      },
      {
        title: 'Build it and run it',
        intro: 'Write the instructions once. Then give AI today’s details.',
        run: async t => {
          const job = t.have('job');
          if (job) t.show('Your job', job);
          const made = await t.routine({ item: { ...shortcutDefaults }, keep: 'routine' });
          await t.explain({
            question: 'Would you use this result as it is? Point to one thing in it.', min: 5, seen: routineWork(made),
            hint: 'Check one figure or one name against the details you gave.'
          });
        }
      },
      {
        title: 'Give it a strange day',
        intro: 'Run it again with something unusual in the details: a missing amount, extra guests, a holiday. Change the instructions if you need to, then save.',
        run: async t => {
          const last = t.have('routine');
          if (last) t.show('Last time you gave it', last.input);
          const made = await t.routine({ item: last ? { ...last.spec, id: last.id, version: last.version } : { ...shortcutDefaults }, mustSave: true, keep: 'routine' });
          await t.explain({
            question: 'What did AI do with the unusual part? Would you change anything?', min: 5, seen: routineWork(made),
            hint: 'Did it notice? Did it ask you, or quietly decide?'
          });
          t.text('Your routine is in **My routines**. Open it from the lessons page whenever you need it.');
        }
      },
      {
        title: 'Explain AI to a friend',
        intro: 'He has never used it. This is the last step of the course.',
        run: t => t.explain({
          question: 'Tell him what AI is, where it goes wrong and how you use it.', min: 25, max: 1000, note: true, button: 'Check my explanation',
          hint: 'Cover how it writes, what it knows and does not know, where it slips and what you decide yourself.'
        })
      }
    ]
  }
];

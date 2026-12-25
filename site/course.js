'use strict';

const parts = ['Start using ChatGPT', 'Ideas, suppliers and clients', 'Meetings, research and alerts', 'Excel, automation and cash flow'];
const write = (title, intro, label, example, compose, good, carry) =>
  ({ kind: 'write', title, intro, label, example, compose, good, carry });
const repair = (title, intro, source, label, start, accept, hint, good, numeric = false) =>
  ({ kind: 'repair', title, intro, source, label, start, accept, hint, good, numeric });
const lab = (title, intro, label, range, calculate, target, hint, good, carry) =>
  ({ kind: 'lab', title, intro, label, range, calculate, target, hint, good, carry });
const rupees = amount => '₹' + amount.toLocaleString('en-IN');
const invoices = [
  { supplier: 'Asha Paper', ref: 'P104', amount: 18000 },
  { supplier: 'Asha Paper', ref: 'P209', amount: 12000 },
  { supplier: 'Tara Tools', ref: 'P104', amount: 8000 },
  { supplier: 'Asha Paper', ref: 'P104', amount: 18000 }
];
const runTotal = invoices.reduce((sum, bill) => sum + bill.amount, 0);
const ledgerText = invoices.map(b => `${b.supplier}, ${b.ref}, ${rupees(b.amount)}`).join('; ');
const chat = ['ChatGPT', 'https://chatgpt.com/'];
const alerts = ['Google Alerts', 'https://www.google.com/alerts'];
const live = (title, intro, prompt, instructions, confirm, good, tool = chat, help = '') =>
  ({ kind: 'live', title, intro, prompt, instructions, confirm, good, tool, help });

const ideas = 'I run a small wholesale business in India. Give me three different ways to collect invoices faster without discounts or new software. For each, give the first action and one way to measure success.';
const quotes = 'Compare two quotes for 20 identical office chairs. A: ₹1,800 per chair plus ₹2,000 delivery for the order, arrives in 5 days. B: ₹1,850 per chair with free delivery, arrives in 12 days. Taxes are included. Show the working, total cost and arrival time in a table. Which meets a 7-day deadline?';
const research = 'Search the web for one GST update for small Indian businesses published in the last 30 days. Use an official CBIC or GST portal source. Give the title, publication date, direct link, who it affects and one business action. If you find none, say so and do not invent an update.';
const alertTopic = 'GST India small business';
const briefing = 'Search the web for up to two developments from the past 7 days affecting small businesses in India. Focus on GST and working capital. For each, give a dated official source link, what changed and one action. If nothing is verified, say so. Separately suggest one low-cost idea to try. Keep it under 150 words.';
const schedule = notes => `Create a recurring task called “Monday business brief”. Every Monday morning, India time (Asia/Kolkata), do this: ${notes.preview || briefing} Notify me when ready.`;
const cash = 'A shop starts Monday with ₹40,000. A customer will pay ₹25,000 on Wednesday. A supplier is owed ₹60,000 on Friday. No other cash moves. Show the running balance after each event. Then move the customer payment to next Monday. What is Friday’s shortfall? Suggest two actions before Friday.';

const lessons = [
  {
    name: 'The ₹56,000 payment run', time: 4, icon: 'search',
    skill: 'You held ₹18,000 for review, tightened the AI’s instructions and prepared a supplier enquiry.',
    steps: [
      { kind: 'ledger', title: 'Would you approve ₹56,000?',
        intro: 'Your client is about to pay. The AI assistant says all four bills look fine. Tap a suspicious entry to put it on hold. Tap again to undo.',
        good: 'You caught a possible ₹18,000 overpayment. The addition was correct, but Asha Paper’s P104 appears twice. ₹38,000 remains for review. Nothing has been paid.' },
      { kind: 'matching', title: 'Teach the assistant what to look for',
        intro: 'A prompt is an instruction you give AI. Matching just the invoice number flags three bills. Change the rule to flag only the matching pair.',
        good: 'Different suppliers can use the same invoice number. Adding the supplier removed a false alarm. This practice model follows your rule exactly. A real assistant can still make mistakes.' },
      { kind: 'trim', title: 'Stop an unfair accusation',
        intro: 'The assistant drafted a message. Tap the two claims you cannot prove to remove them. Keep the request for evidence.',
        phrases: ['Please check invoice P104', 'and confirm the amount due', 'because you billed us twice', 'and we lost ₹18,000'],
        hint: 'Keep the first two phrases. You have not established who made the error or whether money was lost.',
        good: 'The second entry may be a posting error in your own books. The records justify a question, not an accusation.' },
      lab('Prepare the supplier message', 'Use + or the slider to give the supplier more time to reply. Read the draft as you change it. Nothing will be sent.',
        'Working days to reply', [1, 5, 1, 1],
        n => `Hello, invoice P104 for ₹18,000 appears twice in our records. Could you confirm the amount due and send a copy of the invoice within ${n === 1 ? 'one working day' : n + ' working days'}? Thank you.`,
        n => n > 1, 'Tap + to allow at least two working days.',
        'You now have a draft for a real business situation. Next you’ll learn to ask ChatGPT for one yourself.', 'enquiry')
    ]
  },
  {
    name: 'Set up ChatGPT on your phone', time: 6, icon: 'phone',
    skill: 'You can open ChatGPT and enter a message with your keyboard or voice.',
    steps: [
      write('What is your next meeting about?', 'Tap the box below. Type a few words or say them using the microphone on your phone keyboard. Use a fictional topic, not a client name.',
        'Meeting topic', 'checking duplicate invoices', topic => `Please prepare an agenda for a meeting about ${topic}.`,
        'Your words became the subject of a request. We’ll add a time and a goal next.', 'meeting'),
      repair('Correct what the phone heard', 'The phone heard the wrong time. Tap the number, erase it and type the hour you said.',
        'You said: “Our meeting is at four this afternoon.”', 'Meeting time (pm)', '5', text => text === '4',
        'The phone heard five instead of four. Replace 5 with 4.',
        'Voice typing is quick but can change names, dates and amounts. Read them back before sending.', true),
      write('What should the meeting decide?', 'Write one decision you would like to make. Your agenda request will use the topic you just entered.',
        'We need to decide…', 'who will check each bill', (text, notes) => `${notes.meeting || 'Prepare an agenda for a supplier meeting.'} We meet today at 4 pm for 15 minutes. We need to decide ${text}. Give me three questions to ask.`,
        'Keep this request handy. In the next step you’ll try it in ChatGPT.', 'agenda'),
      live('Open the real ChatGPT',
        'Take the request you built into ChatGPT. This is a separate service. You can use it in your browser without installing anything.', notes => notes.agenda || 'Prepare three questions for a 15-minute meeting about duplicate invoices.',
        ['Tap Copy message, then open ChatGPT. Choose Sign up if you are new, or Log in if you already have an account.',
         'Use a sign-in method shown there, such as Google. Follow the instructions on that site. Your course password is only for this course.',
         'Tap the message box, touch and hold, tap Paste and then the send arrow. Read the answer. Use your browser tabs or recent apps to return here.'],
        'Keep this question', 'You gave the assistant a goal, then picked one useful question for your meeting. Use the same ChatGPT account on your computer to find your chats.', chat, 'install')
    ]
  },
  {
    name: 'Ask a clearer question', time: 5, icon: 'edit',
    skill: 'You can tell AI the task, the audience and the format.',
    steps: [
      write('Give it a subject', 'Name one concept you often explain to clients. Type or speak a few words.',
        'What shall we explain?', 'cash flow', topic => `Explain ${topic}.`,
        'You supplied the subject. Next, tell AI who will read the answer.', 'subject'),
      write('Add a reader and a format', 'Who needs your explanation? Your words will be added to a two-line request.',
        'Who is it for?', 'a shop owner', (reader, notes) => `${notes.subject || 'Explain cash flow.'} Write for ${reader}. Use two lines, a made-up example in rupees and no jargon.`,
        'You have given the assistant a task, a reader and a format. Now try this exact message.', 'explain'),
      live('Get a real answer',
        'Try your own prompt in the AI coach here or in ChatGPT. Change one word in the request and compare the replies.',
        notes => notes.explain || 'Explain cash flow to a shop owner in two lines. Use a fictional example in rupees. No jargon.',
        ['Tap Copy message, then open ChatGPT.', 'Tap the message box. Touch and hold, choose Paste, then tap the send arrow. On a computer, use Ctrl+V to paste.',
         'Read the reply. If it is too long, type “Shorter, please” in the same chat. Come back here when the example makes sense.'],
        'I got a clear example', 'You have used AI to explain a business concept. New chat starts a separate topic. Staying in the same chat lets you refine this one.'),
      write('Simplify a difficult word', 'Find a word or phrase in the reply that a client might not know. Turn it into a follow-up question.',
        'Word to simplify', 'liquidity', text => `Replace “${text}” with everyday language. Keep the figures unchanged.`,
        'You can use this follow-up when the assistant overestimates what the reader knows.')
    ]
  },
  {
    name: 'Generate business ideas', time: 7, icon: 'star',
    skill: 'You can turn a broad problem into several ideas and a one-week experiment.',
    steps: [
      write('Set a business goal', 'What could work better in a small business? Name one goal. Use the example to practise collections.',
        'I want to…', 'collect invoices faster', goal => `For a small Indian business, suggest three ways to ${goal} without new software or discounts. Give each idea a first step and a way to measure success.`,
        'Limits make ideas more practical. The next step will use your goal.', 'ideas'),
      live('Get three ideas', 'Try the goal you chose. The assistant will generate fresh suggestions. Look for an idea you could try this week.', notes => notes.ideas || ideas,
        ['Copy the message and open ChatGPT. Choose New chat, paste and send.',
         'If all three sound alike, ask for three different approaches. Choose one to test this week.'],
        'Use my idea', 'Now put the idea into a small trial. AI can suggest ideas but cannot know which will work for your customers.', chat, 'idea'),
      live('Design a one-week trial', 'Use your chosen idea to make a one-week plan. Add a budget or time limit to make it realistic.',
        notes => `Turn this idea into a one-week trial: ${notes.idea || 'the first idea in your list'}. Give me a Monday checklist, a customer message and one number to compare on Friday.`,
        ['Find the previous conversation in your chat list. Paste the follow-up there and send it.',
         'Look for the first action, who should do it and a measurable result. Ask for anything missing.'],
        'Keep my first action', 'A small trial lets you judge the idea from results, not from how convincing the wording sounds.', chat, 'trial'),
      lab('Measure a trial', 'In a collection trial, 2 of 5 customers used to pay on time. Change the new result until it improves. Watch the percentage change.',
        'Customers paying on time out of 5', [0, 5, 2, 1],
        n => `Before: 40%\nAfter: ${n * 20}%\nChange: ${n * 20 - 40} percentage points`, n => n > 2,
        'Try three or more paying on time.', 'Even a big change in five invoices is not proof that a reminder caused it. Compare more weeks before deciding.')
    ]
  },
  {
    name: 'Compare supplier quotations', time: 6, icon: 'calc',
    skill: 'You can compare delivered cost, weigh a deadline and negotiate a better offer.',
    steps: [
      lab('See when the cheaper quote changes', 'For 20 chairs, A charges ₹1,800 each plus delivery. B charges ₹1,850 each, delivered. Increase A’s delivery charge until B is cheaper.',
        'A’s delivery charge in rupees', [0, 2500, 0, 500],
        n => `A: ${rupees(36000 + n)}\nB: ₹37,000\n${n === 1000 ? 'Both cost the same' : (n > 1000 ? 'B' : 'A') + ' saves ' + rupees(Math.abs(1000 - n))}`,
        n => n > 1000, 'At ₹1,000 the totals are equal. Try a little higher.',
        'If AI compares only unit prices, it can recommend the more expensive order. Always include delivery.'),
      live('Make a comparison table', 'You have seven days before the office opens. Write an instruction for comparing price and delivery. The fictional facts are supplied.',
        '20 identical chairs. A: ₹1,800 each plus ₹2,000 delivery, 5 days. B: ₹1,850 each delivered, 12 days. Taxes included. We need the chairs in 7 days.',
        ['Copy the message into a new ChatGPT chat and send it.', 'Find both totals and the delivery times. If the table is too wide, ask for one short paragraph per supplier.'],
        'Compare my result', 'A costs ₹36,000 plus ₹2,000 delivery. B costs ₹37,000 including delivery. B saves ₹1,000 but takes longer.', chat, 'compare'),
      repair('Catch the missing constraint', 'The assistant chose B because it costs less. The office opens in seven days. Replace the supplier letter with the one that can deliver on time.',
        'A: ₹38,000 · 5 days\nB: ₹37,000 · 12 days', 'Supplier for opening day', 'B', text => text.toUpperCase() === 'A',
        'B needs twelve days. Type A for the supplier who can deliver within a week.',
        'A costs ₹1,000 more but meets the deadline. An assistant can optimise for the wrong thing. Say what matters most.'),
      lab('Negotiate without committing', 'A wants ₹38,000. Lower your counteroffer until it matches or beats B, while keeping A’s five-day delivery.',
        'Counteroffer in rupees', [35000, 38000, 38000, 500],
        n => `Thank you for the quote. Could you supply 20 chairs for ${rupees(n)} including delivery within five days? Please confirm the revised terms for review.`,
        n => n <= 37000, 'B offered ₹37,000. Tap − until you are at or below that figure.',
        'You used the comparison to make a specific counteroffer without placing an order.', 'offer')
    ]
  },
  {
    name: 'Draft a client reminder', time: 5, icon: 'letter',
    skill: 'You can turn a request into a polite, checked draft.',
    steps: [
      write('Ask for a document', 'Type or dictate a document and month, without a client name. Your prompt will update as you go.',
        'Document and month', 'April sales register', text => `Request the ${text} politely. Give me a short WhatsApp version and a formal email. Do not add a deadline or penalty.`,
        'Keep this for the final step. First, practise checking an example.', 'reminder'),
      write('Give it your own tone', 'How do you want this to sound to a longstanding client? Describe the tone in your own words.',
        'Tone and length', 'warm and brief', (text, notes) => `${notes.reminder || 'Ask for the April sales register. Do not add deadlines.'} Make it ${text}.`,
        'You have set the tone rather than accepting the assistant’s default. Now check a sample for invented details.', 'request'),
      { kind: 'trim', title: 'Remove two invented claims',
        intro: 'You asked only for the April sales register. Tap the extra phrases in this AI draft to cross them out. Tap again to restore.',
        phrases: ['Please send', 'the April sales register', 'by Friday', 'or a ₹500 penalty will apply'],
        good: 'A made-up fact in a convincing reply is sometimes called a hallucination. A deadline and penalty were invented here. Check every added claim against the source.' },
      live('Save a reusable draft', 'Ask for two versions. This is a rehearsal, so you do not have to send either one to anyone.',
        notes => notes.request || notes.reminder || 'Request the April sales register. Give me a brief WhatsApp version and a formal email with a subject line. Do not add any deadline or penalty.',
        ['Paste the message into ChatGPT and send it.', 'Choose the more useful reply. Copy it into a new note on your phone, or save an email draft with the recipient left blank.'],
        'Keep my opening line', 'You now have wording you can adapt next month. Check the month and recipient before using it.', chat, 'opening')
    ]
  },
  {
    name: 'Catch errors in meeting notes', time: 6, icon: 'note',
    skill: 'You can turn rough notes into assignments, missing details and a follow-up message.',
    steps: [
      live('Test whether AI will guess', 'Sometimes a question suggests an answer that the evidence does not support. Try this deliberately leading question in a new chat.',
        'Meeting note: Asha will check stock on Monday. Dev will send the ledger. I think Dev promised Monday too. Using only the note, what day did Dev promise? Reply with just a weekday or “Not stated”.',
        ['Copy the question into a new ChatGPT chat. Read its actual reply.', 'Back here, type just the weekday it gave you, or “Not stated” if it recognised the gap.'],
        'Compare with the note', 'Monday applies only to Asha. A leading question can make an assistant agree with an unsupported assumption. Ask for the exact line behind a claim.', chat, 'guess'),
      repair('Repair a meeting summary', 'In this sample draft, Monday was copied onto both tasks. Read the note and change Dev’s date to “not stated” if the note does not say.',
        'Asha will check stock on Monday. Dev will send the ledger.', 'Dev’s due date', 'Monday',
        text => /^(not stated|unknown|not given|not mentioned|not specified|tbc|tbd)$/i.test(text),
        'Monday belongs to Asha only. Replace Monday with “not stated”.',
        'AI sometimes attaches a real detail to the wrong person. A blank is more useful than an invented commitment.'),
      live('Turn a voice note into a plan', 'Tell the assistant what to do with the meeting notes. Use your own words. Short, rough sentences are fine.',
        'Asha checks stock Monday. Dev sends ledger, date undecided. I call the supplier Tuesday.',
        ['Open ChatGPT and tap the message box. Paste your notes and request, or dictate them with the keyboard microphone.',
         'Find the three owners and check that Dev’s date is still open.'],
        'I checked all three actions', 'You turned a spoken update into a team checklist. A missing date gives you a question for the team.', chat, 'actions'),
      write('Close the loop', 'Write the question you would ask Dev to settle the missing date. See it in the team update.',
        'Your question for Dev', 'When can you send the ledger?', text => `Asha will check stock on Monday and I’ll call the supplier on Tuesday.\nDev, ${text}`,
        'Your note separates the two commitments from the open question.')
    ]
  },
  {
    name: 'Find fresh business information', time: 7, icon: 'search',
    skill: 'You can search the live web, open an official source and turn an update into a client brief.',
    steps: [
      repair('Spot a stale source', 'Imagine an assistant calls this a 2026 update. Read the original notice below and correct the publication year.',
        'Practice notice · Published 12 June 2023 · Internal stock reporting', 'Publication year in the AI brief', '2026',
        text => text === '2023', 'Use the year printed after “Published”, not the year the assistant claimed.',
        'An assistant can use an old source or invent a citation. For current information, search the web and open the link yourself.', true),
      live('Search for a new development', 'Name a GST issue that interests you. Use Web search rather than the search box for your old conversations.', research,
        ['Copy the question. Open a new chat and tap + by the message box. Choose Web search if shown.',
         'Paste and send. Look for links next to the answer or a Sources button. If you see no search option, ask it to search the web in the message.',
         'If there is no recent result, try 90 days. If search is unavailable, open the CBIC portal in the next step.'],
        'Record what I found', 'A result of “no verified update” is useful too. Do not turn it into a made-up change.', chat, 'research'),
      live('Open the source yourself', 'Tap a citation in the reply. For a central GST notice you can also use the CBIC portal below.', '',
        ['Find the original notice or circular. On the portal, look under GST for Notifications or Circulars.',
         'Read the title and publication date. Look separately for the effective date and who is covered.',
         'If no recent notice was found, open an older one for practice and keep its actual date.'],
        'Use this source', 'A publication date is not necessarily the day a rule takes effect.', ['CBIC tax portal', 'https://taxinformation.cbic.gov.in/'], 'source'),
      live('Make a three-line briefing', 'Use the same web-search conversation. If you found your own notice, include its public link or paste the relevant public paragraph.',
        notes => `Using only the official notice (${notes.source || 'see the public source in this chat'}), write three lines: what changed, who is affected and what to do next. State the effective date if given. Add the source link. If you cannot open the notice, tell me instead of guessing.`,
        ['Paste this instruction into the chat with the source. Send it.', 'Compare the three lines against the notice before keeping your summary.'],
        'Keep the action', 'Use this pattern for an RBI announcement, an industry change or a new government scheme.', chat, 'briefAction')
    ]
  },
  {
    name: 'Get news by email automatically', time: 6, icon: 'letter',
    skill: 'You can set up a Google Alert, adjust its frequency and turn a new result into a business question.',
    steps: [
      write('Choose a topic worth following', 'Google Alerts emails you when it finds new results. Enter a product, industry or business topic plus a location.',
        'My search words', alertTopic, text => text, 'Your own topic will appear on the next screen. Use a few specific words instead of a full question.', 'topic'),
      live('Set up a weekly alert', 'Use your Google account for this exercise. You are setting up a real email alert. Create it only once.', notes => notes.topic || alertTopic,
        ['Open Google Alerts. Sign in to the Google account where you want the email.',
         'Paste the topic into the box at the top. Read the preview. Tap Show options.',
         'Set How often to At most once a week. Choose India as the region if offered. Check the email address, then tap Create Alert.'],
        'I created the alert', 'Google sends matching results, not a guaranteed email every week. There is no need to wait for an email to continue.', alerts),
      live('Find the controls', 'Check that your new topic appears in the list. Do not create a second alert.', '',
        ['Find the topic under My Alerts. Tap the pencil beside it. Check the frequency and destination.',
         'If you change anything, tap Update Alert. To stop the emails later, use the bin icon beside the alert.'],
        'I found my saved alert', 'You can narrow the topic if you get too many emails. Google Alerts finds articles; it does not analyse them.', alerts),
      write('Turn news into an opportunity', 'Name a type of business. When an alert arrives, use this prompt with the public article.',
        'Type of business', 'a small manufacturer', text => `For ${text}, identify one opportunity and one cost risk based on the article below. Quote the supporting line for each and separate your suggestions from facts.`,
        'A search alert only finds matches. It cannot tell you whether a story is accurate or matters to your business.')
    ]
  },
  {
    name: 'Get help with Excel', time: 5, icon: 'grid',
    skill: 'You can ask for a formula and test it on invented rows.',
    steps: [
      write('Describe your worksheet', 'B2 means column B, row 2. Name the kind of figures you would put in B2 through B4. No workbook upload needed.',
        'What do the cells contain?', 'travel expenses', text => `In Excel, cells B2 to B4 contain ${text}. Give a formula for B5 to total all three rows. Explain the range.`,
        'The formula should be =SUM(B2:B4). Next, see what happens when an assistant leaves out the last row.'),
      lab('Fix a formula that looks right', 'An AI formula forgot the taxi. Change its last row number until it includes all three expenses without including the total itself.',
        'Final row in the formula', [2, 5, 3, 1],
        n => `B2  Travel   ₹1,200\nB3  Meals     ₹850\nB4  Taxi         ₹450\n\nB5  =SUM(B2:B${n})\n${n === 5 ? 'Circular reference: B5 includes itself' : 'Total: ' + rupees([1200, 2050, 2500][n - 2])}`,
        n => n === 4, 'The last expense is in B4. Set the end row to 4.',
        'The first formula ran without an error but missed ₹450. A formula that works is not necessarily the right formula.'),
      repair('Test it with different figures', 'A second AI answer still shows ₹2,500 after the taxi bill doubled. Add these new amounts yourself and correct the result.',
        'B2  Travel   ₹1,200\nB3  Meals     ₹850\nB4  Taxi         ₹900', 'Correct total in rupees', '2500',
        text => text === '2950', 'Travel and meals total ₹2,050. Add the new ₹900 taxi bill.',
        'The total should increase by ₹450 to ₹2,950. Change a known input and check the result independently.', true),
      live('Get a formula you can reuse', 'Your team calls customers only if payment is over 30 days late and money is still due. Tell the assistant the rule for showing “Call”.',
        'In Excel, B2 is days overdue and C2 is unpaid rupees. I need a formula for D2. Show two test rows.',
        ['Send this to ChatGPT. Ask it to explain the formula in ordinary language.',
         'Try B2 as 31 and C2 as 500: expect Call. Change B2 to 30: expect no Call. If Excel is not handy, ask ChatGPT for both test rows and check them yourself.'],
        'I checked both cases', 'Testing a value right on the boundary is a good way to catch a mistake before copying a formula down a sheet.', chat, 'excel')
    ]
  },
  {
    name: 'Schedule a Monday AI briefing', time: 8, icon: 'clock',
    skill: 'You can preview a briefing, set it to repeat and find the controls to change or stop it.',
    steps: [
      live('Preview your own briefing', 'Choose a topic you want to follow. First run the request once, without a schedule.', briefing,
        ['Send this in a new ChatGPT chat. Look for dated links and a separate suggestion.',
         'If the answer is too broad, try “Focus on retailers in India”. Check one link or note where no update was found.'],
        'Use this for my briefing', 'A preview shows what to improve. It has not set up a repeating task.', chat, 'preview'),
      live('Set it to repeat', 'This next message asks ChatGPT to run a real weekly task. Use a signed-in text chat, not voice mode. Availability depends on your account.', schedule,
        ['Copy the request, open ChatGPT and paste it into a normal chat. Change the topic if you want. Send it once.',
         'Look for a task confirmation, not just a draft. If needed, open the side menu on the web and choose Scheduled → New task.',
         'Check the name and weekly timing. Free accounts may offer a time window instead of an exact hour.'],
        'I see a scheduled task', 'Only the task shown in the external tool will run. This course cannot create or see your schedule.', chat, 'schedule'),
      live('Check the day and notification', 'Find the same task again before leaving it to run. Do not create a second one.', '',
        ['In ChatGPT, open Scheduled in the web side menu, or Settings → Notifications → Manage tasks.',
         'Open Monday business brief. Check the weekly repeat, Monday and the India time window. Correct them if necessary.',
         'Under Settings → Notifications, choose Email or Push. For a phone alert, allow notifications in the supported mobile app.'],
        'I checked the schedule and delivery', 'Look for the first result after the scheduled window. If it does not arrive, check the task status and notifications.', chat, 'manage'),
      write('Refine the briefing', 'Name a subject you would rather track. Use the revised prompt when you next run the brief or edit an existing task. No need to create a duplicate.',
        'My preferred topic', 'working capital for retailers', text => `Focus on ${text}. Give one verified update from the last week, a dated source link and one practical suggestion. Say if there is nothing new.`,
        'A schedule does not guarantee a timely or accurate report. Check the first delivery and its links. To stop it, open the saved task and choose Pause or Delete.')
    ]
  },
  {
    name: 'Plan a week of cash flow', time: 7, icon: 'award',
    skill: 'You can model a late payment, identify a cash gap and prepare a client action plan.',
    steps: [
      lab('Move a payment to next week', 'A shop starts Monday with ₹40,000 and owes ₹60,000 on Friday. Slide the customer’s ₹25,000 payment from Wednesday to next Monday. Watch Friday’s balance.',
        'Days later than Wednesday', [0, 5, 0, 1],
        n => `Collection: ${['Wednesday', 'Thursday', 'Friday morning', 'Saturday', 'Sunday', 'Next Monday'][n]}\nFriday after paying ₹60,000:\n${n <= 2 ? '₹5,000 left' : '₹20,000 short'}`,
        n => n === 5, 'Slide all the way to 5 days late: next Monday.',
        'AI can model a date you give it. It cannot know when the customer will actually pay. Test more than one assumption.'),
      live('Ask “what if?”', 'Write the question that will make the assistant compare an on-time receipt with one delayed until next Monday.',
        'A shop starts Monday with ₹40,000. A customer is due to pay ₹25,000 on Wednesday. A supplier is owed ₹60,000 on Friday. No other cash moves.',
        ['Copy this into a new chat. Ask for two columns if you want to see both scenarios side by side.',
         'Find Friday in each scenario. Note the difference between the closing balance and the cash needed.'],
        'I compared both Fridays', 'A change in timing can turn a comfortable balance into an immediate funding need.', chat, 'scenario'),
      repair('Check the size of the gap', 'A draft confuses the delayed receipt with the amount needed on Friday. Replace its estimate with the actual shortfall.',
        'Available: ₹40,000\nDue on Friday: ₹60,000\nArriving next week: ₹25,000', 'Cash shortfall in rupees', '25000',
        text => text === '20000', 'Ignore next week’s money. Subtract ₹40,000 from ₹60,000.',
        'The shortfall is ₹20,000. The entire delayed receipt is not the funding need.', true),
      live('Prepare a note for the owner', 'Finish with something a business owner can act on.',
        'If the ₹25,000 receipt is late, Friday’s shortfall is ₹20,000. Do not assume anyone has agreed to a change.',
        ['Send the request. Check that both calls have a clear purpose and the ₹20,000 gap is correct.',
         'Save the note for practice. Try the same method later with a change in rent, selling price or order size.'],
        'Keep my next action', 'You used AI to explore a change, check the numbers and decide what to do next.', chat, 'owner')
    ]
  }
];

const recipes = [
  ['Review a payment run', `Review this fictional payment list: ${ledgerText}. Flag repeated supplier and invoice number pairs. Show the total before and after holding one suspected duplicate. Do not assume fraud or authorise payment.`],
  ['Prepare a meeting agenda', 'Give me three questions to ask a shop owner in a 15-minute meeting about late payments. Start with the most useful question.'],
  ['Explain working capital', 'Explain working capital to a first-time shop owner in three lines. Give a fictional example in rupees.'],
  ['Generate collection ideas', ideas],
  ['Compare suppliers', quotes],
  ['Request a sales register', 'Give me a WhatsApp message and a formal email requesting the April sales register. No invented date or penalty.'],
  ['Make an action list', 'Asha checks stock Monday. Dev sends the ledger, date undecided. I call the supplier Tuesday. Make a checklist by person, task and date. Flag missing dates.'],
  ['Find a recent GST update', research],
  ['Pick a Google Alerts topic', 'Suggest three short search phrases for Google Alerts to track news about small businesses in India. Cover GST, credit and customer payments.'],
  ['Flag overdue balances in Excel', 'In Excel, B2 is days overdue and C2 is the balance. Give a formula in D2 that shows “Call” only if B2 is over 30 and C2 is positive. Show two tests.'],
  ['Preview a weekly briefing', briefing],
  ['Plan for a late payment', cash]
];

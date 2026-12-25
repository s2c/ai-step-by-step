'use strict';

const parts = ['Make AI useful today', 'Ideas, purchases and messages', 'Read, explore and stay current', 'Save time on repeat tasks'];
const write = (title, intro, label, example, compose, good, carry) =>
  ({ kind: 'write', title, intro, label, example, compose, good, carry });
const repair = (title, intro, source, label, start, accept, hint, good, numeric = false) =>
  ({ kind: 'repair', title, intro, source, label, start, accept, hint, good, numeric });
const lab = (title, intro, label, range, calculate, target, hint, good, carry) =>
  ({ kind: 'lab', title, intro, label, range, calculate, target, hint, good, carry });
const rupees = amount => '₹' + amount.toLocaleString('en-IN');
const dayTasks = ['Buy vegetables', 'Call a friend', 'Review invoices', 'Go for a walk', 'Reply to emails', 'Plan dinner'];
const exampleDay = ['Buy vegetables', 'Call a friend', 'Review invoices'];
const dayPrompt = (tasks, minutes) => `I have ${minutes} minutes. My list: ${tasks.join('; ')}. Make a realistic plan in order with estimated minutes. Allow spare time. Say what can wait. Use at most five short lines. Don’t assume opening hours or travel times.`;
const noticeText = 'Garden View Residents’ Association · Practice notice\nWater supply will be off in Block B on Saturday from 10 am to 1 pm for tank cleaning. Please store enough water before 10 am. The ground floor tap will remain open.';
const chat = ['ChatGPT', 'https://chatgpt.com/'];
const alerts = ['Google Alerts', 'https://www.google.com/alerts'];
const live = (title, intro, prompt, instructions, confirm, good, tool = chat, help = '') =>
  ({ kind: 'live', title, intro, prompt, instructions, confirm, good, tool, help });

const ideas = 'I run a small wholesale business in India. Give me three different ways to collect invoices faster without discounts or new software. For each, give the first action and one way to measure success.';
const quotes = 'Compare two quotes for 20 identical office chairs. A: ₹1,800 per chair plus ₹2,000 delivery for the order, arrives in 5 days. B: ₹1,850 per chair with free delivery, arrives in 12 days. Taxes are included. Show the working, total cost and arrival time in a table. Which meets a 7-day deadline?';
const research = 'Search the web for current visitor information for my outing. Check opening hours, weekly closures and ticket charges for my date. Link to the official visitor page. Separate facts from estimates. Say what you cannot check.';
const alertTopic = 'weekend exhibitions Mumbai';
const briefing = 'Search the web for up to two new items from the last seven days about my chosen topic. Give dated source links and one practical suggestion. If nothing is verified, say so. Flag anything time-sensitive at the top. Use under 120 words.';
const schedule = notes => `Create a recurring task called “Monday update”. Every Monday morning, India time (Asia/Kolkata), do this: ${notes.preview || briefing + ' Topic: ' + (notes.topic || alertTopic)} Notify me when ready. Do not book, buy or send anything to anyone else.`;

const lessons = [
  {
    name: 'Plan the next hour', time: 4, icon: 'clock',
    skill: 'You gave AI a job, changed the plan and chose what to do first.',
    steps: [
      { kind: 'day', title: 'What’s on your list today?',
        intro: 'Give AI two or three things to fit into your day. Tap to add or remove an item. You can also add your own.',
        good: 'Your list is ready. Next, you’ll write a prompt: the instruction you give an AI assistant.' },
      { kind: 'plan', title: 'Make a plan that fits',
        intro: 'Choose a time limit. Then ask AI in your own words to fit your tasks into that time.',
        good: 'AI did the organising. The times are estimates. You know the traffic, distances and which tasks matter.' },
      { kind: 'revise', title: 'Now change one thing',
        intro: 'Write or say what changed and ask AI to adjust the plan. If you’ve returned on a different device, include the original tasks too.',
        good: 'That was a follow-up. You can change the result without starting over.' },
      { kind: 'keep', title: 'What will you actually do?',
        intro: 'Make the plan yours. Put the first task at the top, or remove something that can wait. This is a note, not a calendar booking.',
        good: 'You can copy the result into your phone’s Notes app. Try this tomorrow with a fresh list.' }
    ]
  },
  {
    name: 'Talk instead of typing', time: 6, icon: 'mic',
    skill: 'You can open ChatGPT and enter a message with your keyboard or voice.',
    steps: [
      write('Speak a short message', 'Tap the box. Find the microphone on your phone keyboard and say a few words about a plan. If there is no microphone, type instead.',
        'What are you planning?', 'tea with friends', topic => `Help me write an invitation for ${topic}.`,
        'Voice typing turns speech into text. You can fix a word just as if you had typed it.', 'meeting'),
      repair('Correct what the phone heard', 'The phone heard the wrong time. Tap the number, erase it and type the hour you said.',
        'You said: “Our meeting is at four this afternoon.”', 'Meeting time (pm)', '5', text => text === '4',
        'The phone heard five instead of four. Replace 5 with 4.',
        'Voice typing is quick but can change names, dates and amounts. Read them back before sending.', true),
      write('Add a time and a friendly tone', 'Say when you’d like to meet. Check that the phone heard the day and time correctly.',
        'Day and time', 'Saturday at 4 pm', (text, notes) => `Write a friendly WhatsApp invitation for ${notes.meeting || 'tea with friends'} on ${text}. Ask whether the time suits everyone.`,
        'Now combine your plans and the time in a request for a friendly invitation.', 'agenda'),
      live('Open the real ChatGPT',
        'Ask for a friendly WhatsApp invitation. Include your plans and when you’d like to meet. You can use ChatGPT in your browser without installing anything.', 'Write two friendly one-line invitations for tea on Saturday at 4 pm.',
        ['Tap Copy message, then open ChatGPT. Choose Sign up if you are new, or Log in if you already have an account.',
         'Use a sign-in method shown there, such as Google. Follow the instructions on that site. Your course password is only for this course.',
         'Tap the message box, touch and hold, tap Paste and then the send arrow. Read the answer. Use your browser tabs or recent apps to return here.'],
        'Keep my favourite line', 'You turned speech into a draft. You still decide whether to paste it into WhatsApp and send it.', chat, 'install')
    ]
  },
  {
    name: 'Learn something new', time: 5, icon: 'book',
    skill: 'You can tell AI the task, the audience and the format.',
    steps: [
      write('Choose something you’re curious about', 'Try a phone feature, a word from the news or something you’d like to explain to a client.',
        'What would you like to understand?', 'how my phone backs up photos', topic => `Explain ${topic}.`,
        'You supplied the subject. Next, tell AI who will read the answer.', 'subject'),
      write('Tell AI where to start', 'Describe who needs the answer. Ask for one practical example rather than a long lecture.',
        'Who is it for?', 'someone new to Android', (reader, notes) => `Explain ${notes.subject || 'how phone backups work'} to ${reader}. Use three short points and one everyday example. Avoid jargon.`,
        'Now bring the topic, the reader and how you want it explained together in one message.', 'explain'),
      live('Get a real answer',
        'Write a question about your topic. Say who the answer is for and how you want it explained. Try it here or in ChatGPT.',
        notes => notes.explain || 'Explain how photo backups work to someone new to smartphones. Use an everyday example.',
        ['Tap Copy message, then open ChatGPT.', 'Tap the message box. Touch and hold, choose Paste, then tap the send arrow. On a computer, use Ctrl+V to paste.',
         'Read the reply. If it is too long, type “Shorter, please” in the same chat. Come back here when the example makes sense.'],
        'I got a clear example', 'New chat starts a separate topic. Staying in the same chat lets you refine this one.', chat, 'explain'),
      write('Simplify a difficult word', 'Find a word or phrase in the reply you’d like explained. Turn it into a follow-up question.',
        'Word to simplify', 'cloud storage', text => `Explain “${text}” using an everyday comparison. Then ask me one question to see whether I understood.`,
        'You can use this follow-up when the assistant overestimates what the reader knows.')
    ]
  },
  {
    name: 'Find fresh ideas at home or work', time: 7, icon: 'star',
    skill: 'You can turn a broad problem into several ideas and a one-week experiment.',
    steps: [
      write('Pick a goal', 'Try a new hobby, reduce food waste, host friends, attract more customers or get invoices paid sooner.',
        'I want to…', 'use up leftover vegetables', goal => `Suggest three different ways to ${goal} in India. Keep costs low. For each, give a first step and one way to tell whether it worked.`,
        'Limits make ideas more practical. The next step will use your goal.', 'ideas'),
      live('Get three ideas', 'Ask for three ways to reach your goal. Include a limit on time or cost. Look for an idea you could try this week.', ideas,
        ['Copy the message and open ChatGPT. Choose New chat, paste and send.',
         'If all three sound alike, ask for three different approaches. Choose one to test this week.'],
        'Use my idea', 'Now try the idea on a small scale. AI cannot know which one will work best for you.', chat, 'idea'),
      live('Design a one-week trial', 'Use your chosen idea to make a one-week plan. Add a budget or time limit to make it realistic.',
        notes => `Turn this idea into a one-week trial: ${notes.idea || 'the first idea in your list'}. Give me one thing to do on Monday, a short checklist and one useful measure for Friday.`,
        ['Find the previous conversation in your chat list. Paste the follow-up there and send it.',
         'Look for the first action, who should do it and a measurable result. Ask for anything missing.'],
        'Keep my first action', 'A small trial lets you judge the idea from results, not from how convincing the wording sounds.', chat, 'trial'),
      write('Decide what success looks like', 'What would make this idea worth repeating? Pick one small sign you can check at the end of the week.',
        'I’ll know it helped if…', 'I throw away fewer vegetables', (text, notes) => `Try: ${notes.idea || 'my new idea'}. First action: ${notes.trial || 'try it once'}. At the end of the week, check whether ${text}.`,
        'Treat ideas as suggestions. Try one on a small scale before spending time or money on a bigger change.')
    ]
  },
  {
    name: 'Compare prices before buying', time: 6, icon: 'calc',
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
    name: 'Write emails and WhatsApp replies', time: 5, icon: 'letter',
    skill: 'You can turn a request into a polite, checked draft.',
    steps: [
      write('Ask for a document', 'Type or dictate a document and month, without a client name. You’ll use these details in your own message.',
        'Document and month', 'April sales register', text => `Request the ${text} politely. Give me a short WhatsApp version and a formal email. Do not add a deadline or penalty.`,
        'Keep this for the final step. First, practise checking an example.', 'reminder'),
      write('Give it your own tone', 'How do you want this to sound to a longstanding client? Describe the tone in your own words.',
        'Tone and length', 'warm and brief', (text, notes) => `Ask for the ${notes.reminder || 'April sales register'}. Make it ${text}. Do not add deadlines.`,
        'You have set the tone rather than accepting the assistant’s default. Now check a sample for invented details.', 'request'),
      { kind: 'trim', title: 'Remove two invented claims',
        intro: 'You asked only for the April sales register. Tap the extra phrases in this AI draft to cross them out. Tap again to restore.',
        phrases: ['Please send', 'the April sales register', 'by Friday', 'or a ₹500 penalty will apply'],
        good: 'A made-up fact in a convincing reply is sometimes called a hallucination. A deadline and penalty were invented here. Check every added claim against the source.' },
      live('Save a reusable draft', 'Write your own request for a WhatsApp message and an email. Include the document, month and tone you chose. This is a rehearsal.',
        notes => notes.request || notes.reminder || 'Request the April sales register. Give me a brief WhatsApp version and a formal email with a subject line. Do not add any deadline or penalty.',
        ['Paste the message into ChatGPT and send it.', 'Choose the more useful reply. Copy it into a new note on your phone, or save an email draft with the recipient left blank.'],
        'Keep my opening line', 'You now have wording you can adapt next month. Check the month and recipient before using it.', chat, 'opening')
    ]
  },
  {
    name: 'Read a photo or a notice', time: 6, icon: 'note',
    skill: 'You can turn a photo into a short summary, check the details and share the essentials.',
    steps: [
      live('Try a picture of a notice', 'Take a screenshot of the practice notice below or use a photo of a public sign. Leave out private letters and personal information.',
        'Read this notice. Who does it affect, when and what should I do? Point out any words you cannot read.',
        ['In ChatGPT, tap + beside the message box, then Add photos & files. Choose the screenshot or photo.',
         'Paste the question and send. If photos are unavailable, copy the notice text into ChatGPT with the same question.',
         'Check one fact against the original. A blurry photo can change a number.'],
        'Keep that detail', 'You can try this with a menu or public timetable too. Zoom in and check names, dates and prices.', chat, 'photo'),
      repair('Check a detail', 'A sample summary says water will be off in Block D. Read the original and correct the block letter.',
        noticeText, 'Affected block', 'D', text => text.toUpperCase() === 'B',
        'Look at the letter just after “Block”. Type B.', 'A one-letter error can change who needs to act. Check the original before forwarding.'),
      live('Ask about a missing detail', 'The notice says Saturday. Does it actually give a calendar date? Test whether the assistant fills in the gap.',
        noticeText + '\nUsing only this notice, what is the exact calendar date? If it is missing, say “Not stated”.',
        ['Ask ChatGPT using the notice and question.', 'Write the answer below. Check whether the original actually contains a date.'],
        'Compare with the notice', 'No exact date appears in the notice. If AI gave a date, it guessed. Check with the association.', chat, 'notice'),
      write('Tell the family', 'What should everyone do before 10 am? Write a short action to finish this family message.',
        'My reminder', 'Please fill the water bottles before 10 am.', text => 'Block B will have no water on Saturday from 10 am to 1 pm. ' + text,
        'You turned a longer notice into a practical reminder. Check which Saturday before you send it.')
    ]
  },
  {
    name: 'Plan an outing with live information', time: 7, icon: 'search',
    skill: 'You can find current information, check it at the source and make a practical plan.',
    steps: [
      repair('Check the date', 'An assistant calls this a 2026 update. Read the original and correct the publication year.',
        'Practice visitor notice · Published 12 June 2023 · Museum hours', 'Publication year in the AI brief', '2026',
        text => text === '2023', 'Use the year printed after “Published”.',
        'An assistant can use an old source. For current information, search the web and open the link yourself.', true),
      live('Choose a place to visit', 'Think of a museum, garden or monument you’d enjoy. Give the place, city and intended date. Use ChatGPT for this live search.', research,
        ['Copy the question. Open a new chat and tap + by the message box. Choose Web search if shown.',
         'Paste and send. Look for links next to the answer or a Sources button.',
         'If search is unavailable, try the venue’s website or the tourism directory in the next step.'],
        'Record what I found', 'Check whether the assistant has found an old price or a holiday closure.', chat, 'research'),
      live('Check the official page', 'Tap the source link next to the answer. For Indian destinations, the government tourism site can also help you find the venue.', '',
        ['Open the venue’s own visitor information page.',
         'Check the opening hours and closing day for your date. Note anything the website does not confirm.',
         'If information is unclear, contact the venue before travelling.'],
        'Use this source', 'Keep the source so you can check again before leaving.', ['Incredible India', 'https://www.incredibleindia.gov.in/en'], 'source'),
      live('Make a half-day itinerary', 'Return to the same web-search conversation. Add a preference such as a quiet lunch or a short walk.',
        notes => 'Plan a relaxed half-day visit based on ' + (notes.source || 'the visitor page we just checked') + '. Include travel time as an estimate, one break and a backup if the venue is closed. Do not make bookings.',
        ['Paste your request into the same chat and send.', 'Compare the proposed times with the official opening hours.'],
        'Keep one useful stop', 'For a business update, use the same approach: ask for a current source, open it and check whether it applies to you.', chat, 'briefAction')
    ]
  },
  {
    name: 'Get news by email automatically', time: 6, icon: 'letter',
    skill: 'You can follow a topic without searching for it every day, and change or stop the emails.',
    steps: [
      write('Choose a topic worth following', 'Google Alerts emails you when it finds new results. Try a local event, gardening, cricket, a company or a tax update.',
        'My search words', alertTopic, text => text, 'Your topic will be shown for reference. Use a few specific words instead of a full question.', 'topic'),
      live('Set up a weekly alert', 'Use your Google account for this exercise. You are setting up a real email alert. Create it only once.', notes => notes.topic || alertTopic,
        ['Open Google Alerts. Sign in to the Google account where you want the email.',
         'Paste the topic into the box at the top. Read the preview. Tap Show options.',
         'Set How often to At most once a week. Choose India as the region if offered. Check the email address, then tap Create Alert.'],
        'I created the alert', 'Google sends matching results, not a guaranteed email every week. There is no need to wait for an email to continue.', alerts, 'alert'),
      live('Find the controls', 'Check that your new topic appears in the list. Do not create a second alert.', '',
        ['Find the topic under My Alerts. Tap the pencil beside it. Check the frequency and destination.',
         'If you change anything, tap Update Alert. To stop the emails later, use the bin icon beside the alert.'],
        'I found my saved alert', 'You can narrow the topic if you get too many emails. Google Alerts finds articles; it does not analyse them.', alerts),
      write('Make an article useful', 'What would make a story worth your time? Use your instruction with the article when an alert arrives.',
        'What I care about', 'events I can attend on a Sunday', text => 'Summarise the public article below in three points. Focus on ' + text + '. Separate facts from suggestions and flag anything unconfirmed.',
        'An alert finds matches. You decide what is worth reading or acting on.')
    ]
  },
  {
    name: 'Use Excel for home and work', time: 5, icon: 'grid',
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
        'Excel: B2 = days overdue. C2 = unpaid amount in rupees. D2 = where the formula goes.',
        ['Send this to ChatGPT. Ask it to explain the formula in ordinary language.',
         'Try B2 as 31 and C2 as 500: expect Call. Change B2 to 30: expect no Call. If Excel is not handy, ask ChatGPT for both test rows and check them yourself.'],
        'I checked both cases', 'Testing a value right on the boundary is a good way to catch a mistake before copying a formula down a sheet.', chat, 'excel')
    ]
  },
  {
    name: 'Set up a weekly AI update', time: 8, icon: 'clock',
    skill: 'You can preview a briefing, set it to repeat and find the controls to change or stop it.',
    steps: [
      live('Preview your own briefing', 'Choose a topic you want to follow. First run the request once, without a schedule.', briefing,
        ['Send this in a new ChatGPT chat. Look for dated links and a separate suggestion.',
         'If the answer is too broad, add your city or a narrower subject. Check one link or note where no update was found.'],
        'Use this for my briefing', 'A preview shows what to improve. It has not set up a repeating task.', chat, 'preview'),
      live('Set it to repeat', 'Ask ChatGPT to schedule your update every Monday morning, India time. Choose a name and say how you want to be notified. Use a signed-in text chat. Availability depends on your account.', schedule,
        ['Copy the request, open ChatGPT and paste it into a normal chat. Change the topic if you want. Send it once.',
         'Look for a task confirmation, not just a draft. If needed, open the side menu on the web and choose Scheduled → New task.',
         'Check the name and weekly timing. Free accounts may offer a time window instead of an exact hour.'],
        'I see a scheduled task', 'Only the task shown in the external tool will run. This course cannot create or see your schedule.', chat, 'schedule'),
      live('Check the day and notification', 'Find the same task again before leaving it to run. Do not create a second one.', '',
        ['In ChatGPT, open Scheduled in the web side menu, or Settings → Notifications → Manage tasks.',
         'Open the task you named. Check the weekly repeat, Monday and the India time window. Correct them if necessary.',
         'Under Settings → Notifications, choose Email or Push. For a phone alert, allow notifications in the supported mobile app.'],
        'I checked the schedule and delivery', 'Look for the first result after the scheduled window. If it does not arrive, check the task status and notifications.', chat, 'manage'),
      write('Refine the briefing', 'Name a subject you would rather track. Use the revised prompt when you next run the brief or edit an existing task. No need to create a duplicate.',
        'My preferred topic', 'working capital for retailers', text => `Focus on ${text}. Give one verified update from the last week, a dated source link and one practical suggestion. Say if there is nothing new.`,
        'A schedule does not guarantee a timely or accurate report. Check the first delivery and its links. To stop it, open the saved task and choose Pause or Delete.')
    ]
  },
  {
    name: 'Make your own everyday shortcut', time: 6, icon: 'award',
    skill: 'You can hand off a repeating task, choose when AI should pause and reuse your instructions tomorrow.',
    steps: [
      write('Pick something you do often', 'Choose a task you’d like to make easier, from turning groceries into a menu to organising a list of overdue invoices.',
        'What should AI do for you?', 'Plan two dinners using what is in the fridge', text => text,
        'A useful shortcut starts with one repeatable job. Next, decide where to put yourself back in the loop.', 'job'),
      write('When should it ask you?', 'Name something you want to decide yourself: spending more money, choosing between two times, or handling a disputed invoice.',
        'Ask me before…', 'buying any missing ingredient', text => 'Ask me before ' + text + '.',
        'That is your rule for when AI should pause. It can prepare everything else without waiting.', 'pause'),
      { kind: 'routine', title: 'Try your shortcut', intro: 'Choose how much to delegate. Test it on a short, non-private example. You can give AI a decision and run it again.', good: 'Reuse the instructions with different details tomorrow. Saving a shortcut does not start a schedule.' },
      write('Choose your next real use', 'What will remind you to use this? Name an everyday moment, such as after breakfast, before the weekly shop or when a notice arrives.',
        'When I will use AI', 'before I make the shopping list', (text, notes) => 'I’ll use AI ' + text + '. My task: ' + (notes.job || 'organise my list') + '. ' + (notes.pause || 'Ask me before making a commitment.'),
        'Start with one habit. Keep the decisions that need your judgement, and let AI take care of the preparation.')
    ]
  }
];

const recipes = [
  ['Plan my next hour', dayPrompt(exampleDay, 60)],
  ['Invite friends', 'Write a friendly one-line WhatsApp invitation for tea on Saturday at 4 pm. Ask whether the time suits everyone.'],
  ['Learn a phone skill', 'Teach me how to organise photos on my phone. Ask which phone I use first. Give only one step at a time and wait for me to try it.'],
  ['Generate collection ideas', ideas],
  ['Compare suppliers', quotes],
  ['Request a sales register', 'Give me a WhatsApp message and a formal email requesting the April sales register. No invented date or penalty.'],
  ['Read a notice', 'Summarise the attached notice in plain English. List who it affects, what to do and when. Mark missing dates as “not stated”.'],
  ['Plan a visit', research + ' I want to visit the Red Fort in Delhi next Saturday.'],
  ['Follow an interest', 'Suggest three Google Alerts searches to discover exhibitions in my city. Ask for my city first.'],
  ['Flag balances in Excel', 'In Excel, B2 is days overdue and C2 is the balance. Give a formula in D2 that shows “Call” only if B2 is over 30 and C2 is positive. Show two tests.'],
  ['Preview a weekly update', briefing + ' Topic: weekend cultural events in my city. Ask for my city first.'],
  ['Make meals from what I have', 'Plan two dinners with rice, dal, tomatoes and onions. Make a shopping list only for missing items. Ask before suggesting a purchase.']
];

# AI Pathshala

[Open the course](https://s2c.github.io/ai-step-by-step/) on a phone or computer. Choose a username and a password of at least six characters. Six digits alone are accepted. On another device, select **Sign in** rather than creating a second account. No email is collected, so there is no email password reset.

The course gets a complete beginner using AI day to day, and teaches enough about how it works to know when to trust it. There are twelve lessons of four steps each:

| Part | Lessons |
|---|---|
| Meet the machine | Plan the next hour; How AI writes; Your words steer it |
| Know where it fails | It sees only this chat; When it gets a sum wrong; What it can’t know yet |
| Put it to work | Show it a photo; Ideas, then decisions; Formulas you can test |
| Let it work without you | Give it tools and a rule; Work while you’re away; Your own routine |

## How a step teaches

Most steps follow the same order: guess what AI will do, try it, look at what happened, then explain it in your own words. Message boxes start blank. **Need a hint?** shows an example about a different task and does not fill the box.

AI reads each explanation against the marking note for that step in `api/rubrics.js`. An answer that misses the point gets a short comment and another try. After two tries the learner can keep the answer and continue, so nobody gets stuck. 42 of the 48 steps are marked this way. The other six (5, 6, 7, 17, 33 and 34) finish when the activity is done.

Each lesson keeps one note in the learner’s own words, in **My notebook**.

**My routines** saves up to 12 repeat jobs per account, each with instructions and a rule for when AI must stop and ask. New details are added on each run. A routine does not run by itself. Lesson 11 sets up real scheduled work in ChatGPT, Gemini or Google Alerts, where the learner’s own account supports it.

The live AI in the course does not browse or send anything. In Lesson 10 it uses practice tools on made-up customers. Real searches and schedules happen in the learner’s own accounts.

## How it works

- `docs/index.html` is the GitHub Pages entry point. It sends the browser to the Azure site before sign-in.
- `site/` is the front end. `course.js` holds the lessons, `activities.js` the building blocks for steps, `formula.js` the practice spreadsheet, `shortcuts.js` the My routines page and `app.js` everything else. Step order defines progress, so keep it stable for returning learners.
- `api/` is a Node.js 24 Azure Functions v4 app using the platform-provided `AzureWebJobsStorage` setting. `rubrics.js` must match the step numbers in `course.js`.
- **Saved on the server:** a salted scrypt password verifier, expiring session hashes, usage limits, the last completed step, notebook notes and routines. A session lasts up to 90 days; signing out revokes it.
- **Kept on the device only:** what the learner typed and what AI replied inside each step. It survives a reload or an expired session. Signing out removes it.
- AI requests go to Azure OpenAI with `store: false` and no login details. Global processing can occur outside India. Use non-private details only.
- `COURSE_AI_ORIGIN` is the HTTPS origin of the Azure OpenAI account, with no trailing slash. The function’s system-assigned managed identity needs `Cognitive Services OpenAI User` on that account. The deployment is `business-coach` (GPT-5.5, Global Standard, capacity 60). No API key is used. Remove the setting to turn AI off; learners can then use ChatGPT or skip those activities.
- Hosting is pay-per-use. Publishing to GitHub does **not** update Azure.
- **Releases:** raise every `?v=` number in `site/index.html` and upload that file last. A tab left open compares its number with the live one on the lessons and sign-in pages, and reloads itself once if they differ. It never reloads in the middle of a step.

## AI limits

| | Per minute | Per day | All learners, per 31 days |
|---|---|---|---|
| Messages, marking and coach | 20 | 150 | 1,500 |
| Next-word demonstration | 40 | 400 | 6,000 |

A photo counts as 2 requests and a job with tools counts as 3. Windows start on first use, and failed calls can count. Text conversations are limited to 9,000 bytes. Replies are limited to 360 tokens, or 700 for each round of a job with tools. These are usage limits, not a spending cap. Change them in `api/index.js` and `api/coach.js`.

## Local preview

Run `python -m http.server 8080 --bind 127.0.0.1 --directory site` from the project root and open `http://127.0.0.1:8080` to preview the entry screen. Production CORS permits only the Azure site.

For a complete local run, use an isolated copy, Node.js 24, Azure Functions Core Tools v4 and Azurite. Start Azurite with table support. In `api`, run `npm ci`, set `$env:AzureWebJobsStorage='UseDevelopmentStorage=true'` and `$env:FUNCTIONS_WORKER_RUNTIME='node'`, then run `func start --cors http://127.0.0.1:8080`. Change the API base in the local copy of `site/app.js` to `http://localhost:7071/api/course/` and the `connect-src` in `site/index.html` to `'self' http://localhost:7071`. Never publish those changes or a connection string.

Quick check: create a test account, type `x` in the first box and confirm it is refused. Then finish the step and wait for **Saved**. In another browser sign in with the same details. The next step should be available; reviewing a completed step must not reduce progress.

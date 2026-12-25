# AI Pathshala

[Open the course](https://s2c.github.io/ai-step-by-step/) on a phone or computer. Choose a username and a new password of at least six characters. Six digits alone are accepted. On another device, select **Sign in** rather than creating a second account. No email is collected, so there is no email password reset.

Twelve lessons contain four steps each. The first case opens immediately after registration: review a fictional ₹56,000 payment run, refine a duplicate check, correct an accusation and prepare a supplier enquiry. Learners write their own instructions, generate business ideas, compare quotes, check a spreadsheet range, repair invented claims and model a late payment. Each lesson ends with an editable business prompt.

Practice cases and calculators run locally. **AI coach** opens a live GPT-5.5 conversation in the course. After reviewing the first payment run, try “What evidence should I request?” and then “Turn that into a two-line supplier email.” **Improve my prompt** gives feedback on the learner’s own wording. Nothing is sent to the model until the learner asks.

The coach does not browse, send emails or schedule jobs. Real tasks open ChatGPT, Google Alerts or an official source. Learners sign in to external services themselves and confirm completion. Lesson 11 uses ChatGPT Scheduled or Gemini Tasks where supported.

## How it works

- `docs/index.html` is the GitHub Pages entry point. It sends the browser to the dedicated Azure site before sign-in.
- `site/` contains the complete front end. Edit `course.js` for lessons, prompts and examples. The step order defines progress; keep it stable for returning learners. Working text is held in memory only. After a reload, exercises offer example prompts instead of recovering the previous draft.
- `api/` is a Node.js 24 Azure Functions v4 app using the platform-provided `AzureWebJobsStorage` setting. It stores a salted scrypt verifier, expiring session hashes, rate limits and the last completed step in an Azure table. A session lasts up to 90 days; signing out revokes it.
- The authenticated `coach` endpoint sends the question, lesson context and at most the previous question and answer to Azure OpenAI, with `store: false`. It does not send login details or persist the conversation to the course database. Global processing can occur outside India. Use fictional details only.
- For development, `COURSE_AI_ORIGIN` is the HTTPS origin of the Azure OpenAI account, with no trailing slash. The function’s system-assigned managed identity needs `Cognitive Services OpenAI User` on that account. The deployment is `business-coach` (GPT-5.5, Global Standard). No API key is used. Remove the setting to turn inference off without disabling the course.
- The course reserves each inference attempt before sending it: 5/minute and 40/day per learner, 300 per 31-day window across all learners. These fixed windows start on first use. Failed calls can count. The API limits each model request to 6,400 bytes of serialised messages and 360 completion tokens. These are usage limits, not a subscription-wide dollar budget.
- Hosting is pay-per-use. The storage website serves static files only. The API and private `CourseAccounts` table are separate from those files. Publishing to GitHub does **not** update Azure.

## Local preview

Run `python -m http.server 8080 --bind 127.0.0.1 --directory site` from the project root and open `http://127.0.0.1:8080` to preview the entry screen. Production CORS permits only the Azure site.

For a complete local run, use an isolated copy, Node.js 24, Azure Functions Core Tools v4 and Azurite. Start Azurite with table support. In `api`, run `npm ci`, set `$env:AzureWebJobsStorage='UseDevelopmentStorage=true'` and `$env:FUNCTIONS_WORKER_RUNTIME='node'`, then run `func start --cors http://127.0.0.1:8080`. Change the API base in the local copy of `site/app.js` to `http://localhost:7071/api/course/` and the `connect-src` in `site/index.html` to `http://localhost:7071`. Never publish those changes or a connection string.

Quick check: create a test account, finish a step and wait for **Saved**. In another browser sign in with the same details. The next step should be available; reviewing a completed step must not reduce progress.

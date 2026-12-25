# AI Pathshala

[Open the course](https://s2c.github.io/ai-step-by-step/) on a phone or computer. Choose a username and a new password. On another device, select **Sign in** rather than creating a second account. No email is collected, so there is no email password reset.

Twelve lessons contain four steps each. Practice chats use prepared examples. An optional guided exercise opens ChatGPT in a separate page. No AI key, real client information or software installation is needed.

## How it works

- `docs/index.html` is the GitHub Pages entry point. It sends the browser to the dedicated Azure site before sign-in.
- `site/` contains the complete front end. Edit `course.js` for lessons, reference prompts and examples. The step order defines progress; keep it stable for returning learners.
- `api/` is a Node.js 24 Azure Functions v4 app using the platform-provided `AzureWebJobsStorage` setting. It stores a salted scrypt verifier, expiring session hashes, rate limits and the last completed step in an Azure table. Answers and practice text are not uploaded. A session lasts up to 90 days; signing out revokes it.
- Hosting is pay-per-use. The storage website serves static files only. The API and private `CourseAccounts` table are separate from those files. Publishing to GitHub does **not** update Azure.

## Local preview

Run `python -m http.server 8080 --bind 127.0.0.1 --directory site` from the project root and open `http://127.0.0.1:8080` to preview the entry screen. Production CORS permits only the Azure site.

For a complete local run, use an isolated copy, Node.js 24, Azure Functions Core Tools v4 and Azurite. Start Azurite with table support. In `api`, run `npm ci`, set `$env:AzureWebJobsStorage='UseDevelopmentStorage=true'` and `$env:FUNCTIONS_WORKER_RUNTIME='node'`, then run `func start --cors http://127.0.0.1:8080`. Change the API base in the local copy of `site/app.js` to `http://localhost:7071/api/course/` and the `connect-src` in `site/index.html` to `http://localhost:7071`. Never publish those changes or a connection string.

Quick check: create a test account, finish a step and wait for **Saved**. In another browser sign in with the same details. The next step should be available; reviewing a completed step must not reduce progress.

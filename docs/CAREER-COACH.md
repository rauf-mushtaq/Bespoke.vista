# Career Coach (Phase 1 prototype)

A free, guided career assessment at `career-coach.html` for individuals.

1. **Your story:** upload a CV or LinkedIn profile PDF (PDF, Word .docx or text), add links to a website or portfolio, or write about your experience. The AI builds a career profile, with observations a coach would make.
2. **Coaching questions:** six short sections: where you are now, values, life and lifestyle, health and wellbeing (optional, needs separate consent), your 5 and 10-year future, and an "honest check".
3. **Coach's challenge:** the AI reflects back what it notices and asks 3 to 5 challenging questions about tensions in the person's own answers.
4. **Your options:** an alignment score and report (where career, lifestyle, money, family, health and values line up or conflict), five career options (same track or step up, a pivot, freelance or business, and an emerging niche) with indicative UK pay, demand, gaps and first steps, links to live searches on Indeed, Reed, LinkedIn Jobs and Adzuna, market trends and a 30/60/90-day plan.
5. **Your CV:** a tailored CV for the chosen option in three designs (Classic, Modern, Compact). It can be edited on screen and downloaded as PDF or Word. Missing numbers are marked in [square brackets], never invented.

Progress is saved in the visitor's own browser (localStorage), so they can leave and come back. **Start again** deletes everything. Uploaded files are kept in memory only. Health answers are saved only if the visitor opted in.

## Files

| Path | What it is |
|---|---|
| `build.py` (CAREER COACH section) | The page; `CAREER_COACH_API` setting near the top |
| `assets/js/career-coach.js` | The app: steps, questionnaire, Word-file reading, report and CV rendering, PDF and Word download |
| `assets/js/career-coach-demo.js` | Sample results for a fictional person, used only in preview mode |
| `assets/css/career-coach.css` | Styles for the app and the three CV designs |
| `firebase/` | The Career Coach API: a Cloud Functions for Firebase function (`careerCoach`, London region) that holds the Claude API key and calls Claude. Logic in `firebase/functions/src/` |

## Preview mode

While `CAREER_COACH_API` in `build.py` is empty, the page runs in **preview mode**: the whole flow works, but every step shows sample results for a fictional person (Sam), with a banner saying so. Nothing is sent anywhere. Use this to review the experience before going live.

## Going live

You need a Claude API account and a Firebase project on the **Blaze (pay-as-you-go)** plan. Firebase only deploys functions on Blaze; at this scale the usage normally stays inside the free allowance, but a card is required.

1. **Get a Claude API key.** Sign in at [platform.claude.com](https://platform.claude.com), add billing, create an API key, and set a monthly spend limit (see costs below).
2. **Create the Firebase project.** In the [Firebase console](https://console.firebase.google.com), add a project (for example `bespokevista-career-coach`; Google Analytics isn't needed), then upgrade it to the Blaze plan. In Google Cloud billing, add a budget alert (for example £10 a month) so you hear about any unexpected use.
3. **Install the tools and sign in** (on your computer, with Node.js 22 installed):

   ```bash
   npm install -g firebase-tools
   ```

   ```bash
   firebase login
   ```
4. **Install the function's packages and choose your project** (from the repository folder):

   ```bash
   cd firebase/functions && npm install && cd ..
   ```

   ```bash
   firebase use --add
   ```

   Pick the project you created and give it the alias `default`.
5. **Store the Claude API key as a secret** (paste the key when asked; it goes into Google Secret Manager, never into the code):

   ```bash
   firebase functions:secrets:set ANTHROPIC_API_KEY
   ```
6. **Deploy** (still in the `firebase` folder):

   ```bash
   firebase deploy --only functions
   ```

   It prints the function's address, for example `https://europe-west2-<your-project-id>.cloudfunctions.net/careerCoach`. Opening `<that address>/api/health` should show `{"ok":true,"configured":true}`.
7. **Connect the website:** paste that address into `CAREER_COACH_API` in `build.py`, run `python3 build.py`, and publish. The preview banner disappears and the privacy notice updates itself to describe the Career Coach and its providers.

The function runs in London (`europe-west2`), allows up to 5 minutes per request (the report takes 1 to 3), and scales to at most 5 instances, which also caps cost. Only the websites listed in `ALLOWED_ORIGINS` in `firebase/functions/.env` can use it (the live site, plus `http://localhost:8000` for testing). Each visitor is limited to 20 requests a minute per instance. For stronger protection against automated abuse, Firebase App Check can be added later.

### Testing locally

Put `ANTHROPIC_API_KEY=...` in `firebase/functions/.secret.local` (ignored by git), then from the `firebase` folder run `firebase emulators:start --only functions`. The function is served at `http://127.0.0.1:5001/<project-id>/europe-west2/careerCoach`. Serve the site with `python3 -m http.server 8000`, set `CAREER_COACH_API` to the emulator address in `build.py` and rebuild. Remember to set it back before publishing.

## How the AI is used

All calls use Claude Opus 5.5 (`claude-opus-5-5`) through the official Anthropic SDK, with structured outputs so every answer matches a fixed format (`firebase/functions/src/schemas.js`). Prompts are in `firebase/functions/src/prompts.js`: they set a direct UK coaching voice, forbid inventing facts, treat uploaded content as information rather than instructions, avoid assumptions based on protected characteristics, and signpost to a GP or Samaritans if someone mentions distress.

| Step | Effort | Notes |
|---|---|---|
| Profile | low | PDFs are sent as documents; Word files are converted to text in the browser. Links are read with Claude's web fetch tool. LinkedIn and social media links are skipped with a message asking for the PDF instead. |
| Challenge | medium | |
| Report | high | The longest step, usually one to three minutes. |
| CV | medium | |

Server-side fallback is turned on: if the model declines a request for policy reasons, the API retries it on its default fallback model within the same call.

## Running costs

Rough estimate at Claude Opus 5.5 prices ($4 per million input tokens, $20 per million output tokens): about **$0.40 to $1.00 per completed assessment** (profile, challenge, report and one CV), depending on the length of the uploaded documents and answers. Each extra CV is roughly $0.10 to $0.20. Check real figures in the Claude Console after the first few uses, and set a monthly spend limit there.

To cut costs by about half, change `MODEL` in `firebase/functions/src/core.js` to `claude-sonnet-5-5`. Try it on a few real assessments first, as the report quality may drop.

Firebase's Blaze plan includes 2 million function calls a month free; hosting costs at this scale are usually nil or pennies.

## Before launch: data protection checklist

The Career Coach processes CVs, career history and, if the visitor opts in, health information (special category data under UK GDPR). Before going live:

- [ ] Have the privacy notice reviewed (it gains Career Coach wording automatically once `CAREER_COACH_API` is set).
- [ ] Complete a Data Protection Impact Assessment (DPIA). It is recommended for AI processing of special category data.
- [ ] Check that Anthropic's commercial terms and data processing addendum, and Google Cloud's data processing terms for Firebase, cover this use, and add both to your records of processing.
- [ ] Decide who handles the "Book a coaching session" enquiries (topic: *Career coaching session (individuals)* on the contact form), and what you charge.

## What's not in Phase 1

- Live job listings and salaries from job board APIs (Adzuna, Reed) shown on the page. Phase 1 links to live searches instead.
- Tailoring a CV to one specific job advert, and cover letters (the "anything to emphasise" box can take a pasted advert in the meantime).
- Accounts, saving across devices, payments and paid tiers.
- Emailing the report. Visitors save it as a PDF instead.

## Web app

The Career Coach installs as its own app ("Career Coach") on phones, tablets and computers.

- **Chrome, Edge and Android:** an **Install the Career Coach app** button appears under the introduction (or use the install icon in the address bar).
- **iPhone and iPad:** Safari shows a short note: tap Share, then **Add to Home Screen**.

How it works:

| File | What it does |
|---|---|
| `career-coach.webmanifest` | App name, icons, colours and start page. Written by `build.py`. |
| `career-coach-sw.js` | Service worker that keeps the page and its files on the device, so the app opens without a connection. Written by `build.py` from `assets/js/career-coach-sw.template.js`. |
| `assets/js/career-coach-app.js` | Registers the service worker and shows the install button or the iPhone steps. |
| `assets/img/cc-maskable-*.png` | App icons with a safe margin for phones that crop icons into circles. |

The service worker only covers the Career Coach page, never caches calls to the Career Coach API, and gets a new cache name whenever a cached file changes, so updates reach people after their next visit. The AI steps still need a connection; saved progress stays available offline.

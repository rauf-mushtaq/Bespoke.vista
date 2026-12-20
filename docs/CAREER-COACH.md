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
| `worker/` | The Career Coach API: a Cloudflare Worker that holds the Claude API key and calls Claude |

## Preview mode

While `CAREER_COACH_API` in `build.py` is empty, the page runs in **preview mode**: the whole flow works, but every step shows sample results for a fictional person (Sam), with a banner saying so. Nothing is sent anywhere. Use this to review the experience before going live.

## Going live

You need a Cloudflare account (the free plan is enough) and a Claude API account.

1. **Get a Claude API key.** Sign in at [platform.claude.com](https://platform.claude.com), add billing, create an API key, and set a monthly spend limit (see costs below).
2. **Install and sign in to Cloudflare's tool** (from the `worker` folder, on your computer):

   ```bash
   cd worker
   npm install
   npx wrangler login
   ```
3. **Store the API key as a secret** (paste the key when asked; it is never stored in the code):

   ```bash
   npx wrangler secret put ANTHROPIC_API_KEY
   ```
4. **Deploy:**

   ```bash
   npx wrangler deploy
   ```

   It prints the service address, for example `https://bespokevista-career-coach.<your-subdomain>.workers.dev`. Opening `<that address>/api/health` should show `{"ok":true,"configured":true}`.
5. **Connect the website:** paste that address into `CAREER_COACH_API` in `build.py`, run `python3 build.py`, and publish. The preview banner disappears and the privacy notice updates itself to describe the Career Coach and its providers.

Only the websites listed in `ALLOWED_ORIGINS` in `worker/wrangler.toml` can use the API (the live site, plus `http://localhost:8000` for testing). Each visitor is limited to 20 requests a minute.

### Testing locally

Serve the site with `python3 -m http.server 8000` and, in another terminal, run the worker with `npx wrangler dev` after putting `ANTHROPIC_API_KEY=...` in `worker/.dev.vars` (ignored by git). Set `CAREER_COACH_API = "http://localhost:8787"` in `build.py` and rebuild. Remember to set it back before publishing.

## How the AI is used

All calls use Claude Opus 5.5 (`claude-opus-5-5`) through the official Anthropic SDK, with structured outputs so every answer matches a fixed format (`worker/src/schemas.js`). Prompts are in `worker/src/prompts.js`: they set a direct UK coaching voice, forbid inventing facts, treat uploaded content as information rather than instructions, avoid assumptions based on protected characteristics, and signpost to a GP or Samaritans if someone mentions distress.

| Step | Effort | Notes |
|---|---|---|
| Profile | low | PDFs are sent as documents; Word files are converted to text in the browser. Links are read with Claude's web fetch tool. LinkedIn and social media links are skipped with a message asking for the PDF instead. |
| Challenge | medium | |
| Report | high | The longest step, usually one to three minutes. |
| CV | medium | |

Server-side fallback is turned on: if the model declines a request for policy reasons, the API retries it on its default fallback model within the same call.

## Running costs

Rough estimate at Claude Opus 5.5 prices ($4 per million input tokens, $20 per million output tokens): about **$0.40 to $1.00 per completed assessment** (profile, challenge, report and one CV), depending on the length of the uploaded documents and answers. Each extra CV is roughly $0.10 to $0.20. Check real figures in the Claude Console after the first few uses, and set a monthly spend limit there.

To cut costs by about half, change `MODEL` in `worker/src/index.js` to `claude-sonnet-5-5`. Try it on a few real assessments first, as the report quality may drop.

Cloudflare's free plan covers 100,000 requests a day.

## Before launch: data protection checklist

The Career Coach processes CVs, career history and, if the visitor opts in, health information (special category data under UK GDPR). Before going live:

- [ ] Have the privacy notice reviewed (it gains Career Coach wording automatically once `CAREER_COACH_API` is set).
- [ ] Complete a Data Protection Impact Assessment (DPIA). It is recommended for AI processing of special category data.
- [ ] Check that Anthropic's commercial terms and data processing addendum, and Cloudflare's, cover this use, and add both to your records of processing.
- [ ] Decide who handles the "Book a coaching session" enquiries (topic: *Career coaching session (individuals)* on the contact form), and what you charge.

## What's not in Phase 1

- Live job listings and salaries from job board APIs (Adzuna, Reed) shown on the page. Phase 1 links to live searches instead.
- Tailoring a CV to one specific job advert, and cover letters (the "anything to emphasise" box can take a pasted advert in the meantime).
- Accounts, saving across devices, payments and paid tiers.
- Emailing the report. Visitors save it as a PDF instead.

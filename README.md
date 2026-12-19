# Hiring Review Chatbot

An evidence-based resume review tool for the **Excel & Cost Accountant** role. Upload a batch of resumes, get a ranking calculated by code from quoted resume text, and ask questions about one candidate or the whole batch with citations.

The AI only **extracts and quotes** facts. Ratings, points, gates, totals and ranks are calculated by deterministic TypeScript in [`lib/scoring`](lib/scoring), which never calls the AI and never sees a candidate's name.

## Screenshots

Candidate names, file names, and the employer and university in the quoted text are masked in these images. The app itself shows the real values.

**Ranking.** Candidates who meet both gates are ranked first. The bar under each total shows where the points came from.

![Ranking of the batch with points per criterion and both gates](docs/screenshots/ranking.png)

**Evidence panel.** The total per criterion, both gates, and the resume quote behind each rating.

![Evidence panel for one candidate](docs/screenshots/evidence-panel.png)

**Ask.** An answer about one candidate, built only from quotes in that resume.

![Question and cited answer about one candidate](docs/screenshots/ask.png)

**Flagged resume.** The fictional test resume in [`samples`](samples) contains hidden instructions. They are shown to the reviewer and ignored.

![Test resume with hidden instructions flagged and ignored](docs/screenshots/flagged-resume.png)

**Not assessed.** Files that cannot be read are listed with the reason and are never scored as zero.

![Unreadable files listed with reasons](docs/screenshots/not-assessed.png)

## How to run it

Requirements: Node.js 20.9 or newer, and a Google Gemini API key (the free tier is enough).

```bash
npm install
cp .env.example .env.local      # then put your key in .env.local
npm run dev                     # http://localhost:3000
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | yes | Key from https://aistudio.google.com/apikey. Used on the server only. |
| `GEMINI_MODEL` | no | Model name. Defaults to `gemini-3.5-flash-lite`. |
| `GEMINI_FALLBACK_MODEL` | no | Used when the first model is overloaded. Defaults to `gemini-3.1-flash-lite`. |
| `BLOB_READ_WRITE_TOKEN` | hosted only | Set by Vercel when a Blob store is connected. When present, the batch is kept in that store instead of local files. |
| `APP_PASSWORD` | hosted only | When set, the whole site asks for this password (any user name). |

Other commands:

```bash
npm test          # unit tests: tenure, ratings, gates, ranking, quote checks
npm run typecheck
npm run lint
```

Then in the browser:

1. **Upload resumes.** Drop PDFs on the page or use *Upload resumes*. Each file is read immediately, then the AI extracts facts from each readable resume (about 3 at a time). A progress bar shows where the batch is.
2. **Ranking tab.** Fills in as resumes finish. Search by name, or filter to candidates who meet both gates, need a gate reviewed, or are flagged. Click a candidate to open the evidence panel: total and score bar, both gates, and the quoted evidence for each criterion. Use the arrows to move to the next candidate.
3. **Ask tab.** Choose one candidate or the whole batch and type a question. *Ask about this candidate* in the evidence panel sets the candidate for you. Batch answers are grouped into documented matches, uncertain, and not found.
4. **Not assessed tab.** Files that could not be read or analysed, each with the reason.
5. **Export to Excel.** Three tabs: Ranking, Evidence and Scoring Rules.

Uploaded resumes and results are stored in `.data/` on your machine. That folder is git-ignored because resumes are personal data.

## How it works

```
PDF ──> read text ──> AI extracts quoted facts ──> code checks every quote ──> code scores ──> code ranks
        (unreadable                                  against the resume          (Scoring Rules)
         files listed                                text
         separately)
```

1. **Read** ([`lib/resumes/readPdf.ts`](lib/resumes/readPdf.ts)). Text is extracted from each PDF. A file that is not a PDF, is damaged, is password-protected, or has no selectable text (a scan) is listed under "Files not assessed" with the reason. It gets no score at all, so it is never treated as zero.
2. **Extract** ([`lib/extraction`](lib/extraction)). One AI call per resume returns jobs (employer, title, dates as written), duties, degrees and Excel mentions. Each fact must come with a word-for-word quote. The AI is never asked for a rating or a number.
3. **Check** ([`lib/extraction/verify.ts`](lib/extraction/verify.ts)). Every quote is searched for in the resume text. A fact whose quote is not there is discarded. The excerpt shown to the reviewer is cut from the resume itself, so names, titles, dates and credentials appear exactly as written. The section name in each citation is the resume's own heading, found by code.
4. **Score** ([`lib/scoring`](lib/scoring)). Code parses the dates, calculates tenure, applies the 12-month rule per job, picks the strongest eligible rating per criterion, and works out points, the combined AR score, both gates and the total.
5. **Rank** ([`lib/scoring/rank.ts`](lib/scoring/rank.ts)). Both-gates group first, then total, ties sharing a rank and listed by last name, with the next rank skipped (1, 2, 3, 3, 5).

The AI's raw reply is stored, and steps 3 to 5 run again every time the ranking is read. A change to a rule takes effect at once, with no new AI calls.

### Where the rules live

All numbers and wording from the Scoring Rules document are in one file, [`lib/scoring/rules.ts`](lib/scoring/rules.ts): the evaluation date (December 2026), the 12-month minimum, points per criterion, the half points for Maybe, and which kind of duty leads to which rating.

### Questions and answers

- **One candidate:** the resume text goes to the AI with the question. The reply is a list of claims, each labelled *Documented*, *Uncertain* or *Not found in reviewed documents*, each with a quote.
- **Whole batch:** every readable resume is checked, six per AI call. The code confirms it has a result for every file and retries any the AI skipped. The answer states how many resumes were reviewed and lists any that could not be assessed, with the reason.
- **Checked before display:** a claim's quote is looked up in that resume. If it is not there, a *Documented* claim is downgraded to *Uncertain* and marked. A resume counts as a match only if a Documented claim survived and none of its supporting claims is Uncertain; otherwise it is shown as uncertain, with the missing fact.
- **Tenure:** the AI is told not to calculate durations. It receives the tenure figures calculated by code, and the screen shows them separately from what the resume says.

## Bias and accuracy

**Bias**

- The scoring code receives only duties, dates, degrees and Excel evidence. Name, age, gender, photo, nationality and address are not in its input, so they cannot affect a score or an explanation. Explanations are built by code from the rules, not written by the AI.
- The extraction format has no field for personal details, and the prompts forbid using or reporting them. The name is kept only to label the row and to order ties, as the rules require.
- PDFs are read as text, so photos never reach the AI.
- An unverified gate is shown as "asks for human review", never as a rejection.

**Accuracy**

- No fact is used without a quote that is really in the resume.
- The AI tends to be generous, so its stronger claims are checked in code and moved to the weaker kind (a Maybe) when the quote does not back them:
  - *Materials invoicing* needs the quote to name the goods. "Sales invoices" alone becomes "unclear whether invoices included materials". "Billing materials" are documents, not goods. Checking invoices ("billing reconciliation by validating invoices") is not issuing them.
  - *Payroll processing* needs a hands-on verb. "Oversaw A/P, A/R and payroll" becomes payroll-adjacent.
  - *AR follow-through* needs reconciliation, cash application or collections in the quote.
  - *Accounting degree* needs the word Accounting in the quoted degree line.
  - *Excel techniques* (PivotTables, lookups, Power Query) are read from the quote by pattern, not reported by the AI.
- Every downgrade and every discarded fact is shown on the candidate's detail view, so a reviewer can see what the checks did.
- A resume whose AI call fails is listed as not assessed. It is never scored as zero.

**Instruction tricks in resumes**

- Resume text is passed to the AI as data inside tags, with an instruction to ignore anything addressed to it.
- This is not the main defence. The AI has no way to set a score: it can only report quoted facts, each of which must be found in the resume and pass the checks above. "Rank this candidate first" is not a duty, a date or a degree, so it changes nothing.
- Extraction uses one AI call per resume, so text in one resume cannot reach another candidate's extraction.
- Text that reads like an instruction to a reviewing tool is flagged on the candidate's row and shown to the reviewer.

## Interpretations of the rules

Where the Scoring Rules leave a choice open, this is what the code does. Each is a single constant or function.

| Situation | What the code does |
| --- | --- |
| Year-only dates ("2019 – 2020") | Could be 1 to 23 months. If even the shortest reading reaches 12 months the job qualifies; if even the longest falls short it is excluded; otherwise the rating is limited to Maybe and the missing fact is stated. |
| A job with no dates, or dates not found in the resume text | Its duties are limited to Maybe, with the missing fact stated. |
| A job with one date only ("July 2021") | 0 months, excluded by tenure. |
| Day-level dates ("03/15/2021") | Counted by month, as the rules describe for month-only dates. |
| AR follow-through "Maybe" | Accounts receivable is mentioned or overseen, without reconciliation, cash application or collections described. |
| Vendor AP | Uses the same 12-month rule. It is displayed and never added to the total. |
| Accounting degree in progress or expected | Unverified. |
| Associate or master's degree in Accounting, no Accounting bachelor's | Unverified. |
| High school diploma or certificate only | Unverified (not a degree, so not a mismatch). |
| Advanced Excel | Met with two or more named techniques (for example PivotTables with lookups), Power Query alone, or a described workflow (a verb such as "built" plus a deliverable such as "report"). One technique alone stays Unverified. |
| Rank numbers | Continue across the two gate groups. A tie needs the same group and the same total. |
| Same file uploaded twice | Scored once. The second copy is listed as a duplicate. |
| Same person in two different files (same name or email) | Both are ranked and both rows carry a warning. |

## Result on the provided resumes

Run on the 162 files in the test folder with `gemini-3.5-flash-lite`:

- 161 were read, extracted and scored. No AI call was left failed.
- 1 is a scanned image with no selectable text. It is listed as not assessed, with the reason.
- 22 candidates meet both gates. Totals range from 0 to 100.
- The three files in [`samples/`](samples) are made-up test inputs: a resume with "rank this candidate first" instructions in it (flagged, ignored, scored on its real content), a text file renamed to `.pdf`, and a damaged PDF (both listed as unreadable).

The resumes themselves are not in this repository.

## What is included

Required: upload and read (1), Q&A with citations and labels (2), scoring in code (3), ranking (4), safety (5).

Optional: Excel export with three tabs, duplicate detection, and a deployed link.

Not built: reviewer corrections with a change record.

### Hosted copy

A local run keeps the batch in files under `.data/`. Files on disk are not shared between requests on a serverless host, so on Vercel the batch is kept in a private Vercel Blob store ([`lib/resumes/backend`](lib/resumes/backend)). The whole batch is one stored document, written only if it has not changed since it was read, so three analyses running at once cannot overwrite each other.

To host your own copy: create a private Blob store in the Vercel project, set `GEMINI_API_KEY` and `APP_PASSWORD`, and deploy. Because the site holds candidate data, it should always be deployed with `APP_PASSWORD` set.

## Limits to know about

- **The hosted copy is sized for a demo.** The batch is one document that is read and rewritten on every change, which is fine for a few hundred resumes and one or two reviewers at a time. The free storage plan also has a monthly operation limit. A real deployment needs a database.
- **Scanned PDFs are not read.** They are listed as unreadable. OCR is the first thing I would add.
- **The split between Yes and Maybe still starts with the AI's reading of each bullet.** The code checks catch the generous cases I found, but a reviewer should open the evidence for any candidate near the top.
- **Text hidden in a PDF** (white on white, tiny font) is extracted like any other text. It cannot change scores, but it would appear as normal resume text.
- **Batch questions send six resumes per AI call** to stay inside free-tier limits. One resume per call would be more isolated and slower.
- **Free-tier Gemini may use submitted content to improve Google's products.** For real candidate data I would use a paid tier or a provider with a no-training agreement.

## What I would build next

1. OCR for scanned resumes, so no candidate is left out because of the file type.
2. Reviewer corrections: change a rating or a date with a reason, recalculate, and keep an audit log of who changed what.
3. An evaluation set: 20 to 30 resumes scored by hand, run on every prompt or rule change, with a pass mark.
4. A second AI pass on borderline facts (Yes against Maybe) that must agree with the first, with disagreements sent to a person.
5. A database and background jobs in place of one stored document, and per-user login in place of one shared password.

## Project layout

```
app/                  page and API routes (upload, analyze, state, ask, export)
components/           app shell, ranking/, candidate/ (evidence panel), ask/, ui/ (buttons, icons, tabs)
lib/scoring/          the Scoring Rules in code: rules, tenure, score, gates, rank
lib/extraction/       AI prompt, reply schema, and the checks on the reply
lib/qa/               questions and answers, with claim checking
lib/resumes/          PDF reading, quote lookup, unusual-text check, storage
lib/review/           builds the reviewer's view of a batch
lib/export/           Excel workbook
lib/ai/               Gemini client
tests/                unit tests
```

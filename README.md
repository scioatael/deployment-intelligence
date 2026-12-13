# Deployment Intelligence: Personal AI assistant ecosystem

**Start from the customer problem, let tests be the gate, and track maturity.**

The tool lets track the latest AI tool releases related to your customer problem, suggest relevant evals and continously build the second brain of the deployment knowledge.

## The idea

1. **Opportunity tree.** The team keeps an opportunity solution tree: the outcome, the customer problems we have validated, and the solutions we bet on. People edit it by hand in the Sheet. The tool only reads it.
2. **Scan into an inbox.** New tools, models, agents and releases come from four places: a web market scan, the email inbox, Drive notes and newsletters. Each one is matched to the tree in one of three ways: it serves an existing solution, it is a new solution for a known problem, or nothing fits.
3. **Qualify, save for later or reject.** A person decides. Nothing reaches testing without a reason that traces back to a customer problem. "Save for later" keeps a relevant signal for the development team in the Market signals knowledge base: we do not act on it now, but it feeds workshops, exploration and benchmarks.
4. **Evals.** Evals belong to a solution in the tree, not to a vendor. Each solution has a reusable eval set; every candidate that serves it runs the same set, plus the core evals. Core evals are run on every candidate, always, and belong to no solution (in the demo data only E-07, the EU data check). Claude proposes new evals only for gaps. An eval with runs is locked: changing it creates a new version (E-03 becomes E-03b) and old runs stay on record. Tests run outside the tool.
5. **Results, proven on the tree.** Each run is one row (eval × vendor × date), imported as CSV. Re-testing adds a row and the latest run counts. Results show up on the opportunity tree under the solution each eval belongs to, for example "Proven by our evals: Cadenza Labs, reply speed ✓, interruptions ✗". That closes the loop: problem → candidate → eval → proof back on the problem. Only our own runs count. A vendor's claim never does.

## The app (seven tabs)

| Tab | What you do there |
|---|---|
| Inbox | Review candidates with their source and the exact quote. Each shows how it matches the tree. Qualify it, save it for later or reject it, or paste a newsletter, email or notes to find more. Quotes are checked word for word in code. |
| Evals | For each qualified candidate: the eval set it runs and its latest runs. Save a run plan to Drive (a dated snapshot for whoever runs the tests) or propose evals for gaps. |
| Results | Import eval runs as CSV and see the latest result per eval. The proof appears on the opportunity tree. A daily scheduled task also imports new CSV files (company, test, result, pass, optional date) from the Drive folder "results": it checks each row against the eval library, appends valid rows with the file name as source, logs every file in the Sheet's "Import log" tab and moves it to results/imported. Prompt: scheduled/results-import-prompt.md. |
| Ask | Ask questions about the product, partners and market. Answers use only the tool's data and cite every point by id, tagged as test evidence, test planned, market signal (a claim, not tested) or opportunity tree. Code checks that every cited id exists. |
| Market signals | The knowledge base of saved signals for the development team, for workshops, exploration and benchmarks. No tests, no further action. |
| Opportunity tree | Read only. Under each problem and solution: what the scan found and what our own evals have proven. |
| Eval library | Every eval, listed once: the core evals (run on every candidate, tied to no solution) first, then the eval set of each solution. Edit or remove unrun evals; create a new version of, or retire, evals that have runs. The Sheet's Tests tab is the source of truth. |

## Data

- **Market scan items are real public releases, with links.** Examples: AgentPhone phone numbers for agents (9 Dec 2026). We hold no test results for them and never invent any.
- **All data is only an example.** Everything except the market-scan items is fictional: the partners Cadenza Labs, Saunter.ai and Ottavo Labs, with their tests and results. Items from the inbox, Drive and newsletters are labelled as samples.

## How it is built

- **Google Sheet "Deployment Intelligence – ecosystem ledger"** is the system of record. Its tabs are Opportunity tree (protected, edited by hand), Categories, Inbox, Tests, Results and Market signals. Drive folder: "Deployment Intelligence", with a subfolder for test plans.
- **The app** (`frontend/`) is one HTML page published as a Claude artifact. It works live on the Sheet through the user's Google connectors and falls back to a built-in snapshot. Claude reads text, matches candidates to the tree and drafts tests. Plain code checks quotes and tree ids, writes the rows and works out what is proven under each solution.
- **Claude Code** built it. A scheduled market scan (`scheduled/market-scan-prompt.md`) searches the web every day, matches what it finds to the tree and adds new rows to the Inbox. It never touches the tree.
- `data/gen.py` writes the seed for every tab. `python3 scripts/build.py` rebuilds the app.

## Setup

The Google Sheet and Drive ids are not in the repo. Copy `config.example.json` to `config.local.json` (git ignores it) and fill in your own ids. Then run `python3 scripts/build.py`:

- `frontend/index.html` is built with placeholders and runs on the built-in demo snapshot.
- `frontend/index.local.html` is built with your ids and works live on your Sheet. Publish this one.
- `scheduled/local/` holds the scheduled-task prompts with your ids filled in.

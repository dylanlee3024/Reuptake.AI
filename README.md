# Reuptake.AI

> AI-powered medical research assistant that searches 20+ clinical databases to give you scientifically grounded answers

## Overview

Reuptake.AI takes a plain-language medical question, generates targeted search keywords from it, and fans those queries out across 20+ biomedical databases simultaneously — pulling 100+ peer-reviewed journals per prompt. A Gemini-powered AI then synthesizes all that clinical evidence into a single, cited answer. The result is a research workflow that used to take hours compressed into seconds, backed by real science rather than model hallucination.

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS
- **UI Components**: shadcn/ui, Radix UI primitives, react-resizable-panels
- **State Management**: Zustand
- **Backend**: Node.js, Express (tsx)
- **Auth & Database**: Firebase (Auth + Firestore)
- **AI**: Google Gemini API
- **Payments**: Stripe
- **Data Viz**: Recharts, Mermaid.js (biological pathway diagrams)
- **Medical APIs**: PubMed, Europe PMC, PLOS, medRxiv/bioRxiv, ClinicalTrials.gov, CrossRef, OpenAlex, CORE, Unpaywall, Semantic Scholar, arXiv

## Getting Started

### Prerequisites

- Node.js 18+
- npm

### Installation

```bash
git clone https://github.com/dylanlee3024/Reuptake.AI.git
cd Reuptake.AI
npm install
```

### Configuration

Copy the example env file and fill in your keys:

```bash
cp .env.example .env
```

Then edit `.env` with your credentials (see Required Configuration below).

### Running Locally

```bash
# Start both frontend (port 5173) and backend (port 3001) together
npm run dev:all

# Or separately
npm run dev       # frontend only
npm run server    # backend only
```

### Required Configuration

Create a `.env` file in the project root. The following keys are needed:

| Variable | Description |
|---|---|
| `VITE_FIREBASE_API_KEY` | Firebase project API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase auth domain |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase messaging sender ID |
| `VITE_FIREBASE_APP_ID` | Firebase app ID |
| `VITE_GEMINI_API_KEY` | Google Gemini API key (powers AI analysis) |
| `STRIPE_SECRET_KEY` | Stripe secret key (required for payments) |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret |
| `PUBMED_API_KEY` | PubMed/NCBI API key (optional — raises rate limits) |
| `OPENALEX_KEY` | OpenAlex API key (optional) |
| `CORE_API_KEY` | CORE API key (optional) |
| `API_EMAIL` | Your email, used as a polite identifier for some APIs |

> ⚠️ Note: Some configuration files containing API keys and secrets have been excluded from this repository for security. See above for what you'll need to supply.

You'll need to set up your own Firebase project (free tier works) and a Google Gemini API key. Most of the journal APIs are free or have generous free tiers — a university or student email address significantly expands access to several of them.

## Engineering Notes

### Challenges

The hardest problem was accuracy. Getting the AI to retrieve *relevant* journals — not just topically adjacent ones — required significant iteration on how prompts are decomposed into search keywords. Too broad and the results are noise; too narrow and you miss important literature. The other major challenge was synthesis: pulling 100+ articles from 10+ sources, each with different schemas and reliability levels, and producing a single coherent answer without losing citation fidelity.

### Breakthroughs

Two things changed the trajectory of the project. First, using a student/academic email address as the API identifier unlocked much higher rate limits and broader journal access across multiple APIs — a small trick that made a big practical difference. Second, persisting fetched articles into the chat session's context (rather than discarding them after each query) meant the AI could reference earlier findings in follow-up questions, making the tool feel like an actual research session rather than a stateless search engine.

## Screenshots

<!-- screenshots -->

## License

MIT

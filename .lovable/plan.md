
# Landing Page for ReuptakeAI

## Overview
Create a single-page landing page at `/landing` that introduces ReuptakeAI as a clinical research intelligence platform. The page will use the existing clinical teal/slate color palette and Inter typography.

## Page Sections

### 1. Hero
- ReuptakeAI logo (Beaker icon) + name
- Headline: "Your AI-Powered Research Copilot"
- Subheadline explaining the value prop (search 10+ biomedical databases, AI analysis, personal library)
- Two CTAs: "Get Started Free" (links to `/auth`) and "See How It Works" (scrolls down)

### 2. Problem Statement
- Brief section addressing the pain: "Searching PubMed, CrossRef, and arXiv separately wastes hours. ReuptakeAI unifies them."

### 3. Key Features (3-column grid)
- **Federated Search** -- Query 10+ databases simultaneously with automatic deduplication
- **AI Analysis** -- Study type classification, methodology scoring, conflict-of-interest flagging
- **Personal Library** -- Organize, annotate, and chat with your saved articles

### 4. Who It's For (audience cards)
- Biohackers researching supplements, nootropics, and protocols
- Medical professionals staying current with clinical evidence
- Graduate students and researchers doing literature reviews

### 5. How It Works (3 steps)
- Ask a question -> AI searches 10+ databases -> Review, analyze, and save

### 6. Final CTA
- "Start Researching Smarter" button linking to `/auth`
- Brief trust line: "Free to start. No credit card required."

## Technical Details

### New file: `src/pages/Landing.tsx`
- Self-contained single-file component, no new dependencies needed
- Uses existing UI components: `Button`, `Card`, `Badge`
- Uses existing icons from `lucide-react`: `Beaker`, `Search`, `Brain`, `BookOpen`, `ArrowRight`, `FlaskConical`, `Users`, `GraduationCap`
- Smooth scroll for "See How It Works" using `document.getElementById().scrollIntoView()`
- Fully responsive (mobile-first with Tailwind breakpoints)
- Uses only the clinical palette CSS variables (primary, background, foreground, muted, card, etc.)

### Route registration: `src/App.tsx`
- Add `import Landing from "./pages/Landing"`
- Add `<Route path="/landing" element={<Landing />} />` as a public route (outside ProtectedRoute, alongside `/auth`)

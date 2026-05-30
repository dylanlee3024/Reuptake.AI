# ReuptakeAI — Agent Guidelines

## Project Identity

ReuptakeAI is a clinical research intelligence platform for biohackers and medical professionals. The design language is **authoritative, secure, and clinical** — not playful or consumer-grade. Every UI decision should reinforce trust and scientific rigor.

## Design System

- **Aesthetic**: Dark-first clinical interface with high-contrast data presentation
- **Typography**: Clean, precise — optimized for scanning dense scientific metadata
- **Color tokens**: All colors use HSL via CSS custom properties in `index.css` and `tailwind.config.ts`. Never use raw color values in components.
- **Components**: Built on shadcn/ui with Radix primitives. Extend via variants, don't override.

## Architecture Constraints

- **No backend/cloud**: All functionality runs client-side. AI features use mock services in `src/services/mockAiService.ts`. Do not introduce Supabase, edge functions, or external API keys without explicit user approval.
- **No new frameworks**: React + Vite + Tailwind only. No Next.js, Vue, Angular, or SSR.
- **State management**: Zustand stores only (`searchStore.ts`, `collectionsStore.ts`). No Redux, no Context API for global state.
- **API adapters**: Each data source has its own adapter in `src/services/apiAdapters/`. All return `UnifiedArticle` from `src/services/types.ts`. New sources must follow this pattern.

## Key Domain Concepts

### UnifiedArticle
The core data type. Every search result from every source is normalized into this shape. Key fields: `title`, `authors`, `journal`, `doi`, `abstract`, `peerReviewed`, `source`, `isPreprint`, `isClinicalTrial`, `publicationDate`.

### Study Types
Classified via heuristic text matching in `mockAiService.ts#detectStudyType()`. Types: RCT, Meta-Analysis, Systematic Review, Cohort Study, Case Report, Animal Study, In Vitro, Review, Clinical Trial, Prospective Trial. Each has an assigned evidence level (1-5) and display color in `studyTypeColors.ts`.

### Collections
User-created article groups stored in Zustand (`collectionsStore.ts`). Articles are referenced by ID. Collections support chat (scoped AI context), related works discovery, and fuzzy search.

### Search Orchestration
`searchOrchestrator.ts` fires all 10 API adapters in parallel via `Promise.allSettled`, reports per-source status via callback, deduplicates results by DOI, and sorts by peer-review status + date.

## File Conventions

| Path | Purpose |
|------|---------|
| `src/services/apiAdapters/*.ts` | One file per data source, exports an `ApiAdapter` |
| `src/services/types.ts` | All shared TypeScript interfaces |
| `src/stores/*.ts` | Zustand stores |
| `src/components/ui/*.tsx` | shadcn/ui primitives (rarely modified) |
| `src/components/*.tsx` | Feature components |
| `src/pages/*.tsx` | Route-level pages |
| `src/services/mockAiService.ts` | All mock AI logic (chat streaming, article analysis, study type detection) |

## Implementation Guidelines

1. **Study type badges** must use the color map from `studyTypeColors.ts` — never hardcode badge colors
2. **Chat responses** stream word-by-word. The mock service simulates this; any real AI integration must preserve streaming UX
3. **Article analysis** returns structured data (`ArticleAnalysis` type) — key findings, methodology assessment, COI, optional Mermaid diagram, evidence level
4. **Mermaid diagrams** render via `MermaidDiagram.tsx` using dynamic import of the `mermaid` library
5. **Download summaries** export as Markdown via client-side Blob creation
6. **Deduplication** is DOI-based — articles without DOIs are kept as-is
7. **Evidence scoring** in chat counts peer-reviewed sources among cited articles

## What NOT to Do

- Don't add authentication or user accounts (no backend)
- Don't call external AI APIs directly from the client
- Don't use `localStorage` for article data (Zustand in-memory only, currently)
- Don't modify shadcn/ui primitives in `src/components/ui/` unless adding new variants
- Don't introduce new state management libraries
- Don't use raw Tailwind colors (`bg-blue-500`) — use semantic tokens (`bg-primary`)

## Future Roadmap (Not Yet Implemented)

- **ReuptakeAI cloud integration**: Replace mock AI with real edge functions (`chat` streaming + `analyze-article` structured output)
- **Semantic vector search**: Supabase Vector / pgvector for collection-level similarity search
- **PDF parsing**: Extract full-text from DOI/PDF links for deeper analysis
- **Persistent storage**: Move collections from Zustand to a database

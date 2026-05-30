import type { UnifiedArticle } from "./types";

/**
 * Calculates a letter grade (C to A+) for a research article based on its metadata quality.
 * 
 * Algorithm Factors:
 * 1. Date Recency: Newer articles get higher scores.
 * 2. Citation Count: High citations boost score.
 * 3. Journal Presence: Peer-reviewed journals get a boost.
 * 4. Study Type: Meta-analyses/Systematic Reviews get a bonus.
 * 
 * The score is capped at a minimum of 'C' (65 points).
 */
export function calculateSourceGrade(article: UnifiedArticle): string {
    let score = 70; // Start at base level (C+/B-)

    // 1. Date Recency (Max +15)
    // Try to parse year from date string if available
    const yearMatch = article.publicationDate?.match(/(\d{4})/);
    const currentYear = new Date().getFullYear();
    if (yearMatch) {
        const year = parseInt(yearMatch[1]);
        const age = currentYear - year;

        if (age <= 2) score += 15;      // Very recent
        else if (age <= 5) score += 10; // Recent
        else if (age <= 10) score += 5; // Acceptable
        // Older than 10 years gets no bonus (but no penalty)
    }

    // 2. Citation Count (Max +20)
    if (article.citationCount) {
        if (article.citationCount > 100) score += 20;
        else if (article.citationCount > 50) score += 15;
        else if (article.citationCount > 10) score += 10;
        else if (article.citationCount > 0) score += 5;
    }

    // 3. Journal Credibility (Max +10)
    // If it has a specific journal name (not generic "Article" or "Journal")
    if (article.journal && article.journal.length > 3 && !article.journal.toLowerCase().includes("preprint")) {
        score += 10;
    }

    // 4. Study Type / Title Keywords (Max +10)
    const titleLower = article.title.toLowerCase();
    const abstractLower = (article.abstract || "").toLowerCase();

    if (titleLower.includes("meta-analysis") || titleLower.includes("systematic review")) {
        score += 10;
    } else if (titleLower.includes("randomized") || titleLower.includes("clinical trial")) {
        score += 8;
    } else if (abstractLower.includes("double-blind") || abstractLower.includes("cohort")) {
        score += 5;
    }

    // Cap score at 100
    score = Math.min(score, 100);

    // Convert numeric score to letter grade (Min C)
    if (score >= 97) return "A+";
    if (score >= 93) return "A";
    if (score >= 90) return "A-";
    if (score >= 87) return "B+";
    if (score >= 83) return "B";
    if (score >= 80) return "B-";
    if (score >= 77) return "C+";

    return "C"; // Floor grade
}

import type { Article } from "@/data/mockData";

export type StudyType =
  | "RCT"
  | "Meta-Analysis"
  | "Systematic Review"
  | "Cohort Study"
  | "Case Report"
  | "Animal Study"
  | "In Vitro"
  | "Review"
  | "Clinical Trial"
  | "Prospective Trial";

export interface ArticleAnalysis {
  keyFindings: string[];
  studyType: StudyType;
  methodologyAssessment: string;
  conflictsOfInterest: string;
  mermaidDiagram: string | null;
  evidenceLevel: number; // 1-5
}

// Detect study type from abstract/title heuristics
export function detectStudyType(title: string, abstract: string): StudyType {
  const text = `${title} ${abstract}`.toLowerCase();
  if (text.includes("meta-analysis")) return "Meta-Analysis";
  if (text.includes("systematic review")) return "Systematic Review";
  if (text.includes("randomized controlled") || text.includes("rct")) return "RCT";
  if (text.includes("prospective trial") || text.includes("prospective")) return "Prospective Trial";
  if (text.includes("clinical trial") || text.includes("trial design")) return "Clinical Trial";
  if (text.includes("cohort")) return "Cohort Study";
  if (text.includes("case report")) return "Case Report";
  if (text.includes("animal model") || text.includes("mouse model") || text.includes("mice")) return "Animal Study";
  if (text.includes("in vitro") || text.includes("cell line") || text.includes("fibroblasts")) return "In Vitro";
  if (text.includes("review")) return "Review";
  return "Review";
}

const STUDY_TYPE_EVIDENCE: Record<StudyType, number> = {
  "Meta-Analysis": 5,
  "Systematic Review": 5,
  "RCT": 4,
  "Clinical Trial": 4,
  "Prospective Trial": 4,
  "Cohort Study": 3,
  "Case Report": 2,
  "Animal Study": 2,
  "In Vitro": 1,
  "Review": 3,
};

// Mock analysis — simulates what an AI edge function would return
export function analyzeArticle(article: { title: string; abstract: string; authors: string[]; journal: string; doi: string }): Promise<ArticleAnalysis> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const studyType = detectStudyType(article.title, article.abstract);
      const sentences = article.abstract.split(/\.\s+/).filter(s => s.length > 20);
      const keyFindings = sentences.slice(0, Math.min(4, sentences.length)).map(s => s.trim().replace(/\.$/, "") + ".");

      const hasMermaid = article.abstract.toLowerCase().includes("pathway") ||
        article.abstract.toLowerCase().includes("mechanism") ||
        article.abstract.toLowerCase().includes("signaling") ||
        article.abstract.toLowerCase().includes("axis");

      const mermaidDiagram = hasMermaid
        ? `graph TD
    A[Intervention] --> B[Primary Target]
    B --> C[Pathway Activation]
    C --> D[Cellular Response]
    D --> E[Clinical Outcome]
    B --> F[Secondary Pathway]
    F --> D
    style A fill:#4f46e5,color:#fff
    style E fill:#059669,color:#fff`
        : null;

      resolve({
        keyFindings,
        studyType,
        methodologyAssessment: generateMethodologyAssessment(article.abstract, studyType),
        conflictsOfInterest: generateCOI(article.journal),
        mermaidDiagram,
        evidenceLevel: STUDY_TYPE_EVIDENCE[studyType] || 3,
      });
    }, 1500);
  });
}

function generateMethodologyAssessment(abstract: string, studyType: StudyType): string {
  const nMatch = abstract.match(/\b(\d{1,5})\s*(participants?|patients?|subjects?|adults?|individuals?)\b/i);
  const sampleSize = nMatch ? parseInt(nMatch[1]) : null;

  let assessment = `**Study Design**: ${studyType}\n\n`;
  if (sampleSize) {
    assessment += `**Sample Size**: n=${sampleSize}. `;
    if (sampleSize < 50) assessment += "This is a relatively small sample — findings should be interpreted with caution and replicated in larger cohorts.";
    else if (sampleSize < 500) assessment += "Moderate sample size. Statistical power may be adequate for primary endpoints but limited for subgroup analyses.";
    else assessment += "Large sample size providing good statistical power for detecting meaningful effect sizes.";
  } else {
    assessment += "Sample size not explicitly stated in abstract. Review full text for participant numbers.";
  }

  if (studyType === "Review" || studyType === "Meta-Analysis" || studyType === "Systematic Review") {
    const trialMatch = abstract.match(/(\d+)\s*(trials?|studies|RCTs)/i);
    if (trialMatch) assessment += `\n\n**Included Studies**: ${trialMatch[0]} analyzed.`;
  }

  return assessment;
}

function generateCOI(journal: string): string {
  const highImpact = ["nature", "lancet", "nejm", "jama", "cell"];
  if (highImpact.some(j => journal.toLowerCase().includes(j))) {
    return "Published in a high-impact journal with rigorous disclosure requirements. Full COI statements available in the published manuscript. No specific funding concerns identified from metadata.";
  }
  return "COI information not available from metadata. Review the full-text publication for funding sources and author disclosures.";
}

// Mock streaming chat
export type ChatRole = "user" | "assistant";
export interface ChatMsg { role: ChatRole; content: string }

const RESEARCH_RESPONSES: string[] = [
  "Based on the available evidence, this is a complex area with several key considerations.\n\nThe literature suggests that the mechanisms involved operate through multiple interconnected pathways[1]. Recent clinical trials have shown promising results, though sample sizes remain limited in many studies[2].\n\nFrom a methodological perspective, the strongest evidence comes from randomized controlled trials and systematic reviews that have evaluated both efficacy and safety profiles[3]. However, long-term outcome data is still emerging.\n\nKey takeaways:\n• The intervention shows a favorable risk-benefit profile in most studied populations\n• Dose-response relationships have been characterized in several trials\n• More large-scale, multi-center RCTs are needed for definitive conclusions\n\nI would recommend examining the full methodology sections of the cited studies for a deeper understanding of the evidence quality.",
  "This is an active area of research with rapidly evolving evidence.\n\nSeveral landmark studies have established the foundational understanding[1][2]. The proposed mechanisms involve modulation of key cellular pathways that regulate stress responses and metabolic homeostasis.\n\nRecent meta-analyses have synthesized data from multiple trials, providing stronger evidence for clinical efficacy[3]. The effect sizes, while moderate, are clinically meaningful and consistent across study populations.\n\nImportant considerations:\n• Individual variability in response is well-documented\n• Potential interactions with existing therapies should be carefully evaluated\n• Biomarker-guided approaches may improve treatment selection\n\nThe current consensus favors a personalized approach based on individual risk profiles and biomarker status.",
];

const LIBRARY_RESPONSES: string[] = [
  "Looking exclusively at the articles in your library, here's what I found:\n\nThe research in [1] provides direct evidence for the mechanism you're asking about. This is supported by complementary findings in [2], which examined the same pathway from a different angle.\n\nNotably, [3] raises some methodological concerns that should be considered when interpreting these results — particularly around sample selection and follow-up duration.\n\nBased solely on your saved literature:\n• The evidence supports the proposed mechanism with moderate confidence\n• Two studies corroborate the primary finding\n• One study offers a cautionary perspective on generalizability\n\nWould you like me to analyze the methodology of any specific article in more detail?",
];

export async function streamMockChat(
  messages: ChatMsg[],
  libraryMode: boolean,
  onDelta: (text: string) => void,
  onDone: () => void
) {
  const pool = libraryMode ? LIBRARY_RESPONSES : RESEARCH_RESPONSES;
  const response = pool[messages.length % pool.length];
  const words = response.split(" ");

  for (let i = 0; i < words.length; i++) {
    await new Promise(r => setTimeout(r, 20 + Math.random() * 30));
    onDelta((i === 0 ? "" : " ") + words[i]);
  }
  onDone();
}

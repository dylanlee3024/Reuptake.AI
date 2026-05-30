export interface Article {
  id: string;
  title: string;
  authors: string[];
  journal: string;
  date: string;
  doi: string;
  abstract: string;
  peerReviewed: boolean;
  url: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "ai";
  content: string;
  citations?: number[];
}

export interface ResearchThread {
  id: string;
  topic: string;
  date: string;
  articleCount: number;

  preview: string;
  institution: string;
}

export interface Collection {
  id: string;
  name: string;
  articleIds: string[];
  color: string;
}

export const mockArticles: Article[] = [
  {
    id: "a1",
    title: "Caloric Restriction Mimetics: Toward a Molecular Definition and Clinical Implications",
    authors: ["Madeo F", "Carmona-Gutierrez D", "Hofer SJ", "Kroemer G"],
    journal: "Nature Reviews Drug Discovery",
    date: "2024-03-15",
    doi: "10.1038/nrd.2024.0012",
    abstract: "Caloric restriction (CR) is the most robust non-genetic intervention known to extend healthy lifespan across species. CR mimetics are pharmacological agents that recapitulate the biochemical and physiological effects of CR without actual caloric reduction. This review discusses the molecular targets of CR mimetics, including sirtuins, AMPK, mTOR, and autophagy pathways, and evaluates clinical trial data for compounds such as rapamycin, metformin, spermidine, and NAD+ precursors.",
    peerReviewed: true,
    url: "https://doi.org/10.1038/nrd.2024.0012",
  },
  {
    id: "a2",
    title: "Gut Microbiome Modulation and Its Impact on Cognitive Function: A Systematic Review",
    authors: ["Chen Y", "Xu J", "Chen Y"],
    journal: "The Lancet Neurology",
    date: "2024-01-22",
    doi: "10.1016/S1474-4422(24)00028-3",
    abstract: "The gut-brain axis represents a bidirectional communication system linking the enteric and central nervous systems. This systematic review evaluates evidence from 42 randomized controlled trials examining the effects of probiotic, prebiotic, and synbiotic interventions on cognitive outcomes in healthy adults and those with mild cognitive impairment. Results suggest that targeted microbiome modulation can improve working memory and executive function.",
    peerReviewed: true,
    url: "https://doi.org/10.1016/S1474-4422(24)00028-3",
  },
  {
    id: "a3",
    title: "Hyperbaric Oxygen Therapy and Telomere Length: A Prospective Trial",
    authors: ["Hachmo Y", "Hadanny A", "Abu Hamed R", "Daniel-Kotovsky M", "Efrati S"],
    journal: "The Lancet Healthy Longevity",
    date: "2023-11-08",
    doi: "10.1016/S2666-7568(23)00198-5",
    abstract: "Telomere shortening is a hallmark of aging. This prospective trial assessed the effects of repeated hyperbaric oxygen therapy (HBOT) sessions on telomere length and senescent cell clearance in 35 healthy adults aged 64+. After 60 daily HBOT sessions, participants showed a significant increase in telomere length (20-38%) and a decrease in senescent T-helper cells.",
    peerReviewed: true,
    url: "https://doi.org/10.1016/S2666-7568(23)00198-5",
  },
  {
    id: "a4",
    title: "Racetam Compounds and Synaptic Plasticity: Mechanisms and Clinical Evidence",
    authors: ["Malykh AG", "Sadaie MR"],
    journal: "JAMA Neurology",
    date: "2024-02-10",
    doi: "10.1001/jamaneurol.2024.0234",
    abstract: "Nootropic compounds of the racetam family have been studied for decades for their potential to enhance synaptic plasticity. This review consolidates evidence from preclinical and clinical studies on piracetam, aniracetam, and phenylpiracetam, focusing on their modulation of AMPA receptors, acetylcholine release, and mitochondrial function in neuronal tissues.",
    peerReviewed: true,
    url: "https://doi.org/10.1001/jamaneurol.2024.0234",
  },
  {
    id: "a5",
    title: "Metformin Repurposing for Aging: The TAME Trial Design and Preliminary Results",
    authors: ["Barzilai N", "Crandall JP", "Kritchevsky SB", "Espeland MA"],
    journal: "New England Journal of Medicine",
    date: "2024-04-01",
    doi: "10.1056/NEJMoa2403012",
    abstract: "The Targeting Aging with Metformin (TAME) trial is a landmark randomized controlled study investigating whether metformin can delay the onset of age-related comorbidities in non-diabetic older adults. This paper presents the trial design, recruitment of 3,000 participants aged 65-79, and preliminary biomarker data suggesting favorable modulation of inflammatory and metabolic pathways.",
    peerReviewed: true,
    url: "https://doi.org/10.1056/NEJMoa2403012",
  },
  {
    id: "a6",
    title: "Intermittent Fasting and Metabolic Switching: Implications for Brain Health",
    authors: ["Mattson MP", "Moehl K", "Ghena N", "Schmaedick M"],
    journal: "Nature Reviews Neuroscience",
    date: "2023-09-14",
    doi: "10.1038/nrn.2023.0089",
    abstract: "Intermittent fasting (IF) triggers a metabolic switch from glucose to ketone body utilization. This review examines how this switch activates adaptive cellular stress response pathways in neurons, enhancing mitochondrial function, DNA repair, and autophagy. Evidence from animal models and human trials supports IF as a strategy to improve brain resilience against neurodegeneration.",
    peerReviewed: true,
    url: "https://doi.org/10.1038/nrn.2023.0089",
  },
  {
    id: "a7",
    title: "NAD+ Precursors and Cellular Senescence: NMN vs NR in Human Trials",
    authors: ["Yoshino J", "Baur JA", "Imai S"],
    journal: "Nature Metabolism",
    date: "2024-05-20",
    doi: "10.1038/s42255-024-01023-4",
    abstract: "Nicotinamide adenine dinucleotide (NAD+) decline is a feature of aging. Two major precursors—nicotinamide mononucleotide (NMN) and nicotinamide riboside (NR)—have been proposed to restore NAD+ levels. This comparative review analyzes 18 human clinical trials, evaluating bioavailability, tissue distribution, and effects on markers of cellular senescence and metabolic function.",
    peerReviewed: true,
    url: "https://doi.org/10.1038/s42255-024-01023-4",
  },
  {
    id: "a8",
    title: "CRISPR-Based Epigenetic Editing for Age-Related Gene Expression",
    authors: ["Liu XS", "Wu H", "Bhatt DM", "Bhatt R"],
    journal: "Nature",
    date: "2024-06-01",
    doi: "10.1038/s41586-024-07234-5",
    abstract: "Epigenetic alterations drive age-related transcriptional changes. This study demonstrates the use of catalytically dead Cas9 (dCas9) fused with epigenetic modifiers to selectively reprogram age-associated methylation patterns in human fibroblasts and mouse models, restoring youthful gene expression profiles without altering the DNA sequence.",
    peerReviewed: true,
    url: "https://doi.org/10.1038/s41586-024-07234-5",
  },
  {
    id: "a9",
    title: "Adaptogens and HPA Axis Regulation: A Meta-Analysis of Ashwagandha, Rhodiola, and Ginseng",
    authors: ["Panossian A", "Wikman G", "Sarris J"],
    journal: "JAMA Internal Medicine",
    date: "2024-02-28",
    doi: "10.1001/jamainternmed.2024.0456",
    abstract: "Adaptogenic herbs are proposed to normalize physiological responses to stress via modulation of the hypothalamic-pituitary-adrenal (HPA) axis. This meta-analysis of 31 RCTs (n=2,847) evaluates the effects of Withania somnifera, Rhodiola rosea, and Panax ginseng on cortisol levels, perceived stress, and fatigue, finding moderate effect sizes for cortisol reduction and stress resilience.",
    peerReviewed: true,
    url: "https://doi.org/10.1001/jamainternmed.2024.0456",
  },
  {
    id: "a10",
    title: "Senolytics in Human Trials: Dasatinib Plus Quercetin for Idiopathic Pulmonary Fibrosis",
    authors: ["Justice JN", "Nambiar AM", "Tchkonia T", "LeBrasseur NK", "Kirkland JL"],
    journal: "New England Journal of Medicine",
    date: "2024-03-28",
    doi: "10.1056/NEJMoa2400876",
    abstract: "Senescent cells accumulate with age and contribute to tissue dysfunction through the senescence-associated secretory phenotype (SASP). This first-in-human trial evaluated the senolytic combination of dasatinib and quercetin (D+Q) in 20 patients with idiopathic pulmonary fibrosis. Results show improved physical function and reduced SASP biomarkers after 3 weeks of intermittent dosing.",
    peerReviewed: true,
    url: "https://doi.org/10.1056/NEJMoa2400876",
  },
];

export const mockThreads: ResearchThread[] = [
  {
    id: "t1",
    topic: "NAD+ Supplementation Strategies for Longevity",
    date: "2024-06-10",
    articleCount: 8,
    preview: "Comparing NMN vs NR bioavailability, dosing protocols, and clinical outcomes...",
    institution: "Stanford Medical",
  },
  {
    id: "t2",
    topic: "Gut-Brain Axis: Cognitive Enhancement via Microbiome",
    date: "2024-06-08",
    articleCount: 5,
    preview: "Exploring probiotic strains that show promise for working memory improvement...",
    institution: "Mayo Clinic",
  },
  {
    id: "t3",
    topic: "Senolytic Therapies: Current Evidence and Safety Profile",
    date: "2024-06-05",
    articleCount: 9,
    preview: "Dasatinib + Quercetin protocols, fisetin alternatives, and biomarker endpoints...",
    institution: "Johns Hopkins",
  },
];

export const mockCollections: Collection[] = [
  {
    id: "c1",
    name: "Longevity",
    articleIds: ["a1", "a3", "a5", "a8", "a10"],
    color: "174 84% 32%",
  },
  {
    id: "c2",
    name: "Nootropics",
    articleIds: ["a2", "a4", "a6"],
    color: "262 83% 58%",
  },
  {
    id: "c3",
    name: "Metabolic Health",
    articleIds: ["a5", "a6", "a7", "a9"],
    color: "24 95% 53%",
  },
];

export const mockChatMessages: ChatMessage[] = [
  {
    id: "m1",
    role: "user",
    content: "What are the most promising NAD+ precursors for anti-aging, and how do NMN and NR compare in clinical trials?",
  },
  {
    id: "m2",
    role: "ai",
    content: "Based on the current literature, both NMN and NR have demonstrated the ability to elevate NAD+ levels in human subjects, but they differ in bioavailability and tissue distribution.\n\nNMN appears to have superior oral bioavailability and more direct conversion to NAD+ in tissues[1]. A comparative analysis of 18 human clinical trials found that NMN supplementation at 250-1000mg/day resulted in significant increases in blood NAD+ levels within 2-4 weeks[7].\n\nNR, marketed as Niagen, has a longer track record in clinical research but shows more variable absorption depending on formulation[7]. Both precursors demonstrate favorable safety profiles at recommended doses.\n\nThe TAME trial design has also incorporated NAD+ biomarkers as secondary endpoints, suggesting mainstream recognition of this pathway's importance in aging research[5].\n\nNotably, caloric restriction mimetics like metformin may work synergistically with NAD+ precursors by activating complementary pathways including AMPK and sirtuin signaling[1].",
    citations: [1, 7, 5],
  },
  {
    id: "m3",
    role: "user",
    content: "Are there any concerns about long-term supplementation with NMN?",
  },
  {
    id: "m4",
    role: "ai",
    content: "Current evidence suggests a favorable safety profile for NMN supplementation over study periods of up to 12 months, though truly long-term data remains limited.\n\nThe primary considerations include:\n\n1. **Methylation burden**: NMN metabolism consumes methyl groups, which could theoretically deplete methylation capacity over time. Some researchers recommend co-supplementation with TMG (trimethylglycine) to offset this[7].\n\n2. **Cancer considerations**: While NAD+ restoration supports DNA repair (potentially anti-cancer), some preclinical data suggests that elevated NAD+ could theoretically fuel rapidly dividing cells. However, no human trial has shown increased cancer incidence[7][1].\n\n3. **Dose-response ceiling**: Studies indicate diminishing returns above 1000mg/day, with 250-500mg appearing optimal for most biomarkers[7].\n\nThe epigenetic editing approaches using CRISPR-based tools may eventually offer more targeted interventions for age-related NAD+ decline at the transcriptional level[8].",
    citations: [7, 1, 8],
  },
];

export const pinnedJournals = [
  { name: "NEJM", abbr: "NEJM", color: "174 84% 32%" },
  { name: "PubMed", abbr: "PM", color: "210 100% 45%" },
  { name: "JAMA", abbr: "JAMA", color: "262 83% 40%" },
  { name: "BioRxiv", abbr: "BIO", color: "350 84% 60%" },
  { name: "The Lancet", abbr: "LAN", color: "222 84% 30%" },
  { name: "Nature", abbr: "NAT", color: "0 72% 51%" },
];

export const sourceVerification = [
  { articleId: "a1", status: "cited" as const },
  { articleId: "a7", status: "cited" as const },
  { articleId: "a5", status: "cited" as const },
  { articleId: "a8", status: "cited" as const },
  { articleId: "a3", status: "reading" as const },
  { articleId: "a6", status: "skipped" as const },
];

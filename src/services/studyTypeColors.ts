import type { StudyType } from "./mockAiService";

export const STUDY_TYPE_COLORS: Record<StudyType, { bg: string; text: string }> = {
  "RCT": { bg: "bg-blue-100 dark:bg-blue-900", text: "text-blue-800 dark:text-blue-200" },
  "Meta-Analysis": { bg: "bg-violet-100 dark:bg-violet-900", text: "text-violet-800 dark:text-violet-200" },
  "Systematic Review": { bg: "bg-indigo-100 dark:bg-indigo-900", text: "text-indigo-800 dark:text-indigo-200" },
  "Cohort Study": { bg: "bg-cyan-100 dark:bg-cyan-900", text: "text-cyan-800 dark:text-cyan-200" },
  "Case Report": { bg: "bg-amber-100 dark:bg-amber-900", text: "text-amber-800 dark:text-amber-200" },
  "Animal Study": { bg: "bg-orange-100 dark:bg-orange-900", text: "text-orange-800 dark:text-orange-200" },
  "In Vitro": { bg: "bg-rose-100 dark:bg-rose-900", text: "text-rose-800 dark:text-rose-200" },
  "Review": { bg: "bg-emerald-100 dark:bg-emerald-900", text: "text-emerald-800 dark:text-emerald-200" },
  "Clinical Trial": { bg: "bg-purple-100 dark:bg-purple-900", text: "text-purple-800 dark:text-purple-200" },
  "Prospective Trial": { bg: "bg-teal-100 dark:bg-teal-900", text: "text-teal-800 dark:text-teal-200" },
};

export const STUDY_TYPE_SHORT: Record<StudyType, string> = {
  "RCT": "RCT",
  "Meta-Analysis": "Meta",
  "Systematic Review": "Syst. Rev.",
  "Cohort Study": "Cohort",
  "Case Report": "Case",
  "Animal Study": "Animal",
  "In Vitro": "In Vitro",
  "Review": "Review",
  "Clinical Trial": "Trial",
  "Prospective Trial": "Prosp.",
};

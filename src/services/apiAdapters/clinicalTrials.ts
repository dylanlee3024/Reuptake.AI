import type { UnifiedArticle, SearchOptions, ApiAdapter } from "../types";

const BASE = "https://clinicaltrials.gov/api/v2/studies";

async function search(query: string, options?: SearchOptions): Promise<UnifiedArticle[]> {
  const max = options?.maxResults ?? 20;
  const url = `${BASE}?query.term=${encodeURIComponent(query)}&pageSize=${max}&format=json`;
  const res = await fetch(url);
  const data = await res.json();
  const studies = data.studies ?? [];

  return studies.map((s: any) => {
    const proto = s.protocolSection ?? {};
    const id = proto.identificationModule?.nctId ?? "";
    const title = proto.identificationModule?.officialTitle ?? proto.identificationModule?.briefTitle ?? "";
    const status = proto.statusModule?.overallStatus ?? "";
    const phase = (proto.designModule?.phases ?? []).join(", ");
    const startDate = proto.statusModule?.startDateStruct?.date ?? "";
    const abstract = proto.descriptionModule?.briefSummary ?? "";

    const contacts = proto.contactsLocationsModule?.overallOfficials ?? [];
    const authors = contacts.map((c: any) => c.name ?? "").filter(Boolean);

    return {
      id: `ct-${id}`,
      title,
      authors: authors.length ? authors : ["ClinicalTrials.gov"],
      journal: "ClinicalTrials.gov",
      date: startDate,
      doi: "",
      abstract,
      peerReviewed: false,
      url: `https://clinicaltrials.gov/study/${id}`,
      source: "clinicaltrials" as const,
      sourceId: id,
      isPreprint: false,
      isClinicalTrial: true,
      trialPhase: phase || undefined,
      trialStatus: status || undefined,
      publicationDate: startDate,
    };
  });
}

export const clinicalTrialsAdapter: ApiAdapter = { search, sourceName: "clinicaltrials", label: "ClinicalTrials.gov" };

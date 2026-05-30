import { useState, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Upload,
  Search,
  Loader2,
  Plus,
  CheckCircle2,
  XCircle,
  Filter,
  ChevronDown,
  Unlock,
  FlaskConical,
  AlertTriangle,
  Quote,
} from "lucide-react";
import { AreaChart, Area, ResponsiveContainer, XAxis, Tooltip } from "recharts";
import { useCollections } from "@/stores/collectionsStore";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { orchestrateSearch, getAdapterLabels } from "@/services/searchOrchestrator";
import { ArticleDetailModal } from "@/components/ArticleDetailModal";
import { detectStudyType } from "@/services/mockAiService";
import { STUDY_TYPE_COLORS, STUDY_TYPE_SHORT } from "@/services/studyTypeColors";
import type { UnifiedArticle, SourceName, SourceResult } from "@/services/types";

const SOURCE_LABELS = getAdapterLabels();

const SOURCE_COLORS: Record<SourceName, string> = {
  pubmed: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  europepmc: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  plos: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  medrxiv: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  arxiv: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  clinicaltrials: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  crossref: "bg-slate-100 text-slate-800 dark:bg-slate-900 dark:text-slate-200",
  openalex: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200",
  unpaywall: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  core: "bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200",
  sciencedirect: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  semanticscholar: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  biorxiv: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  custom: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200",
};

interface AddSourceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collectionId?: string;
  onAdd?: (article: UnifiedArticle) => void;
}

interface Filters {
  peerReviewedOnly: boolean;
  clinicalTrialsOnly: boolean;
  preprintsOnly: boolean;
  fullTextOnly: boolean;
  sortBy: string;
  selectedSources: string[];
}

export function AddSourceDialog({ open, onOpenChange, collectionId, onAdd }: AddSourceDialogProps) {
  const { user } = useAuth();
  const { addArticleToCollection, collections } = useCollections();
  const [activeTab, setActiveTab] = useState("search");
  const [selectedCollectionId, setSelectedCollectionId] = useState(collectionId || "");

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<UnifiedArticle[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());
  const [sourceStatuses, setSourceStatuses] = useState<Record<string, SourceResult>>({});
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState<Filters>({
    peerReviewedOnly: false,
    clinicalTrialsOnly: false,
    preprintsOnly: false,
    fullTextOnly: false,
    sortBy: "relevance",
    selectedSources: [],
  });
  const [selectedArticle, setSelectedArticle] = useState<UnifiedArticle | null>(null);

  // Link / File / Manual state
  const [url, setUrl] = useState("");
  const [linkTitle, setLinkTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [manualTitle, setManualTitle] = useState("");
  const [manualContent, setManualContent] = useState("");

  // Timeline data
  const timelineData = useMemo(() => {
    if (searchResults.length === 0) return [];
    const counts: Record<number, number> = {};
    searchResults.forEach((a) => {
      const year = parseInt((a.publicationDate || a.date || "").substring(0, 4));
      if (year && year > 1900) counts[year] = (counts[year] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([year, count]) => ({ year: parseInt(year), count }))
      .sort((a, b) => a.year - b.year);
  }, [searchResults]);

  // Filtered results
  const filteredResults = useMemo(() => {
    let results = [...searchResults];

    if (filters.peerReviewedOnly) results = results.filter((a) => a.peerReviewed);
    if (filters.clinicalTrialsOnly) results = results.filter((a) => a.isClinicalTrial);
    if (filters.preprintsOnly) results = results.filter((a) => a.isPreprint);
    if (filters.fullTextOnly) results = results.filter((a) => a.openAccessUrl);
    if (filters.selectedSources.length > 0) {
      results = results.filter((a) => filters.selectedSources.includes(a.source));
    }

    if (filters.sortBy === "date") {
      results.sort((a, b) => (b.publicationDate ?? "").localeCompare(a.publicationDate ?? ""));
    } else if (filters.sortBy === "citations") {
      results.sort((a, b) => (b.citationCount ?? 0) - (a.citationCount ?? 0));
    }

    return results;
  }, [searchResults, filters]);

  const setFilter = <K extends keyof Filters>(key: K, value: Filters[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleDatabaseSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    setSearchResults([]);
    setSourceStatuses({});
    try {
      const results = await orchestrateSearch(
        searchQuery.trim(),
        (source: SourceName, status: SourceResult) => {
          setSourceStatuses((prev) => ({ ...prev, [source]: status }));
        },
        { maxResults: 20 }
      );
      setSearchResults(results);
    } catch (err) {
      console.error("Search failed:", err);
      toast.error("Search failed. Please try again.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddArticle = (article: UnifiedArticle) => {
    if (onAdd) {
      onAdd(article);
      setAddedIds((prev) => new Set(prev).add(article.id));
      toast.success("Source added to chat context");
      return;
    }

    const targetId = collectionId || selectedCollectionId;
    if (!targetId) {
      toast.error("Please select a collection");
      return;
    }

    if (user?.id) {
      addArticleToCollection(user.id, targetId, article);
      setAddedIds((prev) => new Set(prev).add(article.id));
      toast.success("Article added to collection");
    } else {
      toast.error("You must be logged in to add sources");
    }
  };

  const handleAdd = (article: UnifiedArticle) => {
    if (onAdd) {
      onAdd(article);
      toast.success("Source added to chat context");
      onOpenChange(false);
      resetForms();
      return;
    }

    const targetId = collectionId || selectedCollectionId;
    if (!targetId) {
      toast.error("Please select a collection");
      return;
    }

    if (user?.id) {
      addArticleToCollection(user.id, targetId, article);
      toast.success("Source added to collection");
    } else {
      toast.error("You must be logged in to add sources");
    }
    onOpenChange(false);
    resetForms();
  };

  const handleAddLink = () => {
    if (!url) return;
    handleAdd({
      id: `custom-link-${Date.now()}`, title: linkTitle || url, authors: ["External Source"],
      journal: "Web Link", date: new Date().toISOString().split("T")[0], doi: "",
      abstract: `External link: ${url}`, peerReviewed: false, url, source: "custom",
      sourceId: url, isPreprint: false, isClinicalTrial: false,
      publicationDate: new Date().toISOString().split("T")[0],
    });
  };

  const handleAddFile = () => {
    if (!file) return;
    handleAdd({
      id: `custom-file-${Date.now()}`, title: file.name, authors: ["Uploaded File"],
      journal: "Local File", date: new Date().toISOString().split("T")[0], doi: "",
      abstract: `File uploaded: ${file.name} (${(file.size / 1024).toFixed(1)} KB). Content not indexed.`,
      peerReviewed: false, url: "", source: "custom", sourceId: file.name,
      isPreprint: false, isClinicalTrial: false,
      publicationDate: new Date().toISOString().split("T")[0],
    });
  };

  const handleAddManual = () => {
    if (!manualTitle || !manualContent) return;
    handleAdd({
      id: `custom-manual-${Date.now()}`, title: manualTitle, authors: ["Manual Entry"],
      journal: "User Note", date: new Date().toISOString().split("T")[0], doi: "",
      abstract: manualContent, peerReviewed: false, url: "", source: "custom",
      sourceId: "manual", isPreprint: false, isClinicalTrial: false,
      publicationDate: new Date().toISOString().split("T")[0],
    });
  };

  const resetForms = () => {
    setUrl(""); setLinkTitle(""); setFile(null); setManualTitle(""); setManualContent("");
    setSearchQuery(""); setSearchResults([]); setAddedIds(new Set()); setSourceStatuses({});
    setFilters({ peerReviewedOnly: false, clinicalTrialsOnly: false, preprintsOnly: false, fullTextOnly: false, sortBy: "relevance", selectedSources: [] });
  };

  const activeSourceCount = Object.values(sourceStatuses).filter(
    (s) => s.status === "loading" || s.status === "success"
  ).length;

  const hasSearched = searchResults.length > 0 || Object.keys(sourceStatuses).length > 0;

  return (
    <>
      <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) resetForms(); }}>
        <DialogContent className="sm:max-w-[900px] max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{onAdd ? "Add Source to Chat" : "Add Source to Library"}</DialogTitle>
          </DialogHeader>

          {!collectionId && !onAdd && (
            <div className="mb-2">
              <Label className="mb-1.5 block text-xs">Target Collection</Label>
              <select
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={selectedCollectionId}
                onChange={(e) => setSelectedCollectionId(e.target.value)}
              >
                <option value="" disabled>Select a collection...</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full flex-1 min-h-0 flex flex-col">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="search">Search</TabsTrigger>
              <TabsTrigger value="link">Link</TabsTrigger>
              <TabsTrigger value="file">PDF / File</TabsTrigger>
              <TabsTrigger value="manual">Manual</TabsTrigger>
            </TabsList>

            <TabsContent value="search" className="flex-1 min-h-0 flex flex-col space-y-2 py-3">
              {/* Search Input */}
              <form onSubmit={(e) => { e.preventDefault(); handleDatabaseSearch(); }} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search across 10+ medical databases…"
                    className="pl-9"
                  />
                </div>
                <Button type="submit" size="sm" disabled={isSearching || !searchQuery.trim()}>
                  {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search"}
                </Button>
              </form>

              {/* Source Status Bar */}
              {hasSearched && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] text-muted-foreground mr-1">Sources:</span>
                  {Object.entries(sourceStatuses).map(([key, s]) => {
                    if (s.status === "idle") return null;
                    const isSelected = filters.selectedSources.includes(key);
                    return (
                      <div
                        key={key}
                        onClick={() => {
                          const newSources = isSelected
                            ? filters.selectedSources.filter((src) => src !== key)
                            : [...filters.selectedSources, key];
                          setFilter("selectedSources", newSources);
                        }}
                        className={`flex items-center gap-1 text-[10px] px-2 py-1 rounded-md cursor-pointer transition-colors border ${
                          isSelected
                            ? "bg-primary/10 border-primary text-primary"
                            : "bg-muted hover:bg-muted/80 border-transparent text-muted-foreground"
                        }`}
                      >
                        {s.status === "loading" && <Loader2 className="h-2.5 w-2.5 animate-spin" />}
                        {s.status === "success" && <CheckCircle2 className={`h-2.5 w-2.5 ${isSelected ? "text-primary" : "text-emerald-500"}`} />}
                        {s.status === "error" && <XCircle className="h-2.5 w-2.5 text-destructive" />}
                        <span className={isSelected ? "font-medium" : ""}>
                          {SOURCE_LABELS[key as SourceName]}
                          {s.status === "success" && s.count > 0 && ` (${s.count})`}
                        </span>
                      </div>
                    );
                  })}
                  {filters.selectedSources.length > 0 && (
                    <Button variant="ghost" size="sm" onClick={() => setFilter("selectedSources", [])} className="h-6 text-[10px] px-2 text-muted-foreground hover:text-foreground">
                      Clear
                    </Button>
                  )}
                </div>
              )}

              {/* Filter Toggle & Count */}
              <div className="flex items-center gap-2">
                <Collapsible open={filtersOpen} onOpenChange={setFiltersOpen}>
                  <CollapsibleTrigger asChild>
                    <Button variant="outline" size="sm" className="text-xs gap-1">
                      <Filter className="h-3 w-3" />
                      Filters
                      <ChevronDown className={`h-3 w-3 transition-transform ${filtersOpen ? "rotate-180" : ""}`} />
                    </Button>
                  </CollapsibleTrigger>
                </Collapsible>
                <Badge variant="secondary" className="text-xs">
                  {filteredResults.length} results
                </Badge>
                {hasSearched && activeSourceCount > 0 && (
                  <span className="text-[10px] text-muted-foreground">
                    from {activeSourceCount} sources
                  </span>
                )}
              </div>

              {/* Filter Panel */}
              <Collapsible open={filtersOpen} onOpenChange={setFiltersOpen}>
                <CollapsibleContent>
                  <div className="space-y-3 pt-1 pb-1">
                    <div className="grid grid-cols-2 gap-2">
                      <label className="flex items-center gap-2 text-xs">
                        <Checkbox checked={filters.peerReviewedOnly} onCheckedChange={(v) => setFilter("peerReviewedOnly", !!v)} />
                        Peer-Reviewed Only
                      </label>
                      <label className="flex items-center gap-2 text-xs">
                        <Checkbox checked={filters.clinicalTrialsOnly} onCheckedChange={(v) => setFilter("clinicalTrialsOnly", !!v)} />
                        Clinical Trials
                      </label>
                      <label className="flex items-center gap-2 text-xs">
                        <Checkbox checked={filters.preprintsOnly} onCheckedChange={(v) => setFilter("preprintsOnly", !!v)} />
                        Preprints
                      </label>
                      <label className="flex items-center gap-2 text-xs">
                        <Checkbox checked={filters.fullTextOnly} onCheckedChange={(v) => setFilter("fullTextOnly", !!v)} />
                        Full-Text Available
                      </label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Label className="text-xs shrink-0">Sort by</Label>
                      <Select value={filters.sortBy} onValueChange={(v) => setFilter("sortBy", v)}>
                        <SelectTrigger className="h-7 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="relevance">Relevance</SelectItem>
                          <SelectItem value="date">Date (Newest)</SelectItem>
                          <SelectItem value="citations">Citation Count</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>

              {/* Publication Timeline */}
              {timelineData.length > 1 && (
                <div className="px-1">
                  <p className="text-[10px] text-muted-foreground mb-1">Publication Timeline</p>
                  <ResponsiveContainer width="100%" height={48}>
                    <AreaChart data={timelineData}>
                      <defs>
                        <linearGradient id="addSourceTimelineGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="year" tick={{ fontSize: 9 }} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} formatter={(v: number) => [`${v} papers`, "Count"]} />
                      <Area type="monotone" dataKey="count" stroke="hsl(var(--primary))" fill="url(#addSourceTimelineGrad)" strokeWidth={1.5} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Results */}
              <div className="flex-1 min-h-0 overflow-auto space-y-2">
                {isSearching && filteredResults.length === 0 && (
                  <div className="flex items-center justify-center py-8 text-muted-foreground text-sm">
                    <Loader2 className="h-5 w-5 animate-spin mr-2" />
                    Searching databases…
                  </div>
                )}
                {!isSearching && filteredResults.length === 0 && searchQuery && hasSearched && (
                  <p className="text-xs text-muted-foreground text-center py-8">No results found. Try a different query.</p>
                )}
                {!isSearching && filteredResults.length === 0 && !hasSearched && (
                  <p className="text-xs text-muted-foreground text-center py-8">Search for articles to add to your collection.</p>
                )}

                {filteredResults.map((article) => {
                  const alreadyAdded = addedIds.has(article.id);
                  const st = detectStudyType(article.title, article.abstract);
                  const stColor = STUDY_TYPE_COLORS[st];

                  return (
                    <Card key={article.id} className="hover:border-primary/40 hover:shadow-md transition-all group">
                      <CardContent className="p-3">
                        <div className="flex items-start gap-3">
                          <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setSelectedArticle(article)}>
                            <h4 className="text-xs font-semibold leading-snug mb-1 group-hover:text-primary transition-colors line-clamp-2">
                              {article.title}
                            </h4>
                            <p className="text-[10px] text-muted-foreground mb-1.5">
                              {article.authors.slice(0, 3).join(", ")}
                              {article.authors.length > 3 && " et al."}
                            </p>
                            <div className="flex items-center flex-wrap gap-1.5">
                              {/* Study type badge */}
                              <Badge className={`${stColor} border-0 text-[10px] px-1.5 py-0`}>
                                {STUDY_TYPE_SHORT[st]}
                              </Badge>
                              {/* Source badge */}
                              <span className={`text-[10px] px-1.5 py-0 rounded-full font-medium ${SOURCE_COLORS[article.source]}`}>
                                {SOURCE_LABELS[article.source]}
                              </span>
                              <span className="text-[10px] font-medium">{article.journal}</span>
                              <span className="text-[10px] text-muted-foreground">· {article.date}</span>
                              {article.peerReviewed && !article.isPreprint && (
                                <Badge className="bg-primary/10 text-primary border-0 text-[10px] px-1.5 py-0">
                                  Peer-Reviewed
                                </Badge>
                              )}
                              {article.isPreprint && (
                                <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 border-0 text-[10px] px-1.5 py-0 gap-0.5">
                                  <AlertTriangle className="h-2.5 w-2.5" />
                                  Preprint
                                </Badge>
                              )}
                              {article.isClinicalTrial && (
                                <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200 border-0 text-[10px] px-1.5 py-0 gap-0.5">
                                  <FlaskConical className="h-2.5 w-2.5" />
                                  {article.trialPhase || "Trial"}
                                  {article.trialStatus && ` · ${article.trialStatus}`}
                                </Badge>
                              )}
                              {article.openAccessUrl && (
                                <span title="Open Access available"><Unlock className="h-3 w-3 text-emerald-600" /></span>
                              )}
                              {article.citationCount != null && article.citationCount > 0 && (
                                <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                                  <Quote className="h-2.5 w-2.5" />
                                  {article.citationCount}
                                </span>
                              )}
                            </div>
                          </div>
                          <Button
                            variant={alreadyAdded ? "ghost" : "outline"}
                            size="sm"
                            className="h-7 shrink-0 gap-1"
                            disabled={alreadyAdded}
                            onClick={() => handleAddArticle(article)}
                          >
                            {alreadyAdded ? (
                              <><CheckCircle2 className="h-3 w-3 text-emerald-500" /> Added</>
                            ) : (
                              <><Plus className="h-3 w-3" /> Add</>
                            )}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </TabsContent>

            <TabsContent value="link" className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="url">URL</Label>
                <Input id="url" placeholder="https://example.com/article" value={url} onChange={(e) => setUrl(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="linkTitle">Title (Optional)</Label>
                <Input id="linkTitle" placeholder="Article Title" value={linkTitle} onChange={(e) => setLinkTitle(e.target.value)} />
              </div>
              <DialogFooter>
                <Button onClick={handleAddLink} disabled={!url}>Add Link</Button>
              </DialogFooter>
            </TabsContent>

            <TabsContent value="file" className="space-y-4 py-4">
              <div className="flex flex-col items-center justify-center border-2 border-dashed rounded-lg p-8 cursor-pointer hover:bg-accent/50 transition-colors relative">
                <Input type="file" className="absolute inset-0 opacity-0 cursor-pointer" onChange={(e) => setFile(e.target.files?.[0] || null)} accept=".pdf,.txt,.doc,.docx" />
                <Upload className="h-8 w-8 text-muted-foreground mb-2" />
                <p className="text-sm font-medium">{file ? file.name : "Click to upload or drag and drop"}</p>
                <p className="text-xs text-muted-foreground mt-1">{file ? `${(file.size / 1024).toFixed(1)} KB` : "PDF, TXT, DOC up to 10MB"}</p>
              </div>
              <DialogFooter>
                <Button onClick={handleAddFile} disabled={!file}>Add File</Button>
              </DialogFooter>
            </TabsContent>

            <TabsContent value="manual" className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="manualTitle">Title</Label>
                <Input id="manualTitle" placeholder="Note Title" value={manualTitle} onChange={(e) => setManualTitle(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="manualContent">Content</Label>
                <Textarea id="manualContent" placeholder="Paste abstract or notes here..." rows={5} value={manualContent} onChange={(e) => setManualContent(e.target.value)} />
              </div>
              <DialogFooter>
                <Button onClick={handleAddManual} disabled={!manualTitle || !manualContent}>Add Note</Button>
              </DialogFooter>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      <ArticleDetailModal article={selectedArticle} onClose={() => setSelectedArticle(null)} />
    </>
  );
}

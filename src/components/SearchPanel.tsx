import { useState, useCallback, useEffect } from "react";
import { type UnifiedArticle } from "@/services/types";
import { useSearchStore } from "@/stores/searchStore";
import { useCollections } from "@/stores/collectionsStore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  Search,
  ExternalLink,
  BookmarkPlus,
  GripVertical,
  Filter,
  ChevronDown,
  Loader2,
  CheckCircle2,
  XCircle,
  Unlock,
  FlaskConical,
  AlertTriangle,
  Quote,
  Layers,
} from "lucide-react";
import { ArticleDetailModal } from "@/components/ArticleDetailModal";
import { AreaChart, Area, ResponsiveContainer, XAxis, Tooltip } from "recharts";
import { getAdapterLabels } from "@/services/searchOrchestrator";
import type { SourceName } from "@/services/types";
import { mockArticles } from "@/data/mockData";
import { RelatedWorksSuggestions } from "@/components/RelatedWorksSuggestions";
import { detectStudyType } from "@/services/mockAiService";
import { STUDY_TYPE_COLORS, STUDY_TYPE_SHORT } from "@/services/studyTypeColors";
import { useDraggable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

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

interface DraggableProps {
  article: UnifiedArticle;
  selectedIds: string[];
  children: React.ReactNode;
}

function DraggableArticle({ article, selectedIds, children }: DraggableProps) {
  const isSelected = selectedIds.includes(article.id);
  const dragIds = isSelected ? selectedIds : [article.id];

  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: article.id,
    data: {
      articleIds: dragIds,
    }
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 50 : 1,
  } : undefined;

  return (
    <div ref={setNodeRef} style={style} {...attributes} className="relative group/drag">
      <div {...listeners} className="absolute left-2 top-11 p-1 cursor-grab active:cursor-grabbing opacity-0 group-hover/drag:opacity-100 transition-opacity z-10">
        <GripVertical className="h-4 w-4 text-muted-foreground" />
      </div>
      {isDragging && dragIds.length > 1 && (
        <Badge className="absolute -top-2 -right-2 z-[60] shadow-lg animate-in zoom-in-50">
          Dragging {dragIds.length} items
        </Badge>
      )}
      {children}
    </div>
  );
}

interface Props {
  onDragStart?: (article: UnifiedArticle) => void;
}

export function SearchPanel({ onDragStart }: Props) {
  const [inputValue, setInputValue] = useState("");
  const [selectedArticle, setSelectedArticle] = useState<UnifiedArticle | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [lastSelectedId, setLastSelectedId] = useState<string | null>(null);

  const { collections, addArticleToCollection, relatedWorksContext, setRelatedWorksContext, triggerRelatedWorks } = useCollections();

  const {
    search,
    filteredResults,
    sourceStatuses,
    filters,
    setFilter,
    isSearching,
    timelineData,
    hasSearched,
    topicTerms
  } = useSearchStore();

  const handleSearch = useCallback(() => {
    if (inputValue.trim()) {
      search(inputValue.trim());
      setSelectedIds([]);
    }
  }, [inputValue, search]);

  const displayArticles: UnifiedArticle[] = hasSearched ? filteredResults : [];

  const activeSourceCount = Object.values(sourceStatuses).filter(
    (s) => s.status === "loading" || s.status === "success"
  ).length;

  const handleToggleSelect = (id: string, shiftKey: boolean) => {
    if (shiftKey && lastSelectedId) {
      const lastIndex = displayArticles.findIndex(a => a.id === lastSelectedId);
      const currentIndex = displayArticles.findIndex(a => a.id === id);
      const start = Math.min(lastIndex, currentIndex);
      const end = Math.max(lastIndex, currentIndex);
      const rangeIds = displayArticles.slice(start, end + 1).map(a => a.id);

      setSelectedIds(prev => Array.from(new Set([...prev, ...rangeIds])));
    } else {
      setSelectedIds(prev =>
        prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
      );
      setLastSelectedId(id);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Search Input */}
      <div className="p-4 border-b space-y-3">
        {/* Search is driven by AI-generated keywords from the chat panel */}
        {!hasSearched && (
          <p className="text-xs text-muted-foreground italic">
            Use the chat panel to generate research keywords and discover articles automatically.
          </p>
        )}

        {/* Multi-select actions toolbar */}
        {selectedIds.length > 0 && (
          <div className="flex items-center justify-between bg-primary/5 border border-primary/20 rounded-lg px-3 py-2 animate-in slide-in-from-top-2">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="bg-primary/10 border-primary/30">
                {selectedIds.length} selected
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedIds([])}
                className="h-7 text-xs"
              >
                Clear
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground hidden sm:inline">Drag to library folder</span>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="sm" className="h-7 gap-1">
                    <BookmarkPlus className="h-3 w-3" />
                    Add to Folder
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {collections.map(c => (
                    <DropdownMenuItem
                      key={c.id}
                      onClick={() => {
                        const articles = displayArticles.filter(a => selectedIds.includes(a.id));
                        articles.forEach(a => addArticleToCollection("local-user", c.id, a));
                        toast.success(`Added ${articles.length} articles to ${c.name}`);
                        setSelectedIds([]);
                      }}
                    >
                      {c.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        )}

        {/* Source Status Bar & Filters */}
        {hasSearched && (
          <div className="space-y-3">
            {/* Topic Terms as individual badges */}
            {topicTerms.length > 0 && (
              <div className="px-1">
                <p className="text-[10px] text-muted-foreground uppercase font-semibold mb-1.5">Research Angles</p>
                <div className="flex flex-wrap gap-1.5">
                  {topicTerms.map((term, idx) => (
                    <Badge
                      key={idx}
                      variant="secondary"
                      className="text-[10px] font-medium px-2 py-0.5 bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 transition-colors"
                    >
                      {term}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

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
                    className={`flex items-center gap-1 text-[10px] px-2 py-1 rounded-md cursor-pointer transition-colors border ${isSelected
                      ? "bg-primary/10 border-primary text-primary"
                      : "bg-muted hover:bg-muted/80 border-transparent text-muted-foreground"
                      }`}
                    title={`${s.status === 'success' ? 'Click to filter' : s.error || 'Loading...'}`}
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
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setFilter("selectedSources", [])}
                  className="h-6 text-[10px] px-2 text-muted-foreground hover:text-foreground"
                >
                  Clear
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Result Count */}
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-xs">
            {displayArticles.length} results
          </Badge>
          {hasSearched && activeSourceCount > 0 && (
            <span className="text-[10px] text-muted-foreground">
              from {activeSourceCount} sources
            </span>
          )}
        </div>
      </div>

      {/* Timeline removed per user request */}

      {/* Results List */}
      <div className="flex-1 overflow-auto p-4 space-y-3">
        {/* Related Works Suggestions */}
        {relatedWorksContext && (
          <RelatedWorksSuggestions
            articleTitle={relatedWorksContext.title}
            articleDoi={relatedWorksContext.doi}
            collectionId={relatedWorksContext.collectionId}
            onDismiss={() => setRelatedWorksContext(null)}
          />
        )}
        {isSearching && displayArticles.length === 0 && (
          <div className="flex items-center justify-center py-12 text-muted-foreground text-sm">
            <Loader2 className="h-5 w-5 animate-spin mr-2" />
            Searching databases…
          </div>
        )}
        {!isSearching && !hasSearched && (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <Search className="h-10 w-10 mb-3 opacity-40" />
            <p className="text-sm font-medium">No articles yet</p>
            <p className="text-xs mt-1">Ask a question in the chat panel to discover related articles.</p>
          </div>
        )}
        {displayArticles.map((article) => {
          const isSelected = selectedIds.includes(article.id);
          return (
            <DraggableArticle
              key={article.id}
              article={article}
              selectedIds={selectedIds}
            >
              <Card
                className={cn(
                  "cursor-pointer hover:border-primary/40 hover:shadow-md transition-all group",
                  isSelected ? "border-primary ring-1 ring-primary/20 bg-primary/5" : ""
                )}
                onClick={(e) => {
                  if (e.defaultPrevented) return;
                  handleToggleSelect(article.id, e.shiftKey);
                }}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-2">
                    <div className="w-4 mt-1 shrink-0" /> {/* Spacer for grip icon placeholder */}
                    <div className="flex-1 min-w-0" onClick={(e) => {
                      e.stopPropagation();
                      setSelectedArticle(article);
                    }}>
                      <h3 className="text-sm font-semibold leading-snug mb-1 group-hover:text-primary transition-colors">
                        {article.title}
                      </h3>
                      <p className="text-xs text-muted-foreground mb-2">
                        {article.authors.slice(0, 3).join(", ")}
                        {article.authors.length > 3 && " et al."}
                      </p>
                      <div className="flex items-center flex-wrap gap-1.5">
                        {/* Study type badge */}
                        {(() => {
                          const st = detectStudyType(article.title, article.abstract);
                          const stColor = STUDY_TYPE_COLORS[st];
                          return (
                            <Badge className={`${stColor} border-0 text-[10px] px-1.5 py-0`}>
                              {STUDY_TYPE_SHORT[st]}
                            </Badge>
                          );
                        })()}
                        {/* Source badge */}
                        {hasSearched && (
                          <span
                            className={`text-[10px] px-1.5 py-0 rounded-full font-medium ${SOURCE_COLORS[article.source]}`}
                          >
                            {SOURCE_LABELS[article.source]}
                          </span>
                        )}
                        <span className="text-xs font-medium">{article.journal}</span>
                        <span className="text-xs text-muted-foreground">·</span>
                        <span className="text-xs text-muted-foreground">{article.date}</span>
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
                    <div className="flex items-center gap-1 shrink-0">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => e.stopPropagation()}>
                            <BookmarkPlus className="h-3.5 w-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-popover">
                          {collections.map((c) => (
                            <DropdownMenuItem
                              key={c.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                addArticleToCollection("local-user", c.id, article);
                                triggerRelatedWorks(article.title, article.doi, c.id);
                              }}
                            >
                              {c.name}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={(e) => {
                          e.stopPropagation();
                          window.open(article.openAccessUrl || article.url, "_blank");
                        }}
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </DraggableArticle>
          );
        })}
      </div>
      <ArticleDetailModal
        article={selectedArticle}
        onClose={() => setSelectedArticle(null)}
      />
    </div>
  );
}

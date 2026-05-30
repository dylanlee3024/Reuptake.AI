import { useState, useEffect } from "react";
import { fetchRelatedWorks } from "@/services/semanticScholar";
import type { UnifiedArticle } from "@/services/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Plus, ExternalLink, Loader2, X } from "lucide-react";
import { useCollections } from "@/stores/collectionsStore";
import { toast } from "@/hooks/use-toast";

interface Props {
  articleTitle: string;
  articleDoi?: string;
  collectionId: string;
  onDismiss: () => void;
}

export function RelatedWorksSuggestions({ articleTitle, articleDoi, collectionId, onDismiss }: Props) {
  const [related, setRelated] = useState<UnifiedArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const { addArticleToCollection, collections } = useCollections();

  const collectionName = collections.find((c) => c.id === collectionId)?.name ?? "collection";

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchRelatedWorks(articleDoi || articleTitle, 3).then((results) => {
      if (!cancelled) {
        setRelated(results);
        setLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, [articleTitle, articleDoi]);

  if (loading) {
    return (
      <div className="border rounded-lg p-4 bg-muted/30 space-y-2">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Sparkles className="h-4 w-4 text-primary animate-pulse" />
          Finding related research…
          <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground ml-auto" />
        </div>
      </div>
    );
  }

  if (related.length === 0) return null;

  return (
    <div className="border rounded-lg p-4 bg-muted/30 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Sparkles className="h-4 w-4 text-primary" />
          You might also find these relevant
        </div>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onDismiss}>
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>
      {related.map((paper) => (
        <Card key={paper.id} className="bg-background">
          <CardContent className="p-3">
            <div className="flex items-start gap-2">
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-semibold leading-snug mb-0.5">{paper.title}</h4>
                <p className="text-[10px] text-muted-foreground">
                  {paper.authors.slice(0, 2).join(", ")}
                  {paper.authors.length > 2 && " et al."}
                  {paper.journal && ` · ${paper.journal}`}
                  {paper.date && ` · ${paper.date.substring(0, 4)}`}
                </p>
                {paper.citationCount != null && paper.citationCount > 0 && (
                  <Badge variant="outline" className="text-[9px] mt-1 px-1 py-0">
                    {paper.citationCount} citations
                  </Badge>
                )}
              </div>
              <div className="flex gap-1 shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => {
                    addArticleToCollection("local-user", collectionId, paper);
                    toast({ title: `Added to ${collectionName}` });
                  }}
                >
                  <Plus className="h-3 w-3" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => window.open(paper.url, "_blank")}
                >
                  <ExternalLink className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

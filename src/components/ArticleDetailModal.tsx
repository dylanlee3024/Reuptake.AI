import { type UnifiedArticle } from "@/services/types";
import { type Article as LegacyArticle } from "@/data/mockData";
import { useCollections } from "@/stores/collectionsStore";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ExternalLink, Copy, BookmarkPlus, Unlock, FlaskConical, AlertTriangle, Quote } from "lucide-react";
import { toast } from "@/hooks/use-toast";

type ArticleInput = UnifiedArticle | LegacyArticle | null;

interface Props {
  article: ArticleInput;
  onClose: () => void;
}

function isUnified(a: any): a is UnifiedArticle {
  return a && "source" in a;
}

function formatAMA(a: ArticleInput) {
  if (!a) return "";
  return `${a.authors.join(", ")}. ${a.title}. ${a.journal}. ${a.date}. doi:${a.doi}`;
}

function formatAPA(a: ArticleInput) {
  if (!a) return "";
  const year = a.date.split("-")[0];
  const authorsAPA = a.authors
    .map((au) => {
      const parts = au.split(" ");
      return `${parts[parts.length - 1]}, ${parts.slice(0, -1).map((p) => p[0] + ".").join(" ")}`;
    })
    .join(", ");
  return `${authorsAPA} (${year}). ${a.title}. *${a.journal}*. https://doi.org/${a.doi}`;
}

export function ArticleDetailModal({ article, onClose }: Props) {
  const { collections, addArticleToCollection } = useCollections();

  if (!article) return null;

  const unified = isUnified(article);

  const copyCitation = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Citation copied", description: "Copied to clipboard" });
  };

  return (
    <Dialog open={!!article} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-auto">
        <DialogHeader>
          <DialogTitle className="text-lg leading-snug pr-6">{article.title}</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="details">
          <TabsList className="mb-3">
            <TabsTrigger value="details">Details</TabsTrigger>
          </TabsList>

          <TabsContent value="details">
            <div className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">{article.authors.join(", ")}</p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className="text-sm font-medium">{article.journal}</span>
                  <span className="text-sm text-muted-foreground">· {article.date}</span>
                  {article.peerReviewed && (
                    <Badge className="bg-primary/10 text-primary border-0 text-xs">Peer-Reviewed</Badge>
                  )}
                  {unified && article.isPreprint && (
                    <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 border-0 text-xs gap-1">
                      <AlertTriangle className="h-3 w-3" />
                      Preprint — Not Peer Reviewed
                    </Badge>
                  )}
                  {unified && article.isClinicalTrial && (
                    <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200 border-0 text-xs gap-1">
                      <FlaskConical className="h-3 w-3" />
                      {article.trialPhase || "Clinical Trial"}
                      {article.trialStatus && ` · ${article.trialStatus}`}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">DOI: {article.doi || "N/A"}</p>
                {unified && article.citationCount != null && article.citationCount > 0 && (
                  <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                    <Quote className="h-3 w-3" />
                    Cited {article.citationCount} times
                  </p>
                )}
                {unified && article.concepts && article.concepts.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {article.concepts.map((c) => (
                      <Badge key={c} variant="outline" className="text-[10px]">
                        {c}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-sm font-semibold mb-1">Abstract</h4>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {article.abstract || "No abstract available."}
                </p>
              </div>

              <Tabs defaultValue="ama">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold">Citation</h4>
                  <TabsList className="h-8">
                    <TabsTrigger value="ama" className="text-xs px-3 h-6">AMA</TabsTrigger>
                    <TabsTrigger value="apa" className="text-xs px-3 h-6">APA</TabsTrigger>
                  </TabsList>
                </div>
                <TabsContent value="ama">
                  <div className="bg-muted rounded-lg p-3 text-xs leading-relaxed relative group">
                    {formatAMA(article)}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute right-1 top-1 h-6 w-6 opacity-0 group-hover:opacity-100"
                      onClick={() => copyCitation(formatAMA(article))}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                </TabsContent>
                <TabsContent value="apa">
                  <div className="bg-muted rounded-lg p-3 text-xs leading-relaxed relative group">
                    {formatAPA(article)}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute right-1 top-1 h-6 w-6 opacity-0 group-hover:opacity-100"
                      onClick={() => copyCitation(formatAPA(article))}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                </TabsContent>
              </Tabs>

              <div className="flex items-center gap-2 pt-2 flex-wrap">
                <Button
                  onClick={() => window.open(article.url, "_blank")}
                  className="gap-1.5"
                >
                  <ExternalLink className="h-4 w-4" />
                  Direct Link to Publisher
                </Button>
                {unified && article.openAccessUrl && (
                  <Button
                    variant="outline"
                    className="gap-1.5 text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                    onClick={() => window.open(article.openAccessUrl, "_blank")}
                  >
                    <Unlock className="h-4 w-4" />
                    Open Access PDF
                  </Button>
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="gap-1.5">
                      <BookmarkPlus className="h-4 w-4" />
                      Save to Collection
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="bg-popover">
                    {collections.map((c) => (
                      <DropdownMenuItem
                        key={c.id}
                        onClick={() => {
                          addArticleToCollection("local-user", c.id, article as UnifiedArticle);
                          toast({ title: `Saved to ${c.name}` });
                        }}
                      >
                        {c.name}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </TabsContent>

        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useCollections } from "@/stores/collectionsStore";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import { FolderOpen, Plus, ArrowLeft, Trash2, ExternalLink, MessageSquare, Search, Share2 } from "lucide-react";
import { toast } from "sonner";
import { CollectionChatPanel } from "@/components/CollectionChatPanel";
import { AddSourceDialog } from "@/components/AddSourceDialog";
import { copyShareLink } from "@/services/shareService";
// import { RelatedWorksSuggestions } from "@/components/RelatedWorksSuggestions";

const LibraryPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { collections, addCollection, removeArticleFromCollection, fetchCollections, clearChatHistory } = useCollections();

  useEffect(() => {
    if (user?.id) {
      fetchCollections(user.id);
    }
  }, [user?.id, fetchCollections]);

  const [openFolder, setOpenFolder] = useState<string | null>(searchParams.get("tab"));
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [relatedContext, setRelatedContext] = useState<{
    title: string;
    doi?: string;
    collectionId: string;
  } | null>(null);
  const [showAddSource, setShowAddSource] = useState(false);

  // Sync openFolder with searchParams
  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab !== openFolder) {
      setOpenFolder(tab);
    }
  }, [searchParams]);

  const handleSetOpenFolder = (id: string | null) => {
    setOpenFolder(id);
    if (id) {
      setSearchParams({ tab: id });
    } else {
      setSearchParams({});
    }
  };

  const activeCollection = collections.find((c) => c.id === openFolder);
  const allArticles = activeCollection ? activeCollection.articles : [];

  // Auto-open Add Source dialog for empty collections
  useEffect(() => {
    if (activeCollection && activeCollection.articles.length === 0) {
      setShowAddSource(true);
    }
  }, [activeCollection?.id, activeCollection?.articles.length]);

  const articles = useMemo(() => {
    if (!searchQuery.trim()) return allArticles;
    const q = searchQuery.toLowerCase();
    return allArticles.filter(
      (a) => a.title.toLowerCase().includes(q) || a.abstract.toLowerCase().includes(q) || a.authors.some(au => au.toLowerCase().includes(q))
    );
  }, [allArticles, searchQuery]);

  const handleCreate = () => {
    if (newName.trim() && user?.id) {
      addCollection(user.id, newName.trim());
      setNewName("");
      setShowCreate(false);
      toast.success("Collection created");
    }
  };

  const handleShare = async () => {
    try {
      await copyShareLink();
      toast.success("Share link copied to clipboard");
    } catch (error) {
      toast.error("Unable to copy share link");
    }
  };

  const handleDrop = (e: React.DragEvent, collectionId: string) => {
    e.preventDefault();
    const articleId = e.dataTransfer.getData("article-id");
    if (articleId) {
      // Handled by DndContext for now, but leaving hook for native
    }
  };

  const renderArticleList = () => (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search within this collection…"
          className="pl-9 h-8 text-xs"
        />
      </div>
      {searchQuery && (
        <p className="text-[10px] text-muted-foreground italic">
          Showing {articles.length} of {allArticles.length} articles
        </p>
      )}
      <div className="space-y-3">
        {articles.map((article) => (
          <Card key={article.id} className="hover:border-primary/40 transition-all">
            <CardContent className="p-4 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold leading-snug mb-1">{article.title}</h3>
                <p className="text-xs text-muted-foreground">{article.authors.slice(0, 3).join(", ")}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs font-medium">{article.journal}</span>
                  <span className="text-xs text-muted-foreground">· {article.date}</span>
                  {article.peerReviewed && (
                    <Badge className="bg-primary/10 text-primary border-0 text-[10px]">Peer-Reviewed</Badge>
                  )}
                </div>
              </div>
              <div className="flex gap-1 shrink-0">
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => window.open(article.url, "_blank")}>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => {
                  if (user?.id) {
                    removeArticleFromCollection(user.id, activeCollection!.id, article.id);
                    toast.success("Article removed");
                  }
                }}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      {articles.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <FolderOpen className="h-12 w-12 text-muted-foreground/20 mb-3" />
          <p className="text-sm text-muted-foreground">No articles found.</p>
        </div>
      )}
    </div>
  );

  if (activeCollection) {
    return (
      <div className="h-[calc(100vh-3.5rem)] flex flex-col">
        <div className="flex items-center justify-between border-b px-4 py-2 shrink-0">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" className="gap-1" onClick={() => handleSetOpenFolder(null)}>
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            <h2 className="text-base font-bold">{activeCollection.name}</h2>
            <span className="text-xs text-muted-foreground">{activeCollection.articles.length} articles</span>
            <span className="text-xs text-muted-foreground border-l pl-2 ml-1">Creator: {activeCollection.creator}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-1"
              onClick={handleShare}
            >
              <Share2 className="h-3.5 w-3.5" />
              Share
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-1"
              onClick={() => setShowAddSource(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Source
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="gap-1 text-muted-foreground hover:text-destructive"
              onClick={() => {
                if (user?.id) {
                  clearChatHistory(user.id, activeCollection.id);
                  toast.success("Chat history cleared");
                }
              }}
              disabled={activeCollection.chatHistory.length === 0}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Chat
            </Button>
          </div>
        </div>

        <div className="flex-1 min-h-0">
          {activeCollection.articles.length > 0 ? (
            <ResizablePanelGroup direction="horizontal">
              <ResizablePanel defaultSize={50} minSize={30}>
                <div className="p-4 overflow-auto h-full max-w-3xl mx-auto">
                  {renderArticleList()}
                </div>
              </ResizablePanel>
              <ResizableHandle withHandle />
              <ResizablePanel defaultSize={50} minSize={30}>
                <CollectionChatPanel articleIds={activeCollection.articles.map(a => a.id)} collectionName={activeCollection.name} />
              </ResizablePanel>
            </ResizablePanelGroup>
          ) : (
            <div className="p-4 overflow-auto h-full max-w-3xl mx-auto">
              {renderArticleList()}
            </div>
          )}
        </div>
        <AddSourceDialog
          open={showAddSource}
          onOpenChange={setShowAddSource}
          collectionId={activeCollection.id}
        />
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold">Library</h2>
        <Button size="sm" className="gap-1" onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4" /> New Collection
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {collections.map((collection) => (
          <Card
            key={collection.id}
            className="cursor-pointer hover:border-primary/40 hover:shadow-md transition-all group overflow-hidden"
            onClick={() => handleSetOpenFolder(collection.id)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => handleDrop(e, collection.id)}
          >
            <CardContent className="p-6 flex flex-col items-center text-center relative">
              <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 hover:bg-muted"
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleShare();
                  }}
                >
                  <Share2 className="h-4 w-4 text-muted-foreground" />
                </Button>
              </div>
              <div
                className="h-12 w-12 rounded-xl flex items-center justify-center mb-3"
                style={{ backgroundColor: `hsl(${collection.color} / 0.15)` }}
              >
                <FolderOpen
                  className="h-6 w-6"
                  style={{ color: `hsl(${collection.color})` }}
                />
              </div>
              <h3 className="font-semibold text-sm mb-1 group-hover:text-primary transition-colors">
                {collection.name}
              </h3>
              <p className="text-xs text-muted-foreground">
                {collection.articles.length} articles • {collection.creator}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Collection</DialogTitle>
          </DialogHeader>
          <Input
            placeholder="Collection name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCreate()}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LibraryPage;

import { useState, useRef, useEffect, useMemo } from "react";
import { useCollections } from "@/stores/collectionsStore";
import { useAuth } from "@/contexts/AuthContext";
import { apiClient } from "@/services/apiClient";
import { MarkdownChat } from "@/components/MarkdownChat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Sparkles, Loader2, BookOpen, ChevronRight, CheckCircle, SkipForward } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { detectStudyType } from "@/services/mockAiService";
import { STUDY_TYPE_COLORS, STUDY_TYPE_SHORT } from "@/services/studyTypeColors";
import type { UnifiedArticle, ChatMsg } from "@/services/types";
import { calculateSourceGrade } from "@/services/scoreService";

export function CollectionChatPanel({
  articleIds,
  collectionName,
}: {
  articleIds: string[]; // Keep for props compat, but maybe redundant if we effectively lookup by ID or use store
  collectionName: string;
}) {
  const { collections, addChatMessage } = useCollections();
  const { user } = useAuth();


  // Find the collection by name (hacky, ideally pass ID) or use articleIds to filter?
  // Since we don't have collectionId passed here easily without changing parent,
  // we will try to find articles that match the IDs from the store.
  // Actually, parent component passes `articleIds`.
  // We need to find the `UnifiedArticle` objects that match these IDs.
  // But wait, `articleIds` passed here might be just strings.
  // Where do we get the OBJECTS?
  // We can look them up in ALL collections? Or rely on `SearchStore`?
  // Best bet: Look up in `collections` store since we now store full articles there.

  const allCollectionArticles = collections.flatMap(c => c.articles);
  const articles = allCollectionArticles.filter(a => articleIds.includes(a.id));
  // Deduplicate in case same article in multiple collections
  const uniqueArticles = Array.from(new Map(articles.map(a => [a.id, a])).values());

  // Find collection to get chat history
  const activeCollection = collections.find(c => c.articles.some(a => articleIds.includes(a.id)) && c.name === collectionName);
  // Default to empty if not found (shouldn't happen given context)
  const storedMessages = activeCollection?.chatHistory || [];

  const messages = storedMessages.length > 0 ? storedMessages : [
    {
      role: "assistant" as const,
      content: `I have access to ${uniqueArticles.length} article${uniqueArticles.length !== 1 ? "s" : ""} in "${collectionName}." Ask me anything about them.`,
    },
  ];

  const [input, setInput] = useState("");
  const [streamingContent, setStreamingContent] = useState(""); // Local state for streaming response

  const displayMessages = useMemo(() => {
    if (!streamingContent) return messages;
    return [...messages, { role: 'assistant' as const, content: streamingContent }];
  }, [messages, streamingContent]);

  const [showSources, setShowSources] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Parse used references from last message
  const lastMsg = displayMessages[displayMessages.length - 1];
  const usedIndices = new Set<number>();
  if (lastMsg?.role === 'assistant') {
    const matches = lastMsg.content.matchAll(/\[(\d+)\]/g);
    for (const m of matches) {
      usedIndices.add(parseInt(m[1]) - 1);
    }
  }

  const statusIcon = {
    cited: <CheckCircle className="h-3 w-3 text-primary" />,
    reading: <Loader2 className="h-3 w-3 text-muted-foreground animate-spin" />,
    skipped: <SkipForward className="h-3 w-3 text-muted-foreground/50" />,
  };

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [displayMessages, isLoading]); // Scroll on new messages or loading state change

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg: ChatMsg = { role: "user", content: input };

    if (activeCollection && user?.id) {
      if (storedMessages.length === 0) {
        addChatMessage(user.id, activeCollection.id, {
          role: "assistant",
          content: `I have access to ${uniqueArticles.length} article${uniqueArticles.length !== 1 ? "s" : ""} in "${collectionName}." Ask me anything about them.`
        });
      }
      addChatMessage(user.id, activeCollection.id, userMsg);
    }

    setInput("");
    setIsLoading(true);

    try {
      const msgsForApi = [...messages, userMsg];
      const response = await apiClient.chat(msgsForApi, uniqueArticles);

      if (activeCollection && user?.id) {
        addChatMessage(user.id, activeCollection.id, { role: 'assistant', content: response.content });
      }
    } catch (error) {
      console.error("Collection chat API error:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      const errorContent = `I'm sorry, I encountered an error: ${errorMessage}. Please make sure the Gemini API key is configured and try again.`;
      if (activeCollection && user?.id) {
        addChatMessage(user.id, activeCollection.id, { role: 'assistant', content: errorContent });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-full">
      <div className="flex flex-col flex-1 min-w-0">
        <div className="flex items-center gap-2 border-b p-3">
          <Sparkles className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold">Collection Chat</h3>
          <div className="ml-auto flex items-center gap-2">
            <span className="text-xs text-muted-foreground">{uniqueArticles.length} articles loaded</span>
            <Button
              variant="ghost"
              size="sm"
              className="text-xs gap-1"
              onClick={() => setShowSources(!showSources)}
            >
              <BookOpen className="h-3 w-3" />
              Sources
              <ChevronRight className={cn("h-3 w-3 transition-transform", showSources && "rotate-180")} />
            </Button>
          </div>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-auto p-4 space-y-4">
          {displayMessages.map((msg, idx) => (
            <div
              key={idx}
              className={cn(
                "max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed",
                msg.role === "user"
                  ? "ml-auto bg-primary text-primary-foreground"
                  : "bg-muted"
              )}
            >
              <div>
                {msg.role === "assistant" ? <MarkdownChat content={msg.content} articles={uniqueArticles} /> : msg.content}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="bg-muted max-w-[85%] rounded-xl px-4 py-3">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          )}
        </div>

        <div className="border-t p-3">
          <form className="flex gap-2" onSubmit={handleSend}>
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask about ${collectionName}…`}
              className="flex-1"
              disabled={isLoading}
            />
            <Button type="submit" size="icon" className="shrink-0" disabled={isLoading}>
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </form>
        </div>
      </div>

      {
        showSources && (
          <div className="w-56 border-l bg-muted/30 p-3 overflow-auto shrink-0">
            {/* Evidence Score */}
            <div className="mb-4">
              <h3 className="text-xs font-semibold uppercase text-muted-foreground mb-2">Evidence Score</h3>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-2xl font-bold text-primary">
                  {uniqueArticles.length > 0 ? calculateSourceGrade(uniqueArticles[0]) : "N/A"}
                </span>
                <span className="text-[10px] text-muted-foreground">collection quality</span>
              </div>
            </div>

            <h3 className="text-xs font-semibold uppercase text-muted-foreground mb-3">Context Sources</h3>
            <div className="space-y-2">
              {uniqueArticles.map((article, idx) => {
                const studyType = detectStudyType(article.title, article.abstract);
                const stColors = STUDY_TYPE_COLORS[studyType];
                const grade = calculateSourceGrade(article);

                return (
                  <div key={idx} className="bg-card border rounded p-2 text-xs hover:border-primary/50 transition-colors">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <Badge variant="outline" className={cn("px-1 py-0 h-4 text-[9px]", stColors.bg, stColors.text)}>
                        {STUDY_TYPE_SHORT[studyType]}
                      </Badge>
                      <Badge variant="secondary" className="px-1 py-0 h-4 text-[9px] font-mono">
                        {grade}
                      </Badge>
                    </div>
                    <a
                      href={article.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium hover:underline text-primary line-clamp-2 mb-1"
                    >
                      {article.title}
                    </a>
                    <div className="text-[10px] text-muted-foreground flex items-center gap-2">
                      <span>{article.publicationDate?.slice(0, 4) || 'N/A'}</span>
                      <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
                      <span className="truncate max-w-[100px]">{article.journal || 'Unknown Source'}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )
      }
    </div >
  );
}

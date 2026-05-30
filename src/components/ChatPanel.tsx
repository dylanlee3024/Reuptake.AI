import { useState, useRef, useEffect } from "react";
import { type UnifiedArticle } from "@/services/types";
import { useCollections } from "@/stores/collectionsStore";
import { useSearchStore } from "@/stores/searchStore";
import { useChatHistory } from "@/stores/chatHistoryStore";
import { useSubscription } from "@/stores/subscriptionStore";
import { useAuth } from "@/contexts/AuthContext";
import { useSearchParams, useNavigate } from "react-router-dom";
import { apiClient } from "@/services/apiClient";
import { DownloadSummary } from "@/components/DownloadSummary";
import { AddSourceDialog } from "@/components/AddSourceDialog";
import { MarkdownChat } from "@/components/MarkdownChat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { detectStudyType } from "@/services/mockAiService";
import { STUDY_TYPE_COLORS, STUDY_TYPE_SHORT } from "@/services/studyTypeColors";
import { deepResearch, chatWithGemini } from "@/services/geminiService";
import { calculateSourceGrade } from "@/services/scoreService";
import { Progress } from "@/components/ui/progress";
import { Send, BookOpen, ChevronRight, CheckCircle, Loader2, SkipForward, Library, Plus, Sparkles, Pin, PinOff, MessageSquarePlus, Lock } from "lucide-react";

interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
}

export function ChatPanel() {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [showSources, setShowSources] = useState(false);
  const [showAddSource, setShowAddSource] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isResearching, setIsResearching] = useState(false);
  const [researchStep, setResearchStep] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const pendingPromptHandled = useRef(false);
  const subTopicMapRef = useRef<Record<string, string[]>>({});

  const { collections } = useCollections();
  const { results: searchResults, isSearching, pendingPrompt, setPendingPrompt, addResults, restoreState, query: searchQuery } = useSearchStore();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const {
    sessions,
    activeSessionId,
    setActiveSession,
    createSession,
    updateSessionMessages,
    togglePin,
    fetchSessions,
  } = useChatHistory();

  const {
    plan,
    canChat,
    reason: usageReason,
    totalChatsCreated,
    promptsUsedToday,
    promptsPerDay,
    maxFreeChats,
    fetchStatus: fetchSubscription,
    incrementUsage,
  } = useSubscription();

  const navigate = useNavigate();

  const activeSession = sessions.find((s) => s.id === activeSessionId);

  // Load sessions + subscription status on mount
  useEffect(() => {
    if (user?.id) {
      fetchSessions(user.id);
      fetchSubscription(user.id);
    }
  }, [user?.id, fetchSessions, fetchSubscription]);

  // Sync active session from URL param
  useEffect(() => {
    const chatId = searchParams.get("chat");
    if (chatId && chatId !== activeSessionId) {
      setActiveSession(chatId);
    } else if (!chatId && activeSessionId) {
      // URL has no chat param, clear active session for a fresh chat
      setActiveSession(null);
    }
  }, [searchParams]);

  // When active session changes, load its messages and restore search context
  useEffect(() => {
    if (activeSession) {
      setMessages(activeSession.messages || []);
      // Restore saved search results so the articles panel populates
      if (activeSession.searchResults && activeSession.searchResults.length > 0) {
        restoreState(activeSession.searchQuery || "", activeSession.searchResults);
      }
    } else if (!activeSessionId) {
      setMessages([]);
    }
  }, [activeSessionId, activeSession?.id]);

  const activeContext = searchResults;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  // Auto-submit pending prompt from Dashboard once search completes
  useEffect(() => {
    if (pendingPrompt && !isSearching && searchResults.length > 0 && !pendingPromptHandled.current) {
      pendingPromptHandled.current = true;
      const prompt = pendingPrompt;
      setPendingPrompt(null);

      const autoSubmit = async () => {
        const userMsg: ChatMsg = { role: "user", content: prompt };
        const newMessages = [userMsg];
        setMessages(newMessages);
        setIsLoading(true);

        // Create a session for this auto-submitted prompt
        let sessionId = activeSessionId;
        if (!sessionId && user?.id) {
          try {
            sessionId = await createSession(user.id, userMsg, searchResults, searchQuery);
            setSearchParams({ chat: sessionId });
          } catch (error) {
            console.error("Failed to create session:", error);
          }
        }

        try {
          const currentContext = searchResults;
          const response = await chatWithGemini(newMessages, currentContext);
          const updatedMessages = [...newMessages, { role: 'assistant' as const, content: response }];
          setMessages(updatedMessages);

          if (sessionId && user?.id) {
            await updateSessionMessages(user.id, sessionId, updatedMessages, searchResults, searchQuery);
          }
        } catch (error) {
          console.error("Auto-chat error:", error);
          const errorMessage = error instanceof Error ? error.message : "Unknown error";
          const updatedMessages = [...newMessages, {
            role: 'assistant' as const,
            content: `I'm sorry, I encountered an error: ${errorMessage}. Please make sure the Gemini API key is configured and try again.`
          }];
          setMessages(updatedMessages);

          if (sessionId && user?.id) {
            await updateSessionMessages(user.id, sessionId, updatedMessages, searchResults, searchQuery);
          }
        } finally {
          setIsLoading(false);
        }
      };

      autoSubmit();
    }
  }, [pendingPrompt, isSearching, searchResults, setPendingPrompt]);

  // Reset the handled flag when pendingPrompt changes to a new value
  useEffect(() => {
    if (pendingPrompt) {
      pendingPromptHandled.current = false;
    }
  }, [pendingPrompt]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    // Usage limit check
    if (!canChat) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Usage limit reached. ${usageReason || "Please upgrade your plan to continue."}`,
        },
      ]);
      return; // UI shows the upgrade banner
    }

    const userMsg: ChatMsg = { role: "user", content: input };
    const newMessages = [...messages, userMsg];

    setMessages(newMessages);
    setInput("");
    setIsLoading(true);
    setIsResearching(true);
    setResearchStep("Decomposing question into sub-topics...");

    // Create session if this is the first message in a new chat
    let sessionId = activeSessionId;
    if (!sessionId && user?.id) {
      try {
        sessionId = await createSession(user.id, userMsg, searchResults, searchQuery);
        setSearchParams({ chat: sessionId });
      } catch (error) {
        console.error("Failed to create session:", error);
      }
    } else if (sessionId && user?.id) {
      // Update with user message immediately
      await updateSessionMessages(user.id, sessionId, newMessages, searchResults, searchQuery);
    }

    try {
      // Step 1: Deep Research — decompose question + parallel sub-topic searches
      const research = await deepResearch(
        userMsg.content,
        (query, sources, maxResults) => apiClient.searchArticles(query, sources, maxResults),
        (step) => setResearchStep(step)
      );

      let currentContext = [...searchResults];

      // Push all found articles to global store with sub-topic labels
      if (research.articles.length > 0) {
        addResults(research.articles, research.subTopics);
        const existingIds = new Set(currentContext.map(a => a.id));
        const uniqueNew = research.articles.filter(a => !existingIds.has(a.id));
        currentContext = [...currentContext, ...uniqueNew];
      }

      // Merge sub-topic map for ongoing context
      subTopicMapRef.current = { ...subTopicMapRef.current, ...research.subTopicArticleMap };

      setIsResearching(false);
      setResearchStep("Synthesizing across findings...");

      // Step 2: Answer using the expanded context + sub-topic metadata
      const response = await chatWithGemini(
        newMessages,
        currentContext,
        research.subTopics.length > 0 ? research.subTopics : undefined,
        Object.keys(subTopicMapRef.current).length > 0 ? subTopicMapRef.current : undefined
      );
      const updatedMessages = [...newMessages, { role: 'assistant' as const, content: response }];
      setMessages(updatedMessages);

      // Persist updated messages
      if (sessionId && user?.id) {
        await updateSessionMessages(user.id, sessionId, updatedMessages, currentContext, searchQuery);
      }

      // Track usage — isNewChat if we just created a session
      if (user?.id) {
        const isNewChat = !activeSessionId;
        await incrementUsage(user.id, isNewChat);
      }
    } catch (error) {
      console.error("Chat API error:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      const updatedMessages = [...newMessages, {
        role: 'assistant' as const,
        content: `I'm sorry, I encountered an error: ${errorMessage}. Please make sure the Gemini API key is configured and try again.`
      }];
      setMessages(updatedMessages);

      if (sessionId && user?.id) {
        await updateSessionMessages(user.id, sessionId, updatedMessages, searchResults, searchQuery);
      }
    } finally {
      setIsLoading(false);
      setIsResearching(false);
    }
  };

  const handleNewChat = () => {
    setActiveSession(null);
    setMessages([]);
    restoreState("", []);
    setSearchParams({});
  };

  // Usage indicator text
  const usageText = plan === 'free'
    ? `${totalChatsCreated}/${maxFreeChats ?? 3} free chats`
    : plan === 'researcher'
      ? `${promptsUsedToday}/${promptsPerDay} prompts today`
      : `${promptsUsedToday} prompts today (unlimited)`;

  const handleTogglePin = async () => {
    if (activeSessionId && user?.id) {
      await togglePin(user.id, activeSessionId);
    }
  };

  const evidencePercent = 0;

  const lastMsg = messages[messages.length - 1];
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

  return (
    <div className="flex h-full">
      <div className="flex flex-1 flex-col min-w-0">
        <div className="flex items-center justify-between border-b p-3 gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold">Research Chat</h2>
          </div>
          <div className="flex items-center gap-1.5">
            {activeSessionId && (
              <Button
                variant="ghost"
                size="sm"
                className="text-xs gap-1"
                onClick={handleTogglePin}
                title={activeSession?.pinned ? "Unpin chat" : "Pin chat"}
              >
                {activeSession?.pinned ? <PinOff className="h-3 w-3" /> : <Pin className="h-3 w-3" />}
                {activeSession?.pinned ? "Unpin" : "Pin"}
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="text-xs gap-1"
              onClick={handleNewChat}
              title="Start a new chat"
            >
              <MessageSquarePlus className="h-3 w-3" />
              New Chat
            </Button>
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


        {/* Local sources indicator if needed, or just let them show in sources panel */}


        <div ref={scrollRef} className="flex-1 overflow-auto p-4 space-y-4">
          {messages.length === 0 && (
            <div className="text-center py-12 text-muted-foreground text-sm">
              Ask a research question to get started…
            </div>
          )}
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={cn(
                "max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed",
                msg.role === "user"
                  ? "ml-auto bg-primary text-primary-foreground"
                  : "bg-muted"
              )}
            >
              <div>{msg.role === "assistant" ? <MarkdownChat content={msg.content} articles={activeContext} /> : msg.content}</div>
            </div>
          ))}
          {isLoading && (
            <div className="bg-muted max-w-[85%] rounded-xl px-4 py-3">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-xs">{isResearching ? researchStep || "Searching..." : "Synthesizing & Writing..."}</span>
              </div>
            </div>
          )}

          {/* Upgrade banner when usage limit reached */}
          {!canChat && (
            <div className="mx-auto max-w-md rounded-xl border border-primary/30 bg-primary/5 p-6 text-center">
              <Lock className="h-8 w-8 mx-auto mb-3 text-primary" />
              <h3 className="font-semibold mb-1">Usage Limit Reached</h3>
              <p className="text-sm text-muted-foreground mb-4">{usageReason}</p>
              <Button onClick={() => navigate('/pricing')} className="gap-2">
                <Sparkles className="h-4 w-4" />
                Upgrade Plan
              </Button>
            </div>
          )}
        </div>

        <div className="border-t p-3">
          <form className="flex gap-2" onSubmit={handleSend}>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="shrink-0"
              onClick={() => setShowAddSource(true)}
              title="Add Source to Chat"
            >
              <Plus className="h-4 w-4" />
            </Button>
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={canChat ? "Ask a research question…" : "Upgrade to continue chatting…"}
              className="flex-1"
              disabled={isLoading || !canChat}
            />
            <Button type="submit" size="icon" className="shrink-0" disabled={isLoading || !canChat}>
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </form>
          <div className="flex items-center justify-between mt-1.5 px-1">
            <span className="text-[10px] text-muted-foreground">{usageText}</span>
            {plan === 'free' && (
              <button
                onClick={() => navigate('/pricing')}
                className="text-[10px] text-primary hover:underline"
              >
                Upgrade
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Source Verification Sidebar */}
      {
        showSources && (
          <div className="w-56 border-l bg-muted/30 p-3 overflow-auto shrink-0">
            {/* Evidence Score */}
            <div className="mb-4">
              <h3 className="text-xs font-semibold uppercase text-muted-foreground mb-2">Evidence Score</h3>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-2xl font-bold text-primary">
                  {/* Calculate average grade or showing grade of top article */}
                  {activeContext.length > 0 ? calculateSourceGrade(activeContext[0]) : "N/A"}
                </span>
                <span className="text-[10px] text-muted-foreground">based on source quality</span>
              </div>
            </div>

            <h3 className="text-xs font-semibold uppercase text-muted-foreground mb-3">Found Sources</h3>
            <div className="space-y-2">
              {activeContext
                .map((article, idx) => {
                  const studyType = detectStudyType(article.title, article.abstract);
                  const stColors = STUDY_TYPE_COLORS[studyType];
                  const grade = calculateSourceGrade(article);
                  const isCited = usedIndices.has(idx);

                  return (
                    <div key={idx} className={cn(
                      "bg-card border rounded p-2 text-xs hover:border-primary/50 transition-colors relative",
                      isCited && "border-primary/30 bg-primary/5"
                    )}>
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <div className="flex gap-1">
                          <Badge variant="outline" className={cn("px-1 py-0 h-4 text-[9px]", stColors.bg, stColors.text)}>
                            {STUDY_TYPE_SHORT[studyType]}
                          </Badge>
                          <Badge variant="secondary" className="px-1 py-0 h-4 text-[9px] font-mono">
                            {grade}
                          </Badge>
                        </div>
                        {isCited && (
                          <span className="text-[10px] text-primary flex items-center gap-0.5">
                            <CheckCircle className="h-3 w-3" />
                            Cited
                          </span>
                        )}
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
            {activeContext.length === 0 && (
              <p className="text-xs text-muted-foreground italic">No articles found yet — ask a question to start research.</p>
            )}
          </div>
        )
      }
      <AddSourceDialog
        open={showAddSource}
        onOpenChange={setShowAddSource}
        onAdd={(article) => {
          addResults([article]);
        }}
      />
    </div >
  );
}

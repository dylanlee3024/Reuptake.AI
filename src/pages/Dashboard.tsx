import { useNavigate } from "react-router-dom";
import { Search, MessageSquare, ArrowRight, Loader2, Sparkles } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { mockThreads, pinnedJournals } from "@/data/mockData";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getThreads } from "@/services/dataService";
import { ResearchThread } from "@/services/types";
import { extractSearchKeywords } from "@/services/geminiService";
import { useSearchStore } from "@/stores/searchStore";

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const [threads, setThreads] = useState<ResearchThread[]>([]);
  const { search, setPendingPrompt } = useSearchStore();

  useEffect(() => {
    const loadThreads = async () => {
      if (user?.id) {
        try {
          const data = await getThreads(user.id);
          setThreads(data);
        } catch (error) {
          console.error("Failed to load threads", error);
        }
      }
    };
    loadThreads();
  }, [user?.id]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || isExtracting) return;

    setIsExtracting(true);
    try {
      // Use Gemini to extract medical search keywords from the user's question
      const keywords = await extractSearchKeywords(query.trim());
      const searchQuery = keywords.join(", ");

      // Store the original prompt so ChatPanel auto-submits it after search completes
      setPendingPrompt(query.trim());

      // Trigger article search with the extracted keywords
      search(searchQuery);

      // Navigate to Research page
      navigate("/research");
    } catch (error) {
      console.error("Failed to extract keywords:", error);
      // Fallback: just search with the raw query
      setPendingPrompt(query.trim());
      search(query.trim());
      navigate("/research");
    } finally {
      setIsExtracting(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col items-center px-6 py-12">
      {/* Command Bar */}
      <div className="w-full max-w-2xl mb-16">
        <h1 className="text-3xl font-bold mb-2 text-center">ReuptakeAI</h1>
        <p className="text-muted-foreground text-center mb-8">
          Ask a research question — AI will find the best articles and answer it for you
        </p>
        <form onSubmit={handleSearch}>
          <div className="relative group">
            {isExtracting ? (
              <Sparkles className="absolute left-4 top-4 h-5 w-5 text-primary animate-pulse" />
            ) : (
              <Search className="absolute left-4 top-4 h-5 w-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
            )}
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSearch(e as any);
                }
              }}
              placeholder="Ask a medical research question…"
              className="w-full min-h-[56px] max-h-[160px] pl-12 pr-4 py-3.5 text-base rounded-xl border-2 border-border bg-card shadow-sm focus-visible:ring-primary focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 transition-all resize-none"
              disabled={isExtracting}
              rows={1}
              style={{ height: 'auto', overflow: 'hidden' }}
              ref={(el) => {
                if (el) {
                  el.style.height = 'auto';
                  el.style.height = Math.min(el.scrollHeight, 160) + 'px';
                }
              }}
            />
            {isExtracting && (
              <div className="absolute right-4 top-4 flex items-center gap-2 text-sm text-primary">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="hidden sm:inline">Analyzing question…</span>
              </div>
            )}
          </div>
        </form>
      </div>

      {/* Recent Research Threads */}
      <div className="w-full max-w-4xl mb-12">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-primary" />
          Recent Research Threads
        </h2>
        <div className="grid gap-3 md:grid-cols-3">
          {(threads.length > 0 ? threads : mockThreads).map((thread) => (
            <Card
              key={thread.id}
              className="cursor-pointer hover:border-primary/40 hover:shadow-md transition-all group flex flex-col"
            >
              <CardContent className="p-5 flex flex-col flex-1">
                <h3 className="font-semibold text-sm mb-2 line-clamp-2 group-hover:text-primary transition-colors">
                  {thread.topic}
                </h3>
                <p className="text-xs text-muted-foreground mb-4 line-clamp-2">
                  {thread.preview}
                </p>
                <div className="flex items-center justify-between mt-auto pt-2">
                  <span className="text-xs text-muted-foreground font-medium">{thread.institution}</span>
                  <Badge variant="secondary" className="text-xs">
                    {thread.articleCount} articles
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Pinned Journals */}
      <div className="w-full max-w-4xl">
        <h2 className="text-lg font-semibold mb-4">Pinned Journals</h2>
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 md:grid-cols-6">
          {pinnedJournals.map((journal) => (
            <Card
              key={journal.name}
              className="cursor-pointer hover:border-primary/40 hover:shadow-md transition-all group"
            >
              <CardContent className="p-4 flex flex-col items-center text-center">
                <div
                  className="h-10 w-10 rounded-lg flex items-center justify-center text-white font-bold text-xs mb-2"
                  style={{ backgroundColor: `hsl(${journal.color})` }}
                >
                  {journal.abbr}
                </div>
                <span className="text-xs font-medium line-clamp-1">{journal.name}</span>
                <ArrowRight className="h-3 w-3 mt-1 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

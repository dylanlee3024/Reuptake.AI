import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowRight,
  Database,
  Search,
  Brain,
  BookOpen,
} from "lucide-react";

const Landing = () => {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/ReuptakeAIlogo.svg"
              alt="ReuptakeAI logo"
              className="h-9 w-9 shrink-0"
            />
            <span className="text-lg font-bold tracking-tight">ReuptakeAI</span>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/auth">Sign In</Link>
            </Button>
            <Button size="sm" asChild>
              <Link to="/auth">Get Started Free</Link>
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-accent/30 via-transparent to-transparent" />
        <div className="relative mx-auto max-w-4xl px-6 pb-16 pt-24 text-center md:pt-32 md:pb-20">
          <Badge variant="secondary" className="mb-6 gap-1.5 px-3 py-1 text-xs font-medium">
            <Database className="h-3 w-3" />
            10+ biomedical databases in one search
          </Badge>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight md:text-6xl md:leading-[1.1]">
            Your AI-Powered{" "}
            <span className="text-primary">Research Copilot</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground md:text-xl">
            Search PubMed, arXiv, CrossRef, and more simultaneously. Get AI-driven analysis,
            methodology scoring, and build your personal research library — all in one place.
          </p>
          <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <Button size="lg" className="gap-2 px-8 text-base" asChild>
              <Link to="/auth">
                Get Started Free
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Compact Features */}
      <section className="border-y border-border bg-muted/30">
        <div className="mx-auto max-w-4xl px-6 py-14">
          <div className="grid gap-8 md:grid-cols-3">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Search className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold">Federated Search</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Query PubMed, arXiv, CrossRef, Semantic Scholar & more at once with automatic deduplication.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Brain className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold">AI Analysis</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Study type classification, methodology scoring, and conflict-of-interest flagging.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold">Personal Library</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Save, annotate, and chat with your research using AI to extract insights.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-3xl px-6 py-20 text-center">
        <h2 className="text-2xl font-bold tracking-tight md:text-3xl">
          Built for biohackers, clinicians & researchers
        </h2>
        <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
          Stop switching between databases. Start finding answers.
        </p>
        <Button size="lg" className="mt-8 gap-2 px-10 text-base" asChild>
          <Link to="/auth">
            Get Started Free
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
        <p className="mt-3 text-xs text-muted-foreground">
          Free to start. No credit card required.
        </p>
      </section>

      {/* Footer */}
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <img
              src="/ReuptakeAIlogo.svg"
              alt="ReuptakeAI logo"
              className="h-4 w-4 shrink-0"
            />
            <span>© 2026 ReuptakeAI</span>
          </div>
          <Link to="/auth" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            Sign In
          </Link>
        </div>
      </footer>
    </div>
  );
};

export default Landing;

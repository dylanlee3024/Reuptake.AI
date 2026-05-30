import { useState } from "react";
import { analyzeArticle, type ArticleAnalysis } from "@/services/mockAiService";
import { MermaidDiagram } from "@/components/MermaidDiagram";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Sparkles, AlertTriangle, CheckCircle, FlaskConical, Star } from "lucide-react";
import { STUDY_TYPE_COLORS } from "@/services/studyTypeColors";

interface Props {
  article: { title: string; abstract: string; authors: string[]; journal: string; doi: string };
}

export function ArticleAnalysisPanel({ article }: Props) {
  const [analysis, setAnalysis] = useState<ArticleAnalysis | null>(null);
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async () => {
    setLoading(true);
    const result = await analyzeArticle(article);
    setAnalysis(result);
    setLoading(false);
  };

  if (!analysis && !loading) {
    return (
      <div className="flex flex-col items-center justify-center py-8 gap-3">
        <Sparkles className="h-8 w-8 text-primary/50" />
        <p className="text-sm text-muted-foreground text-center">
          Get AI-powered analysis of this article's methodology, key findings, and evidence quality.
        </p>
        <Button onClick={handleAnalyze} className="gap-2">
          <Sparkles className="h-4 w-4" />
          Analyze Article
        </Button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4 py-4">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-6 w-36" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!analysis) return null;

  const colors = STUDY_TYPE_COLORS[analysis.studyType] || "bg-muted text-foreground";

  return (
    <div className="space-y-4 py-2">
      {/* Study Type & Evidence Level */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <Badge className={`${colors} border-0 text-xs gap-1`}>
          <FlaskConical className="h-3 w-3" />
          {analysis.studyType}
        </Badge>
        <div className="flex items-center gap-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className={`h-3.5 w-3.5 ${i < analysis.evidenceLevel ? "text-amber-500 fill-amber-500" : "text-muted-foreground/30"}`}
            />
          ))}
          <span className="text-xs text-muted-foreground ml-1">Evidence Level</span>
        </div>
      </div>

      {/* Key Findings */}
      <Card>
        <CardContent className="p-4">
          <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5">
            <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
            Key Findings
          </h4>
          <ul className="space-y-1.5">
            {analysis.keyFindings.map((f, i) => (
              <li key={i} className="text-xs text-muted-foreground leading-relaxed flex gap-2">
                <span className="text-primary font-bold shrink-0">•</span>
                {f}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Methodology Assessment */}
      <Card>
        <CardContent className="p-4">
          <h4 className="text-sm font-semibold mb-2">Methodology Assessment</h4>
          <div className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line">
            {analysis.methodologyAssessment.split("**").map((part, i) =>
              i % 2 === 1 ? <strong key={i} className="text-foreground">{part}</strong> : <span key={i}>{part}</span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Conflicts of Interest */}
      <Card>
        <CardContent className="p-4">
          <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
            Conflicts of Interest
          </h4>
          <p className="text-xs text-muted-foreground leading-relaxed">{analysis.conflictsOfInterest}</p>
        </CardContent>
      </Card>

      {/* Mermaid Diagram */}
      {analysis.mermaidDiagram && (
        <Card>
          <CardContent className="p-4">
            <h4 className="text-sm font-semibold mb-3">Biological Pathway Visualization</h4>
            <MermaidDiagram code={analysis.mermaidDiagram} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

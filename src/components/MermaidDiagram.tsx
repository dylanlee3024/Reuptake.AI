import { useEffect, useRef, useState } from "react";

interface Props {
  code: string;
}

export function MermaidDiagram({ code }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({ startOnLoad: false, theme: "neutral", securityLevel: "loose" });
        if (cancelled || !containerRef.current) return;
        const id = `mermaid-${Date.now()}`;
        const { svg } = await mermaid.render(id, code);
        if (!cancelled && containerRef.current) {
          containerRef.current.innerHTML = svg;
        }
      } catch (e) {
        if (!cancelled) setError("Failed to render diagram");
      }
    })();
    return () => { cancelled = true; };
  }, [code]);

  if (error) return <p className="text-xs text-destructive">{error}</p>;
  return <div ref={containerRef} className="w-full overflow-x-auto [&_svg]:mx-auto" />;
}

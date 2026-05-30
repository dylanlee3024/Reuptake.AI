import ReactMarkdown from "react-markdown";
import type { UnifiedArticle } from "@/services/types";
import {
    HoverCard,
    HoverCardContent,
    HoverCardTrigger,
} from "@/components/ui/hover-card";

function CitationRef({ num, articles }: { num: number; articles: UnifiedArticle[] }) {
    const article = articles[num - 1];
    if (!article) return <sup className="text-primary font-semibold">[{num}]</sup>;

    return (
        <HoverCard openDelay={200}>
            <HoverCardTrigger asChild>
                <sup className="text-primary font-semibold cursor-pointer hover:underline">[{num}]</sup>
            </HoverCardTrigger>
            <HoverCardContent className="w-80 bg-popover" side="top">
                <h4 className="text-sm font-semibold mb-1">{article.title}</h4>
                <p className="text-xs text-muted-foreground mb-1">{article.authors.slice(0, 3).join(", ")}</p>
                <p className="text-xs font-medium mb-2">{article.journal} · {article.date}</p>
                <p className="text-xs text-muted-foreground line-clamp-3">{article.abstract}</p>
            </HoverCardContent>
        </HoverCard>
    );
}

/**
 * Renders text with citation brackets [1], [2], etc as interactive hover cards
 */
function TextWithCitations({ text, articles }: { text: string; articles: UnifiedArticle[] }) {
    const parts = text.split(/(\[\d+\])/g);
    return (
        <>
            {parts.map((part, i) => {
                const match = part.match(/^\[(\d+)\]$/);
                if (match) return <CitationRef key={i} num={parseInt(match[1])} articles={articles} />;
                return <span key={i}>{part}</span>;
            })}
        </>
    );
}

/**
 * Renders markdown content from Gemini with proper formatting and citation hover cards
 */
export function MarkdownChat({ content, articles }: { content: string; articles: UnifiedArticle[] }) {
    return (
        <ReactMarkdown
            components={{
                // Render paragraphs with citation support
                p: ({ children }) => {
                    return (
                        <p className="mb-4 last:mb-0 leading-8">
                            {processChildren(children, articles)}
                        </p>
                    );
                },
                // Headers
                h1: ({ children }) => <h1 className="text-xl font-bold mb-3 mt-4">{processChildren(children, articles)}</h1>,
                h2: ({ children }) => <h2 className="text-lg font-bold mb-3 mt-4">{processChildren(children, articles)}</h2>,
                h3: ({ children }) => <h3 className="text-base font-bold mb-2 mt-3">{processChildren(children, articles)}</h3>,
                // Bold and italic
                strong: ({ children }) => <strong className="font-bold text-foreground">{processChildren(children, articles)}</strong>,
                em: ({ children }) => <em className="italic">{processChildren(children, articles)}</em>,
                // Lists
                ul: ({ children }) => <ul className="list-disc ml-6 mb-4 space-y-2 leading-8">{children}</ul>,
                ol: ({ children }) => <ol className="list-decimal ml-6 mb-4 space-y-2 leading-8">{children}</ol>,
                li: ({ children }) => <li className="pl-1">{processChildren(children, articles)}</li>,
                // Code
                code: ({ children, className }) => {
                    const isBlock = className?.includes("language-");
                    if (isBlock) {
                        return <code className="block bg-muted/50 rounded p-2 text-xs my-2 overflow-x-auto">{children}</code>;
                    }
                    return <code className="bg-muted/50 rounded px-1 py-0.5 text-xs">{children}</code>;
                },
                // Blockquotes
                blockquote: ({ children }) => (
                    <blockquote className="border-l-2 border-primary/30 pl-3 my-2 text-muted-foreground italic">
                        {children}
                    </blockquote>
                ),
                // Horizontal rules
                hr: () => <hr className="my-3 border-border" />,
                // Links
                a: ({ href, children }) => (
                    <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline hover:text-primary/80">
                        {children}
                    </a>
                ),
            }}
        >
            {content}
        </ReactMarkdown>
    );
}

/**
 * Process React children to find text nodes containing citation brackets and replace them
 */
function processChildren(children: React.ReactNode, articles: UnifiedArticle[]): React.ReactNode {
    if (!children) return children;

    if (typeof children === "string") {
        // Check if the string contains citation brackets
        if (/\[\d+\]/.test(children)) {
            return <TextWithCitations text={children} articles={articles} />;
        }
        return children;
    }

    if (Array.isArray(children)) {
        return children.map((child, i) => {
            if (typeof child === "string") {
                if (/\[\d+\]/.test(child)) {
                    return <TextWithCitations key={i} text={child} articles={articles} />;
                }
                return child;
            }
            return child;
        });
    }

    return children;
}

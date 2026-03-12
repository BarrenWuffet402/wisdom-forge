import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface TocItem {
  id: string;
  text: string;
  level: number;
}

interface TableOfContentsProps {
  content: string;
}

export function TableOfContents({ content }: TableOfContentsProps) {
  const [items, setItems] = useState<TocItem[]>([]);
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(content, "text/html");
    const headings = doc.querySelectorAll("h1, h2, h3");
    const tocItems: TocItem[] = [];

    headings.forEach((heading, index) => {
      const id = `heading-${index}`;
      const text = heading.textContent ?? "";
      const level = parseInt(heading.tagName[1]);
      if (text.trim()) {
        tocItems.push({ id, text, level });
      }
    });

    setItems(tocItems);
  }, [content]);

  useEffect(() => {
    // Add IDs to actual rendered headings
    const container = document.querySelector("[data-article-content]");
    if (!container) return;

    const headings = container.querySelectorAll("h1, h2, h3");
    headings.forEach((heading, index) => {
      heading.id = `heading-${index}`;
    });

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
            break;
          }
        }
      },
      { rootMargin: "-80px 0px -60% 0px", threshold: 0.1 }
    );

    headings.forEach((h) => observer.observe(h));
    return () => observer.disconnect();
  }, [content, items]);

  if (items.length === 0) return null;

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <aside className="w-56 shrink-0 pl-4 border-l border-border">
      <h2 className="font-heading text-base font-semibold text-foreground mb-3">
        Table of Contents
      </h2>
      <nav className="space-y-0.5">
        {items.map((item, i) => (
          <button
            key={i}
            onClick={() => scrollTo(item.id)}
            className={cn(
              "block w-full text-left text-sm py-1 px-2 rounded-md transition-colors truncate",
              item.level === 2 && "pl-4",
              item.level === 3 && "pl-6",
              activeId === item.id
                ? "text-primary font-medium bg-accent"
                : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
            )}
          >
            {item.level === 1 ? `${i + 1}. ` : ""}
            <span className={activeId === item.id ? "font-semibold" : ""}>{item.text}</span>
          </button>
        ))}
      </nav>
    </aside>
  );
}

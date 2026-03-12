import { Link } from "react-router-dom";
import { useCategories } from "@/hooks/useCategories";
import { useArticles } from "@/hooks/useArticles";
import { ChevronLeft, ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface ArticleSidebarProps {
  currentSlug: string;
  currentCategoryId: string | null;
}

export function ArticleSidebar({ currentSlug, currentCategoryId }: ArticleSidebarProps) {
  const { data: categories } = useCategories();
  const { data: articles } = useArticles();
  const [collapsed, setCollapsed] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(() => {
    return currentCategoryId ? new Set([currentCategoryId]) : new Set();
  });

  const toggleCategory = (id: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (collapsed) {
    return (
      <div className="w-10 shrink-0">
        <Button
          variant="ghost"
          size="icon"
          className="mt-2"
          onClick={() => setCollapsed(false)}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <aside className="w-56 shrink-0 border-r border-border pr-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-heading text-base font-semibold text-foreground">Articles</h2>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => setCollapsed(true)}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
      </div>
      <nav className="space-y-1">
        {categories?.map((cat) => {
          const catArticles = articles?.filter((a) => a.category_id === cat.id) ?? [];
          const isExpanded = expandedCategories.has(cat.id);

          return (
            <div key={cat.id}>
              <button
                onClick={() => toggleCategory(cat.id)}
                className={cn(
                  "flex items-center gap-1.5 w-full text-left text-sm py-1.5 px-2 rounded-md transition-colors",
                  "hover:bg-accent hover:text-accent-foreground",
                  currentCategoryId === cat.id
                    ? "font-semibold text-primary"
                    : "text-foreground"
                )}
              >
                {isExpanded ? (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                )}
                {cat.name}
              </button>
              {isExpanded && catArticles.length > 0 && (
                <ul className="ml-5 mt-0.5 space-y-0.5 border-l border-border pl-2">
                  {catArticles.map((article) => (
                    <li key={article.id}>
                      <Link
                        to={`/articles/${article.slug}`}
                        className={cn(
                          "block text-sm py-1 px-1.5 rounded-md transition-colors truncate",
                          article.slug === currentSlug
                            ? "text-primary font-medium bg-accent"
                            : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                        )}
                      >
                        {article.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}

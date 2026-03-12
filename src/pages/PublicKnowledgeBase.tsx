import { useState } from "react";
import { Link } from "react-router-dom";
import { useArticles } from "@/hooks/useArticles";
import { useCategories } from "@/hooks/useCategories";
import { CategoryFilter } from "@/components/articles/CategoryFilter";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen, Search, Clock, Sparkles } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function PublicKnowledgeBase() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const { data: articles, isLoading } = useArticles();
  const { data: categories } = useCategories();

  const filteredArticles = articles?.filter((a) => {
    const matchesCategory = !selectedCategory || a.categories?.slug === selectedCategory;
    const matchesSearch =
      !search ||
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.excerpt?.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div>
      {/* Hero */}
      <section className="border-b bg-gradient-to-br from-accent/50 via-background to-background">
        <div className="container py-12 md:py-16">
          <div className="max-w-2xl animate-fade-in">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="h-5 w-5 text-primary" />
              <span className="text-sm font-medium text-primary">ice Help Center</span>
            </div>
            <h1 className="font-heading text-3xl md:text-4xl lg:text-5xl mb-3">
              How can we help?
            </h1>
            <p className="text-muted-foreground text-lg mb-6">
              Find answers about your ice subscription, broadband, billing, and more.
            </p>
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search help articles..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-b">
        <div className="container py-6">
          <div className="grid grid-cols-2 gap-4 max-w-sm">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <BookOpen className="h-4 w-4 text-primary" />
              <span>
                <strong className="text-foreground">{articles?.length ?? 0}</strong> Articles
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <BookOpen className="h-4 w-4 text-primary" />
              <span>
                <strong className="text-foreground">{categories?.length ?? 0}</strong> Topics
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Articles */}
      <section className="container py-8">
        <div className="mb-6">
          <CategoryFilter selected={selectedCategory} onSelect={setSelectedCategory} />
        </div>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-48 rounded-lg" />
            ))}
          </div>
        ) : filteredArticles && filteredArticles.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredArticles.map((article) => (
              <Link key={article.id} to={`/articles/${article.slug}`}>
                <Card className="group h-full transition-all hover:shadow-md hover:border-primary/30">
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2 mb-1">
                      {article.categories && (
                        <Badge variant="secondary" className="text-xs">
                          {article.categories.name}
                        </Badge>
                      )}
                    </div>
                    <h3 className="font-heading text-lg leading-snug group-hover:text-primary transition-colors line-clamp-2">
                      {article.title}
                    </h3>
                  </CardHeader>
                  <CardContent>
                    {article.excerpt && (
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                        {article.excerpt}
                      </p>
                    )}
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDistanceToNow(new Date(article.created_at), { addSuffix: true })}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <BookOpen className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="font-heading text-xl mb-2">No articles found</h3>
            <p className="text-muted-foreground">
              Try a different search term or browse by category.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

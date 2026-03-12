import { useState } from "react";
import { Link } from "react-router-dom";
import { useArticles } from "@/hooks/useArticles";
import { useCategories } from "@/hooks/useCategories";
import { ArticleCard } from "@/components/articles/ArticleCard";
import { CategoryFilter } from "@/components/articles/CategoryFilter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, BookOpen, MessageSquare, Users, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Skeleton } from "@/components/ui/skeleton";

const Index = () => {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const { data: articles, isLoading } = useArticles();
  const { data: categories } = useCategories();
  const { user } = useAuth();

  const filteredArticles = articles?.filter((a) => {
    const matchesCategory = !selectedCategory || a.categories?.slug === selectedCategory;
    const matchesSearch = !search || 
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
              <span className="text-sm font-medium text-primary">ice Customer Service</span>
            </div>
            <h1 className="font-heading text-3xl md:text-4xl lg:text-5xl mb-3">
              Knowledge Base &<br />Support Hub
            </h1>
            <p className="text-muted-foreground text-lg mb-6">
              Everything you need to help ice customers — subscriptions, broadband, troubleshooting, and more.
            </p>
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search articles..."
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
          <div className="grid grid-cols-3 gap-4 max-w-lg">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <BookOpen className="h-4 w-4 text-primary" />
              <span><strong className="text-foreground">{articles?.length ?? 0}</strong> Articles</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Users className="h-4 w-4 text-primary" />
              <span><strong className="text-foreground">{categories?.length ?? 0}</strong> Categories</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MessageSquare className="h-4 w-4 text-primary" />
              <Link to="/forum" className="hover:text-primary transition-colors">Forum</Link>
            </div>
          </div>
        </div>
      </section>

      {/* Articles */}
      <section className="container py-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <CategoryFilter selected={selectedCategory} onSelect={setSelectedCategory} />
          {user && (
            <Link to="/articles/new">
              <Button size="sm" className="gap-2">
                <Plus className="h-4 w-4" /> New Article
              </Button>
            </Link>
          )}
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
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <BookOpen className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="font-heading text-xl mb-2">No articles yet</h3>
            <p className="text-muted-foreground mb-4">
              {user ? "Create your first article to get started." : "Sign in to start creating content."}
            </p>
            {user ? (
              <Link to="/articles/new">
                <Button className="gap-2"><Plus className="h-4 w-4" /> Create Article</Button>
              </Link>
            ) : (
              <Link to="/auth">
                <Button>Sign In</Button>
              </Link>
            )}
          </div>
        )}
      </section>
    </div>
  );
};

export default Index;

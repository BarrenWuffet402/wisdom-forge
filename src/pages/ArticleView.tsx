import { useParams, useNavigate, Link } from "react-router-dom";
import { useArticle, useArticles, useDeleteArticle } from "@/hooks/useArticles";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Edit, Trash2, Clock, Eye, ChevronLeft, ChevronRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { ArticleSidebar } from "@/components/articles/ArticleSidebar";
import { TableOfContents } from "@/components/articles/TableOfContents";
import { useMemo } from "react";

export default function ArticleView() {
  const { slug } = useParams<{ slug: string }>();
  const { data: article, isLoading } = useArticle(slug ?? "");
  const { data: allArticles } = useArticles();
  const deleteArticle = useDeleteArticle();
  const { user } = useAuth();
  const navigate = useNavigate();

  const canEdit = user && article && (user.id === article.author_id);

  // Get prev/next articles within the same category
  const { prev, next } = useMemo(() => {
    if (!article || !allArticles) return { prev: null, next: null };
    const sameCat = allArticles
      .filter((a) => a.category_id === article.category_id)
      .sort((a, b) => a.title.localeCompare(b.title));
    const idx = sameCat.findIndex((a) => a.id === article.id);
    return {
      prev: idx > 0 ? sameCat[idx - 1] : null,
      next: idx < sameCat.length - 1 ? sameCat[idx + 1] : null,
    };
  }, [article, allArticles]);

  const handleDelete = async () => {
    if (!article || !confirm("Are you sure you want to delete this article?")) return;
    try {
      await deleteArticle.mutateAsync(article.id);
      toast.success("Article deleted");
      navigate("/");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  if (isLoading) {
    return (
      <div className="container max-w-7xl py-8 flex gap-6">
        <Skeleton className="h-96 w-56 shrink-0" />
        <Skeleton className="h-96 flex-1" />
        <Skeleton className="h-64 w-56 shrink-0" />
      </div>
    );
  }

  if (!article) {
    return (
      <div className="container max-w-3xl py-16 text-center">
        <h2 className="font-heading text-2xl mb-2">Article not found</h2>
        <Link to="/"><Button variant="ghost">Go back</Button></Link>
      </div>
    );
  }

  return (
    <div className="container max-w-7xl py-8 animate-fade-in">
      <Button variant="ghost" className="mb-4 gap-2" onClick={() => navigate("/")}>
        <ArrowLeft className="h-4 w-4" /> Back
      </Button>

      <div className="flex gap-6 items-start">
        {/* Left sidebar - Categories & Articles */}
        <div className="hidden lg:block sticky top-20">
          <ArticleSidebar
            currentSlug={slug ?? ""}
            currentCategoryId={article.category_id}
          />
        </div>

        {/* Main content */}
        <article className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-3">
            {article.categories && (
              <Badge variant="secondary">{article.categories.name}</Badge>
            )}
            <Badge variant="outline">{article.status}</Badge>
          </div>

          <h1 className="font-heading text-3xl md:text-4xl mb-4">{article.title}</h1>

          <div className="flex items-center gap-4 text-sm text-muted-foreground mb-8 pb-6 border-b">
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {formatDistanceToNow(new Date(article.created_at), { addSuffix: true })}
            </span>
            <span className="flex items-center gap-1">
              <Eye className="h-3.5 w-3.5" />
              {article.view_count ?? 0} views
            </span>
            {article.author_profile?.display_name && (
              <span>by {article.author_profile.display_name}</span>
            )}
            {canEdit && (
              <div className="ml-auto flex gap-2">
                <Link to={`/articles/${article.slug}/edit`}>
                  <Button variant="outline" size="sm" className="gap-1">
                    <Edit className="h-3.5 w-3.5" /> Edit
                  </Button>
                </Link>
                <Button variant="outline" size="sm" className="gap-1 text-destructive hover:bg-destructive hover:text-destructive-foreground" onClick={handleDelete}>
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </Button>
              </div>
            )}
          </div>

          <div
            data-article-content
            className="prose prose-slate dark:prose-invert max-w-none leading-relaxed
              prose-headings:font-heading prose-headings:text-foreground
              prose-h1:text-2xl prose-h1:mt-10 prose-h1:mb-5
              prose-h2:text-xl prose-h2:mt-8 prose-h2:mb-4
              prose-h3:text-lg prose-h3:mt-6 prose-h3:mb-3
              prose-p:text-foreground/90 prose-p:my-4
              prose-a:text-primary prose-a:underline prose-a:decoration-primary/40 hover:prose-a:decoration-primary
              prose-strong:text-foreground prose-strong:font-semibold
              prose-ul:my-4 prose-ol:my-4 prose-li:my-1.5
              prose-blockquote:border-l-primary/50 prose-blockquote:text-muted-foreground prose-blockquote:not-italic
              prose-code:text-primary prose-code:bg-accent prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-sm prose-code:before:content-none prose-code:after:content-none
              prose-pre:bg-muted prose-pre:border prose-pre:border-border
              prose-hr:border-border"
            dangerouslySetInnerHTML={{ __html: article.content }}
          />

          {/* Previous / Next navigation */}
          {(prev || next) && (
            <div className="flex items-stretch gap-4 mt-12 pt-8 border-t border-border">
              {prev ? (
                <Link
                  to={`/articles/${prev.slug}`}
                  className="flex-1 group flex items-center gap-3 rounded-lg border border-border p-4 transition-colors hover:bg-accent"
                >
                  <ChevronLeft className="h-5 w-5 text-muted-foreground group-hover:text-foreground shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground mb-1">Previous</p>
                    <p className="text-sm font-medium text-foreground truncate">{prev.title}</p>
                  </div>
                </Link>
              ) : (
                <div className="flex-1" />
              )}
              {next ? (
                <Link
                  to={`/articles/${next.slug}`}
                  className="flex-1 group flex items-center justify-end gap-3 rounded-lg border border-border p-4 transition-colors hover:bg-accent text-right"
                >
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground mb-1">Next</p>
                    <p className="text-sm font-medium text-foreground truncate">{next.title}</p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-foreground shrink-0" />
                </Link>
              ) : (
                <div className="flex-1" />
              )}
            </div>
          )}
        </article>

        {/* Right sidebar - Table of Contents */}
        <div className="hidden lg:block sticky top-20">
          <TableOfContents content={article.content} />
        </div>
      </div>
    </div>
  );
}
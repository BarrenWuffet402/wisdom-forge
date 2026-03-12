import { useParams, useNavigate, Link } from "react-router-dom";
import { useArticle, useDeleteArticle } from "@/hooks/useArticles";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Edit, Trash2, Clock, Eye } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

export default function ArticleView() {
  const { slug } = useParams<{ slug: string }>();
  const { data: article, isLoading } = useArticle(slug ?? "");
  const deleteArticle = useDeleteArticle();
  const { user } = useAuth();
  const navigate = useNavigate();

  const canEdit = user && article && (user.id === article.author_id);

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
      <div className="container max-w-3xl py-8">
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-12 w-full mb-4" />
        <Skeleton className="h-96 w-full" />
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
    <div className="container max-w-3xl py-8 animate-fade-in">
      <Button variant="ghost" className="mb-4 gap-2" onClick={() => navigate("/")}>
        <ArrowLeft className="h-4 w-4" /> Back
      </Button>

      <article>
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
          className="prose prose-slate max-w-none leading-relaxed [&_a]:text-primary [&_a]:underline"
          dangerouslySetInnerHTML={{ __html: article.content }}
        />
      </article>
    </div>
  );
}

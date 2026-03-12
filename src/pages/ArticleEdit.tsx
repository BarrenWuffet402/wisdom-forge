import { useParams } from "react-router-dom";
import { useArticle } from "@/hooks/useArticles";
import { ArticleEditor } from "@/components/articles/ArticleEditor";
import { Skeleton } from "@/components/ui/skeleton";

export default function ArticleEdit() {
  const { slug } = useParams<{ slug: string }>();
  const { data: article, isLoading } = useArticle(slug ?? "");

  if (isLoading) return <div className="container max-w-3xl py-8"><Skeleton className="h-96" /></div>;
  if (!article) return <div className="container py-16 text-center">Article not found</div>;

  return <ArticleEditor article={article} />;
}

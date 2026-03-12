import { Link } from "react-router-dom";
import { Clock, Eye, Pin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { Article } from "@/hooks/useArticles";
import { formatDistanceToNow } from "date-fns";

interface ArticleCardProps {
  article: Article;
}

export function ArticleCard({ article }: ArticleCardProps) {
  return (
    <Link to={`/articles/${article.slug}`}>
      <Card className="group h-full transition-all hover:shadow-md hover:border-primary/30">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                {article.is_pinned && (
                  <Pin className="h-3 w-3 text-primary shrink-0" />
                )}
                {article.categories && (
                  <Badge variant="secondary" className="text-xs">
                    {article.categories.name}
                  </Badge>
                )}
              </div>
              <h3 className="font-heading text-lg leading-snug group-hover:text-primary transition-colors line-clamp-2">
                {article.title}
              </h3>
            </div>
          </div>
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
            <span className="flex items-center gap-1">
              <Eye className="h-3 w-3" />
              {article.view_count ?? 0}
            </span>
            {article.author_profile?.display_name && (
              <span>by {article.author_profile.display_name}</span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

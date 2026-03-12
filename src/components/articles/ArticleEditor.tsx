import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useCategories } from "@/hooks/useCategories";
import { useCreateArticle, useUpdateArticle, type Article } from "@/hooks/useArticles";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { z } from "zod";
import { Save, ArrowLeft, Eye } from "lucide-react";
import { RichTextEditor } from "./RichTextEditor";

const articleSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  content: z.string().trim().min(1, "Content is required").max(50000),
  excerpt: z.string().trim().max(500).optional(),
  slug: z.string().trim().min(1).max(200),
});

interface ArticleEditorProps {
  article?: Article;
}

function generateSlug(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .substring(0, 200);
}

export function ArticleEditor({ article }: ArticleEditorProps) {
  const [title, setTitle] = useState(article?.title ?? "");
  const [content, setContent] = useState(article?.content ?? "");
  const [excerpt, setExcerpt] = useState(article?.excerpt ?? "");
  const [slug, setSlug] = useState(article?.slug ?? "");
  const [categoryId, setCategoryId] = useState(article?.category_id ?? "");
  const [status, setStatus] = useState(article?.status ?? "published");
  const [showMeta, setShowMeta] = useState(false);

  const { data: categories } = useCategories();
  const createArticle = useCreateArticle();
  const updateArticle = useUpdateArticle();
  const { user } = useAuth();
  const navigate = useNavigate();

  const selectedCategory = categories?.find((c) => c.id === categoryId);

  useEffect(() => {
    if (!article) {
      setSlug(generateSlug(title));
    }
  }, [title, article]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = articleSchema.safeParse({ title, content, excerpt, slug });
    if (!parsed.success) {
      toast.error(parsed.error.errors[0].message);
      return;
    }

    try {
      if (article) {
        await updateArticle.mutateAsync({
          id: article.id,
          title,
          content,
          excerpt: excerpt || null,
          slug,
          category_id: categoryId || null,
          status,
        });
        toast.success("Article updated!");
      } else {
        await createArticle.mutateAsync({
          title,
          content,
          excerpt: excerpt || null,
          slug,
          category_id: categoryId || null,
          status,
          author_id: user?.id,
        });
        toast.success("Article created!");
      }
      navigate("/");
    } catch (err: any) {
      toast.error(err.message || "Failed to save article");
    }
  };

  return (
    <div className="container max-w-3xl py-8 animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <Button variant="ghost" className="gap-2" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1"
            onClick={() => setShowMeta(!showMeta)}
          >
            <Eye className="h-3.5 w-3.5" />
            {showMeta ? "Hide" : "Show"} Settings
          </Button>
          <Button
            type="submit"
            form="article-form"
            size="sm"
            className="gap-1"
            disabled={createArticle.isPending || updateArticle.isPending}
          >
            <Save className="h-3.5 w-3.5" />
            {article ? "Update" : "Publish"}
          </Button>
        </div>
      </div>

      <form id="article-form" onSubmit={handleSubmit}>
        {/* Category & status badges area */}
        <div className="flex items-center gap-2 mb-3">
          {selectedCategory && (
            <Badge variant="secondary">{selectedCategory.name}</Badge>
          )}
          <Badge variant="outline">{status}</Badge>
        </div>

        {/* Title — inline, styled like the view */}
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Article title..."
          maxLength={200}
          required
          className="border-none shadow-none p-0 h-auto font-heading text-3xl md:text-4xl mb-4 focus-visible:ring-0 placeholder:text-muted-foreground/40 bg-transparent"
        />

        {/* Excerpt — subtle inline field */}
        <Input
          value={excerpt}
          onChange={(e) => setExcerpt(e.target.value)}
          placeholder="Brief summary (optional)..."
          maxLength={500}
          className="border-none shadow-none p-0 h-auto text-sm text-muted-foreground mb-6 focus-visible:ring-0 placeholder:text-muted-foreground/30 bg-transparent"
        />

        {/* Meta divider — matches view layout */}
        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-8 pb-6 border-b">
          <span>by {article?.author_profile?.display_name ?? user?.email ?? "You"}</span>
        </div>

        {/* Collapsible settings panel */}
        {showMeta && (
          <div className="mb-8 p-4 rounded-lg border bg-muted/30 space-y-4 animate-fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="slug" className="text-xs text-muted-foreground">Slug</Label>
                <Input
                  id="slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="article-slug"
                  maxLength={200}
                  required
                  className="h-8 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Category</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger className="h-8 text-sm">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories?.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Status</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger className="h-8 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="published">Published</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        )}

        {/* Content — full-width textarea styled like prose */}
        <Textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write your article content here..."
          maxLength={50000}
          required
          className="border-none shadow-none p-0 min-h-[400px] resize-none focus-visible:ring-0 placeholder:text-muted-foreground/30 bg-transparent leading-relaxed text-base"
        />
      </form>
    </div>
  );
}

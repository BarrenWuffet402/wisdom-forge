import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCategories } from "@/hooks/useCategories";
import { useCreateArticle, useUpdateArticle, type Article } from "@/hooks/useArticles";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { z } from "zod";
import { Save, ArrowLeft } from "lucide-react";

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

  const { data: categories } = useCategories();
  const createArticle = useCreateArticle();
  const updateArticle = useUpdateArticle();
  const { user } = useAuth();
  const navigate = useNavigate();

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
    <div className="container max-w-3xl py-8">
      <Button variant="ghost" className="mb-4 gap-2" onClick={() => navigate(-1)}>
        <ArrowLeft className="h-4 w-4" /> Back
      </Button>
      <Card className="animate-fade-in">
        <CardHeader>
          <CardTitle className="font-heading text-2xl">
            {article ? "Edit Article" : "New Article"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Article title" maxLength={200} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="slug">Slug</Label>
              <Input id="slug" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="article-slug" maxLength={200} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="excerpt">Excerpt</Label>
              <Input id="excerpt" value={excerpt} onChange={(e) => setExcerpt(e.target.value)} placeholder="Brief summary..." maxLength={500} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent>
                    {categories?.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="published">Published</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="content">Content</Label>
              <Textarea id="content" value={content} onChange={(e) => setContent(e.target.value)} placeholder="Write your article content here..." className="min-h-[300px]" maxLength={50000} required />
            </div>
            <Button type="submit" className="gap-2" disabled={createArticle.isPending || updateArticle.isPending}>
              <Save className="h-4 w-4" />
              {article ? "Update" : "Publish"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

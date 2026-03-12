import { useState } from "react";
import { Link } from "react-router-dom";
import { useCommunityThreads, useCreateCommunityThread } from "@/hooks/useCommunityForum";
import { useCategories } from "@/hooks/useCategories";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { MessageSquare, Plus, Pin, Lock, Clock, Users, HelpCircle, MessageCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { z } from "zod";

const threadSchema = z.object({
  title: z.string().trim().min(5, "Title must be at least 5 characters").max(200),
  content: z.string().trim().min(10, "Please provide more detail (at least 10 characters)").max(10000),
});

export default function CommunityForumPage() {
  const { data: threads, isLoading } = useCommunityThreads();
  const { data: categories } = useCategories();
  const createThread = useCreateCommunityThread();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = threadSchema.safeParse({ title, content });
    if (!parsed.success) {
      toast.error(parsed.error.errors[0].message);
      return;
    }
    try {
      await createThread.mutateAsync({
        title,
        content,
        author_id: user?.id,
        category_id: categoryId || undefined,
      });
      toast.success("Question posted! Our team will respond soon.");
      setTitle("");
      setContent("");
      setCategoryId("");
      setOpen(false);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="container py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Users className="h-5 w-5 text-primary" />
            <span className="text-sm font-medium text-primary">Customer Community</span>
          </div>
          <h1 className="font-heading text-3xl mb-1">ice Community Forum</h1>
          <p className="text-muted-foreground">Ask questions, share tips, and get help from the ice community and support team</p>
        </div>
        {user ? (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2"><HelpCircle className="h-4 w-4" /> Ask a Question</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="font-heading">Ask the Community</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-2">
                  <Label>Topic</Label>
                  <Select value={categoryId} onValueChange={setCategoryId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a topic (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories?.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Your Question</Label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., How do I check my data usage?"
                    maxLength={200}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Details</Label>
                  <Textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Provide more details about your question..."
                    className="min-h-[120px]"
                    maxLength={10000}
                    required
                  />
                </div>
                <Button type="submit" disabled={createThread.isPending}>Post Question</Button>
              </form>
            </DialogContent>
          </Dialog>
        ) : (
          <Link to="/auth">
            <Button className="gap-2"><Plus className="h-4 w-4" /> Sign In to Ask</Button>
          </Link>
        )}
      </div>

      {/* Quick help banner */}
      <Card className="mt-6 mb-6 bg-accent/30 border-primary/20">
        <CardContent className="py-4 flex items-center gap-4">
          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <HelpCircle className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-sm font-medium">Looking for quick answers?</p>
            <p className="text-sm text-muted-foreground">
              Browse our <Link to="/help" className="text-primary underline">Help Center</Link> for guides on subscriptions, billing, and troubleshooting.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Threads */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
      ) : threads && threads.length > 0 ? (
        <div className="space-y-3">
          {threads.map((thread) => (
            <Link key={thread.id} to={`/community/${thread.id}`}>
              <Card className="group transition-all hover:shadow-md hover:border-primary/30">
                <CardContent className="flex items-start gap-4 py-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent">
                    <HelpCircle className="h-5 w-5 text-accent-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      {thread.is_pinned && <Pin className="h-3 w-3 text-primary" />}
                      {thread.is_locked && <Lock className="h-3 w-3 text-muted-foreground" />}
                      <h3 className="font-medium group-hover:text-primary transition-colors truncate">
                        {thread.title}
                      </h3>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-1 mb-1">{thread.content}</p>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDistanceToNow(new Date(thread.created_at), { addSuffix: true })}
                      </span>
                      {thread.author_profile?.display_name && <span>by {thread.author_profile.display_name}</span>}
                      {thread.categories && <Badge variant="secondary" className="text-xs">{thread.categories.name}</Badge>}
                      <span className="flex items-center gap-1">
                        <MessageCircle className="h-3 w-3" />
                        {thread.reply_count ?? 0} replies
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <MessageSquare className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="font-heading text-xl mb-2">No questions yet</h3>
          <p className="text-muted-foreground">Be the first to ask a question!</p>
        </div>
      )}
    </div>
  );
}

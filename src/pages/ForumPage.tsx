import { useState } from "react";
import { Link } from "react-router-dom";
import { useForumThreads, useCreateThread } from "@/hooks/useForumThreads";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { MessageSquare, Plus, Pin, Lock, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { z } from "zod";

const threadSchema = z.object({
  title: z.string().trim().min(1, "Title required").max(200),
  content: z.string().trim().min(1, "Content required").max(10000),
});

export default function ForumPage() {
  const { data: threads, isLoading } = useForumThreads();
  const createThread = useCreateThread();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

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
      });
      toast.success("Thread created!");
      setTitle("");
      setContent("");
      setOpen(false);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="container py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-heading text-3xl mb-1">ice Team Forum</h1>
          <p className="text-muted-foreground">Share knowledge, ask questions, and help each other deliver great customer service</p>
        </div>
        {user && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2"><Plus className="h-4 w-4" /> New Thread</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="font-heading">Start a Discussion</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What's your question?" maxLength={200} required />
                </div>
                <div className="space-y-2">
                  <Label>Details</Label>
                  <Textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Provide more context..." className="min-h-[120px]" maxLength={10000} required />
                </div>
                <Button type="submit" disabled={createThread.isPending}>Post Thread</Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
      ) : threads && threads.length > 0 ? (
        <div className="space-y-3">
          {threads.map((thread) => (
            <Link key={thread.id} to={`/forum/${thread.id}`}>
              <Card className="group transition-all hover:shadow-md hover:border-primary/30">
                <CardContent className="flex items-start gap-4 py-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent">
                    <MessageSquare className="h-5 w-5 text-accent-foreground" />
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
          <h3 className="font-heading text-xl mb-2">No discussions yet</h3>
          <p className="text-muted-foreground">
            {user ? "Start the first discussion!" : "Sign in to start a thread."}
          </p>
        </div>
      )}
    </div>
  );
}

import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useForumThread, useForumReplies, useCreateReply, type ForumReply } from "@/hooks/useForumThreads";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ArrowLeft, Clock, Send, CheckCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { z } from "zod";

const replySchema = z.object({
  content: z.string().trim().min(1, "Reply cannot be empty").max(10000),
});

export default function ForumThreadView() {
  const { id } = useParams<{ id: string }>();
  const { data: thread, isLoading: threadLoading } = useForumThread(id ?? "");
  const { data: replies, isLoading: repliesLoading } = useForumReplies(id ?? "");
  const createReply = useCreateReply();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [replyContent, setReplyContent] = useState("");

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = replySchema.safeParse({ content: replyContent });
    if (!parsed.success) {
      toast.error(parsed.error.errors[0].message);
      return;
    }
    try {
      await createReply.mutateAsync({
        thread_id: id!,
        content: replyContent,
        author_id: user?.id,
      });
      setReplyContent("");
      toast.success("Reply posted!");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  if (threadLoading) {
    return <div className="container max-w-3xl py-8"><Skeleton className="h-96" /></div>;
  }

  if (!thread) {
    return <div className="container py-16 text-center"><h2 className="font-heading text-2xl">Thread not found</h2></div>;
  }

  return (
    <div className="container max-w-3xl py-8 animate-fade-in">
      <Button variant="ghost" className="mb-4 gap-2" onClick={() => navigate("/forum")}>
        <ArrowLeft className="h-4 w-4" /> Back to Forum
      </Button>

      {/* Thread */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 mb-3">
            {thread.categories && <Badge variant="secondary">{thread.categories.name}</Badge>}
          </div>
          <h1 className="font-heading text-2xl md:text-3xl mb-4">{thread.title}</h1>
          <p className="whitespace-pre-wrap leading-relaxed mb-4">{thread.content}</p>
          <div className="flex items-center gap-3 text-sm text-muted-foreground border-t pt-4">
            <Avatar className="h-6 w-6">
              <AvatarFallback className="text-xs bg-primary text-primary-foreground">
                {thread.author_profile?.display_name?.[0]?.toUpperCase() ?? "?"}
              </AvatarFallback>
            </Avatar>
            <span>{thread.author_profile?.display_name ?? "Unknown"}</span>
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {formatDistanceToNow(new Date(thread.created_at), { addSuffix: true })}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Replies */}
      <h2 className="font-heading text-xl mb-4">
        {replies?.length ?? 0} {replies?.length === 1 ? "Reply" : "Replies"}
      </h2>

      {repliesLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => <Skeleton key={i} className="h-24" />)}
        </div>
      ) : (
        <div className="space-y-3 mb-8">
          {replies?.map((reply) => (
            <Card key={reply.id} className={reply.is_solution ? "border-primary/50 bg-accent/30" : ""}>
              <CardContent className="py-4">
                {reply.is_solution && (
                  <Badge className="mb-2 gap-1 bg-primary">
                    <CheckCircle className="h-3 w-3" /> Solution
                  </Badge>
                )}
                <p className="whitespace-pre-wrap leading-relaxed mb-3">{reply.content}</p>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <Avatar className="h-5 w-5">
                    <AvatarFallback className="text-[10px] bg-secondary">
                      {reply.author_profile?.display_name?.[0]?.toUpperCase() ?? "?"}
                    </AvatarFallback>
                  </Avatar>
                  <span>{reply.author_profile?.display_name ?? "Unknown"}</span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatDistanceToNow(new Date(reply.created_at), { addSuffix: true })}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Reply form */}
      {user && !thread.is_locked ? (
        <Card>
          <CardContent className="pt-6">
            <form onSubmit={handleReply} className="space-y-3">
              <Textarea
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                placeholder="Write a reply..."
                className="min-h-[100px]"
                maxLength={10000}
              />
              <Button type="submit" className="gap-2" disabled={createReply.isPending}>
                <Send className="h-4 w-4" /> Reply
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : !user ? (
        <p className="text-center text-muted-foreground">Sign in to reply to this thread.</p>
      ) : (
        <p className="text-center text-muted-foreground">This thread is locked.</p>
      )}
    </div>
  );
}

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";

export type ForumThread = Tables<"forum_threads"> & {
  author_profile?: Tables<"profiles"> | null;
  categories?: Tables<"categories"> | null;
  reply_count?: number;
};

export function useForumThreads() {
  return useQuery({
    queryKey: ["forum_threads"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("forum_threads")
        .select("*, categories(*), profiles!forum_threads_author_id_fkey(*)")
        .order("is_pinned", { ascending: false })
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return (data as ForumThread[]) ?? [];
    },
  });
}

export function useForumThread(id: string) {
  return useQuery({
    queryKey: ["forum_thread", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("forum_threads")
        .select("*, categories(*), profiles!forum_threads_author_id_fkey(*)")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data as ForumThread;
    },
    enabled: !!id,
  });
}

export function useForumReplies(threadId: string) {
  return useQuery({
    queryKey: ["forum_replies", threadId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("forum_replies")
        .select("*, profiles!forum_replies_author_id_fkey(*)")
        .eq("thread_id", threadId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!threadId,
  });
}

export function useCreateThread() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (thread: TablesInsert<"forum_threads">) => {
      const { data, error } = await supabase.from("forum_threads").insert(thread).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["forum_threads"] }),
  });
}

export function useCreateReply() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (reply: TablesInsert<"forum_replies">) => {
      const { data, error } = await supabase.from("forum_replies").insert(reply).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["forum_replies", variables.thread_id] });
      queryClient.invalidateQueries({ queryKey: ["forum_threads"] });
    },
  });
}

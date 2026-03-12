import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";

export type ForumThread = Tables<"forum_threads"> & {
  author_profile?: { display_name: string | null } | null;
  categories?: Tables<"categories"> | null;
};

export type ForumReply = Tables<"forum_replies"> & {
  author_profile?: { display_name: string | null } | null;
};

async function enrichWithProfiles<T extends { author_id: string | null }>(items: T[]): Promise<(T & { author_profile: { display_name: string | null } | null })[]> {
  const authorIds = [...new Set(items.map(i => i.author_id).filter(Boolean))] as string[];
  if (authorIds.length === 0) return items.map(i => ({ ...i, author_profile: null }));
  const { data: profiles } = await supabase.from("profiles").select("user_id, display_name").in("user_id", authorIds);
  const profileMap = new Map(profiles?.map(p => [p.user_id, p]) ?? []);
  return items.map(i => ({ ...i, author_profile: i.author_id ? profileMap.get(i.author_id) ?? null : null }));
}

export function useForumThreads() {
  return useQuery({
    queryKey: ["forum_threads"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("forum_threads")
        .select("*, categories(*)")
        .order("is_pinned", { ascending: false })
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return enrichWithProfiles(data ?? []) as Promise<ForumThread[]>;
    },
  });
}

export function useForumThread(id: string) {
  return useQuery({
    queryKey: ["forum_thread", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("forum_threads")
        .select("*, categories(*)")
        .eq("id", id)
        .single();
      if (error) throw error;
      const [enriched] = await enrichWithProfiles([data]);
      return enriched as ForumThread;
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
        .select("*")
        .eq("thread_id", threadId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return enrichWithProfiles(data ?? []) as Promise<ForumReply[]>;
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

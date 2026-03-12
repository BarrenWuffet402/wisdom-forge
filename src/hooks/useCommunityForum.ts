import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type CommunityThread = {
  id: string;
  title: string;
  content: string;
  author_id: string | null;
  category_id: string | null;
  is_pinned: boolean | null;
  is_locked: boolean | null;
  view_count: number | null;
  created_at: string;
  updated_at: string;
  author_profile?: { display_name: string | null } | null;
  categories?: { id: string; name: string; slug: string } | null;
  reply_count?: number;
};

export type CommunityReply = {
  id: string;
  thread_id: string;
  content: string;
  author_id: string | null;
  is_staff_reply: boolean | null;
  is_solution: boolean | null;
  created_at: string;
  updated_at: string;
  author_profile?: { display_name: string | null } | null;
};

async function enrichWithProfiles<T extends { author_id: string | null }>(items: T[]): Promise<(T & { author_profile: { display_name: string | null } | null })[]> {
  const authorIds = [...new Set(items.map(i => i.author_id).filter(Boolean))] as string[];
  if (authorIds.length === 0) return items.map(i => ({ ...i, author_profile: null }));
  const { data: profiles } = await supabase.from("profiles").select("user_id, display_name").in("user_id", authorIds);
  const profileMap = new Map(profiles?.map(p => [p.user_id, p]) ?? []);
  return items.map(i => ({ ...i, author_profile: i.author_id ? profileMap.get(i.author_id) ?? null : null }));
}

export function useCommunityThreads() {
  return useQuery({
    queryKey: ["community_threads"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("community_threads")
        .select("*, categories(*)")
        .order("is_pinned", { ascending: false })
        .order("updated_at", { ascending: false });
      if (error) throw error;
      
      // Get reply counts
      const threadIds = (data ?? []).map(t => t.id);
      const replyCounts = new Map<string, number>();
      if (threadIds.length > 0) {
        const { data: replies } = await supabase
          .from("community_replies")
          .select("thread_id")
          .in("thread_id", threadIds);
        replies?.forEach(r => {
          replyCounts.set(r.thread_id, (replyCounts.get(r.thread_id) ?? 0) + 1);
        });
      }
      
      const enriched = await enrichWithProfiles(data ?? []);
      return enriched.map(t => ({ ...t, reply_count: replyCounts.get(t.id) ?? 0 })) as CommunityThread[];
    },
  });
}

export function useCommunityThread(id: string) {
  return useQuery({
    queryKey: ["community_thread", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("community_threads")
        .select("*, categories(*)")
        .eq("id", id)
        .single();
      if (error) throw error;
      const [enriched] = await enrichWithProfiles([data]);
      return enriched as CommunityThread;
    },
    enabled: !!id,
  });
}

export function useCommunityReplies(threadId: string) {
  return useQuery({
    queryKey: ["community_replies", threadId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("community_replies")
        .select("*")
        .eq("thread_id", threadId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return enrichWithProfiles(data ?? []) as Promise<CommunityReply[]>;
    },
    enabled: !!threadId,
  });
}

export function useCreateCommunityThread() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (thread: { title: string; content: string; author_id?: string; category_id?: string }) => {
      const { data, error } = await supabase.from("community_threads").insert(thread).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["community_threads"] }),
  });
}

export function useCreateCommunityReply() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (reply: { thread_id: string; content: string; author_id?: string; is_staff_reply?: boolean }) => {
      const { data, error } = await supabase.from("community_replies").insert(reply).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["community_replies", variables.thread_id] });
      queryClient.invalidateQueries({ queryKey: ["community_threads"] });
    },
  });
}

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";

export type Article = Tables<"articles"> & {
  categories?: Tables<"categories"> | null;
  author_profile?: { display_name: string | null } | null;
};

async function enrichWithProfiles<T extends { author_id: string | null }>(items: T[]): Promise<(T & { author_profile: { display_name: string | null } | null })[]> {
  const authorIds = [...new Set(items.map(i => i.author_id).filter(Boolean))] as string[];
  if (authorIds.length === 0) return items.map(i => ({ ...i, author_profile: null }));
  
  const { data: profiles } = await supabase
    .from("profiles")
    .select("user_id, display_name")
    .in("user_id", authorIds);
  
  const profileMap = new Map(profiles?.map(p => [p.user_id, p]) ?? []);
  return items.map(i => ({
    ...i,
    author_profile: i.author_id ? profileMap.get(i.author_id) ?? null : null,
  }));
}

export function useArticles() {
  return useQuery({
    queryKey: ["articles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("articles")
        .select("*, categories(*)")
        .eq("status", "published")
        .order("is_pinned", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return enrichWithProfiles(data ?? []);
    },
  });
}

export function useArticle(slug: string) {
  return useQuery({
    queryKey: ["article", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("articles")
        .select("*, categories(*)")
        .eq("slug", slug)
        .single();
      if (error) throw error;
      const [enriched] = await enrichWithProfiles([data]);
      return enriched as Article;
    },
    enabled: !!slug,
  });
}

export function useCreateArticle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (article: TablesInsert<"articles">) => {
      const { data, error } = await supabase.from("articles").insert(article).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["articles"] }),
  });
}

export function useUpdateArticle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: TablesUpdate<"articles"> & { id: string }) => {
      const { data, error } = await supabase.from("articles").update(updates).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["articles"] }),
  });
}

export function useDeleteArticle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("articles").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["articles"] }),
  });
}

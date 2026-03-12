import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface TeamMember {
  id: string;
  full_name: string;
  job_title: string;
  department: string;
  expertise: string[];
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
  bio: string | null;
  is_public: boolean;
  sort_order: number;
}

export function useTeamMembers() {
  return useQuery({
    queryKey: ["team-members"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("team_members")
        .select("id, full_name, job_title, department, expertise, email, phone, avatar_url, bio, is_public, sort_order")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });

      if (error) throw error;
      return data as TeamMember[];
    },
  });
}

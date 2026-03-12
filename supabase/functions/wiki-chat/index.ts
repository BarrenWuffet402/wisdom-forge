import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, sources } = await req.json();
    const selectedSources: string[] = sources ?? ["help", "community"];

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const stripHtml = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

    let articleContext = "";
    let helpContext = "";
    let forumContext = "";
    let communityContext = "";

    const fetches: Promise<void>[] = [];

    // Internal Knowledge Base
    if (selectedSources.includes("articles")) {
      fetches.push(
        supabase
          .from("articles")
          .select("title, content, excerpt, slug, categories(name)")
          .eq("status", "published")
          .order("created_at", { ascending: false })
          .then(({ data, error }) => {
            if (error) { console.error("DB error (articles):", error); return; }
            articleContext = (data ?? [])
              .map((a: any) =>
                `[SOURCE: KB Article — "${a.title}" | slug: /articles/${a.slug}]\nCategory: ${a.categories?.name ?? "Uncategorized"}\n${a.excerpt ? `Summary: ${a.excerpt}\n` : ""}${stripHtml(a.content)}`
              )
              .join("\n\n---\n\n");
          })
      );
    }

    // Public Help Center (same articles table, but labeled differently)
    if (selectedSources.includes("help")) {
      fetches.push(
        supabase
          .from("articles")
          .select("title, content, excerpt, slug, categories(name)")
          .eq("status", "published")
          .order("created_at", { ascending: false })
          .then(({ data, error }) => {
            if (error) { console.error("DB error (help):", error); return; }
            helpContext = (data ?? [])
              .map((a: any) =>
                `[SOURCE: Help Center — "${a.title}" | slug: /articles/${a.slug}]\nCategory: ${a.categories?.name ?? "Uncategorized"}\n${a.excerpt ? `Summary: ${a.excerpt}\n` : ""}${stripHtml(a.content)}`
              )
              .join("\n\n---\n\n");
          })
      );
    }

    // Internal Team Forum
    if (selectedSources.includes("forum")) {
      fetches.push(
        supabase
          .from("forum_threads")
          .select("id, title, content, categories(name), forum_replies(content, is_solution)")
          .order("created_at", { ascending: false })
          .then(({ data, error }) => {
            if (error) { console.error("DB error (forum):", error); return; }
            forumContext = (data ?? [])
              .map((t: any) => {
                const replies = (t.forum_replies ?? [])
                  .map((r: any) => `${r.is_solution ? "[SOLUTION] " : ""}${r.content}`)
                  .join("\n\n");
                return `[SOURCE: Forum Thread — "${t.title}" | link: /forum/${t.id}]\nCategory: ${t.categories?.name ?? "General"}\n${t.content}\n\nReplies:\n${replies}`;
              })
              .join("\n\n---\n\n");
          })
      );
    }

    // Public Community
    if (selectedSources.includes("community")) {
      fetches.push(
        supabase
          .from("community_threads")
          .select("id, title, content, categories(name), community_replies(content, is_solution, is_staff_reply)")
          .order("created_at", { ascending: false })
          .then(({ data, error }) => {
            if (error) { console.error("DB error (community):", error); return; }
            communityContext = (data ?? [])
              .map((t: any) => {
                const replies = (t.community_replies ?? [])
                  .map((r: any) => `${r.is_solution ? "[SOLUTION] " : ""}${r.is_staff_reply ? "[STAFF] " : ""}${r.content}`)
                  .join("\n\n");
                return `[SOURCE: Community Thread — "${t.title}" | link: /community/${t.id}]\nCategory: ${t.categories?.name ?? "General"}\n${t.content}\n\nReplies:\n${replies}`;
              })
              .join("\n\n---\n\n");
          })
      );
    }

    await Promise.all(fetches);

    const contextSections: string[] = [];
    if (articleContext) contextSections.push(`--- INTERNAL KNOWLEDGE BASE ---\n${articleContext}\n--- END KB ---`);
    if (helpContext) contextSections.push(`--- HELP CENTER ARTICLES ---\n${helpContext}\n--- END HELP CENTER ---`);
    if (forumContext) contextSections.push(`--- INTERNAL FORUM THREADS ---\n${forumContext}\n--- END FORUM ---`);
    if (communityContext) contextSections.push(`--- COMMUNITY THREADS ---\n${communityContext}\n--- END COMMUNITY ---`);

    const includesWeb = selectedSources.includes("web");
    const hasLocalSources = contextSections.length > 0;

    let instructions: string;
    if (hasLocalSources && includesWeb) {
      instructions = `You are a helpful ice customer service assistant. Answer questions using BOTH the provided knowledge base content AND your general knowledge of the internet/web. Prioritize information from the knowledge base when available, but supplement with web knowledge when the local sources don't cover the topic.`;
    } else if (hasLocalSources) {
      instructions = `You are a helpful ice customer service assistant. You ONLY answer questions based on the provided knowledge base content below. If the answer is not found in the provided sources, politely say you don't have that information and suggest the user enable Web Search or contact support.`;
    } else if (includesWeb) {
      instructions = `You are a helpful ice customer service assistant. Answer questions using your general knowledge. Be helpful, accurate, and concise. If the question is specifically about ice internal processes, let the user know you don't have access to internal sources.`;
    } else {
      instructions = `You are a helpful ice customer service assistant. No sources are currently selected. Please ask the user to enable at least one source to get the best answers.`;
    }

    const sourceFormatting = `

Be concise, friendly, and professional. Use markdown formatting.

IMPORTANT: At the end of each response, add a "Sources" section listing which sources you referenced. Use markdown links so users can click through. Format each source as:
- 📄 [Article title](/articles/slug-from-source) — for KB or Help Center articles
- 💬 [Thread title](/forum/id-from-source) — for internal forum
- 🌐 [Community thread title](/community/id-from-source) — for community
- 🔍 Web knowledge — for answers from general knowledge

Use the slug or link path provided in each source's metadata. Only list sources you actually used.`;

    const systemPrompt = instructions + sourceFormatting + "\n\n" + contextSections.join("\n\n");

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [{ role: "system", content: systemPrompt }, ...messages],
          stream: true,
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded, please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI service error" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("wiki-chat error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

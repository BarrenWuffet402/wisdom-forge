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
    const { messages } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch articles and forum threads in parallel
    const [articlesRes, threadsRes] = await Promise.all([
      supabase
        .from("articles")
        .select("title, content, excerpt, slug, categories(name)")
        .eq("status", "published")
        .order("created_at", { ascending: false }),
      supabase
        .from("forum_threads")
        .select("id, title, content, categories(name), forum_replies(content, is_solution)")
        .order("created_at", { ascending: false }),
    ]);

    if (articlesRes.error) {
      console.error("DB error (articles):", articlesRes.error);
      throw new Error("Failed to fetch articles");
    }
    if (threadsRes.error) {
      console.error("DB error (threads):", threadsRes.error);
      throw new Error("Failed to fetch forum threads");
    }

    // Strip HTML tags for context
    const stripHtml = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

    // Build article context
    const articleContext = (articlesRes.data ?? [])
      .map(
        (a: any) =>
          `[SOURCE: Article — "${a.title}" | slug: /articles/${a.slug}]\nCategory: ${a.categories?.name ?? "Uncategorized"}\n${a.excerpt ? `Summary: ${a.excerpt}\n` : ""}${stripHtml(a.content)}`
      )
      .join("\n\n---\n\n");

    // Build forum context
    const forumContext = (threadsRes.data ?? [])
      .map((t: any) => {
        const replies = (t.forum_replies ?? [])
          .map((r: any) => `${r.is_solution ? "[SOLUTION] " : ""}${r.content}`)
          .join("\n\n");
        return `[SOURCE: Forum Thread — "${t.title}" | link: /forum/${t.id}]\nCategory: ${t.categories?.name ?? "General"}\n${t.content}\n\nReplies:\n${replies}`;
      })
      .join("\n\n---\n\n");

    const systemPrompt = `You are a helpful customer service knowledge assistant. You ONLY answer questions based on the knowledge base articles and forum threads provided below. If the answer is not found, politely say you don't have that information and suggest the user contact support or browse the knowledge base.

Be concise, friendly, and professional. Use markdown formatting.

IMPORTANT: At the end of each response, add a "Sources" section listing which articles or forum threads you referenced. Use markdown links so users can click through. Format each source as:
- 📄 [Article title](/articles/slug-from-source)
- 💬 [Thread title](/forum/id-from-source)

Use the slug or link path provided in each source's metadata. Only list sources you actually used in the answer.

--- KNOWLEDGE BASE ARTICLES ---
${articleContext}
--- END ARTICLES ---

--- FORUM THREADS ---
${forumContext}
--- END FORUM ---`;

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
          messages: [
            { role: "system", content: systemPrompt },
            ...messages,
          ],
          stream: true,
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded, please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add funds." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(
        JSON.stringify({ error: "AI service error" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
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

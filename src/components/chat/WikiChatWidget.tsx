import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { MessageCircle, X, Send, Loader2, Bot, User, ChevronDown, ChevronUp, BookOpen, MessageSquare, Users, Globe } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

type Msg = { role: "user" | "assistant"; content: string };

export type SourceKey = "articles" | "forum" | "help" | "community" | "web";

interface SourceOption {
  key: SourceKey;
  label: string;
  icon: typeof BookOpen;
  group: "internal" | "public" | "web";
}

const ALL_SOURCES: SourceOption[] = [
  { key: "articles", label: "Knowledge Base", icon: BookOpen, group: "internal" },
  { key: "forum", label: "Team Forum", icon: MessageSquare, group: "internal" },
  { key: "help", label: "Help Center", icon: BookOpen, group: "public" },
  { key: "community", label: "Community", icon: Users, group: "public" },
  { key: "web", label: "Web Search", icon: Globe, group: "web" },
];

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/wiki-chat`;

async function streamChat({
  messages,
  sources,
  onDelta,
  onDone,
}: {
  messages: Msg[];
  sources: SourceKey[];
  onDelta: (text: string) => void;
  onDone: () => void;
}) {
  const resp = await fetch(CHAT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify({ messages, sources }),
  });

  if (!resp.ok) {
    if (resp.status === 429) throw new Error("Rate limit exceeded. Please wait a moment.");
    if (resp.status === 402) throw new Error("AI credits exhausted.");
    throw new Error("Failed to get response");
  }
  if (!resp.body) throw new Error("No response body");

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let done = false;

  while (!done) {
    const { done: readerDone, value } = await reader.read();
    if (readerDone) break;
    buffer += decoder.decode(value, { stream: true });

    let newlineIdx: number;
    while ((newlineIdx = buffer.indexOf("\n")) !== -1) {
      let line = buffer.slice(0, newlineIdx);
      buffer = buffer.slice(newlineIdx + 1);
      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (line.startsWith(":") || line.trim() === "") continue;
      if (!line.startsWith("data: ")) continue;
      const jsonStr = line.slice(6).trim();
      if (jsonStr === "[DONE]") { done = true; break; }
      try {
        const parsed = JSON.parse(jsonStr);
        const content = parsed.choices?.[0]?.delta?.content as string | undefined;
        if (content) onDelta(content);
      } catch {
        buffer = line + "\n" + buffer;
        break;
      }
    }
  }

  if (buffer.trim()) {
    for (let raw of buffer.split("\n")) {
      if (!raw) continue;
      if (raw.endsWith("\r")) raw = raw.slice(0, -1);
      if (raw.startsWith(":") || raw.trim() === "") continue;
      if (!raw.startsWith("data: ")) continue;
      const jsonStr = raw.slice(6).trim();
      if (jsonStr === "[DONE]") continue;
      try {
        const parsed = JSON.parse(jsonStr);
        const content = parsed.choices?.[0]?.delta?.content as string | undefined;
        if (content) onDelta(content);
      } catch { /* ignore */ }
    }
  }

  onDone();
}

function getDefaults(isLoggedIn: boolean): Set<SourceKey> {
  const defaults = new Set<SourceKey>();
  // Public sources always checked by default
  defaults.add("help");
  defaults.add("community");
  // Internal sources checked by default for logged-in users
  if (isLoggedIn) {
    defaults.add("articles");
    defaults.add("forum");
  }
  // Web search NOT checked by default
  return defaults;
}

export function WikiChatWidget() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showSources, setShowSources] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const isLoggedIn = !!user;
  const availableSources = ALL_SOURCES.filter((s) => s.group !== "internal" || isLoggedIn);

  const [selectedSources, setSelectedSources] = useState<Set<SourceKey>>(() => getDefaults(isLoggedIn));

  useEffect(() => {
    setSelectedSources(getDefaults(!!user));
  }, [user]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const toggleSource = (key: SourceKey) => {
    setSelectedSources((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const send = async () => {
    const text = input.trim();
    if (!text || isLoading) return;
    if (selectedSources.size === 0) {
      toast.error("Please select at least one source.");
      return;
    }
    setInput("");

    const userMsg: Msg = { role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    let assistantSoFar = "";
    const upsertAssistant = (chunk: string) => {
      assistantSoFar += chunk;
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant") {
          return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantSoFar } : m));
        }
        return [...prev, { role: "assistant", content: assistantSoFar }];
      });
    };

    try {
      await streamChat({
        messages: [...messages, userMsg],
        sources: [...selectedSources],
        onDelta: upsertAssistant,
        onDone: () => setIsLoading(false),
      });
    } catch (e: any) {
      setIsLoading(false);
      toast.error(e.message || "Chat error");
    }
  };

  // Group sources for rendering
  const internalSources = availableSources.filter((s) => s.group === "internal");
  const publicSources = availableSources.filter((s) => s.group === "public");
  const webSources = availableSources.filter((s) => s.group === "web");

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-lg hover:shadow-xl transition-all hover:scale-105 flex items-center justify-center"
          aria-label="Open chat assistant"
        >
          <MessageCircle className="h-6 w-6" />
        </button>
      )}

      {open && (
        <div className="fixed bottom-6 right-6 z-50 w-[500px] max-w-[calc(100vw-2rem)] h-[720px] max-h-[calc(100vh-4rem)] rounded-2xl border bg-background shadow-2xl flex flex-col overflow-hidden animate-fade-in">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b bg-primary/5">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-primary" />
              <span className="font-heading font-semibold text-sm">ice Support Assistant</span>
            </div>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setOpen(false)}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Source selector */}
          <div className="border-b px-4">
            <button
              onClick={() => setShowSources(!showSources)}
              className="flex items-center justify-between w-full py-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <span className="font-medium">
                Sources ({selectedSources.size}/{availableSources.length})
              </span>
              {showSources ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>
            {showSources && (
              <div className="pb-3 space-y-2.5">
                {/* Internal section */}
                {internalSources.length > 0 && (
                  <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-2">
                    <span className="text-[10px] uppercase tracking-wider font-semibold text-amber-600 dark:text-amber-400 mb-1.5 block">Internal</span>
                    <div className="space-y-1.5">
                      {internalSources.map((src) => (
                        <label key={src.key} className="flex items-center gap-2 text-xs cursor-pointer hover:text-foreground transition-colors">
                          <Checkbox
                            checked={selectedSources.has(src.key)}
                            onCheckedChange={() => toggleSource(src.key)}
                            className="h-3.5 w-3.5"
                          />
                          <src.icon className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                          <span className={selectedSources.has(src.key) ? "text-foreground" : "text-muted-foreground"}>
                            {src.label}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* Public section */}
                <div className="rounded-lg border border-primary/20 bg-primary/5 p-2">
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-primary mb-1.5 block">Public</span>
                  <div className="space-y-1.5">
                    {publicSources.map((src) => (
                      <label key={src.key} className="flex items-center gap-2 text-xs cursor-pointer hover:text-foreground transition-colors">
                        <Checkbox
                          checked={selectedSources.has(src.key)}
                          onCheckedChange={() => toggleSource(src.key)}
                          className="h-3.5 w-3.5"
                        />
                        <src.icon className="h-3 w-3 text-primary" />
                        <span className={selectedSources.has(src.key) ? "text-foreground" : "text-muted-foreground"}>
                          {src.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Web section */}
                <div className="rounded-lg border border-muted-foreground/20 bg-muted/50 p-2">
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-1.5 block">External</span>
                  <div className="space-y-1.5">
                    {webSources.map((src) => (
                      <label key={src.key} className="flex items-center gap-2 text-xs cursor-pointer hover:text-foreground transition-colors">
                        <Checkbox
                          checked={selectedSources.has(src.key)}
                          onCheckedChange={() => toggleSource(src.key)}
                          className="h-3.5 w-3.5"
                        />
                        <src.icon className="h-3 w-3 text-muted-foreground" />
                        <span className={selectedSources.has(src.key) ? "text-foreground" : "text-muted-foreground"}>
                          {src.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <div className="text-center text-muted-foreground text-sm py-8 space-y-2">
                <Bot className="h-10 w-10 mx-auto text-primary/40" />
                <p className="font-medium">Hi! I'm the ice Assistant.</p>
                <p className="text-xs">Ask me anything — I'll search the sources you've selected.</p>
              </div>
            )}
            {messages.map((msg, i) => (
              <div key={i} className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                {msg.role === "assistant" && (
                  <div className="flex-shrink-0 h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center mt-1">
                    <Bot className="h-3.5 w-3.5 text-primary" />
                  </div>
                )}
                <div
                  className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-sm"
                      : "bg-muted rounded-bl-sm"
                  }`}
                >
                  {msg.role === "assistant" ? (
                    <div className="prose prose-sm prose-slate max-w-none [&>p]:my-1 [&>ul]:my-1 [&>ol]:my-1 [&>h2]:text-sm [&>h2]:mt-2 [&>h2]:mb-1 [&>h3]:text-sm [&>h3]:mt-2 [&>h3]:mb-1 [&_a]:text-primary [&_a]:underline [&_a]:cursor-pointer">
                      <ReactMarkdown
                        components={{
                          a: ({ href, children }) => (
                            <a
                              href={href}
                              onClick={(e) => {
                                if (href?.startsWith("/")) {
                                  e.preventDefault();
                                  navigate(href);
                                  setOpen(false);
                                }
                              }}
                            >
                              {children}
                            </a>
                          ),
                        }}
                      >
                        {msg.content}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    msg.content
                  )}
                </div>
                {msg.role === "user" && (
                  <div className="flex-shrink-0 h-6 w-6 rounded-full bg-primary flex items-center justify-center mt-1">
                    <User className="h-3.5 w-3.5 text-primary-foreground" />
                  </div>
                )}
              </div>
            ))}
            {isLoading && messages[messages.length - 1]?.role !== "assistant" && (
              <div className="flex gap-2">
                <div className="flex-shrink-0 h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
                  <Bot className="h-3.5 w-3.5 text-primary" />
                </div>
                <div className="bg-muted rounded-xl px-3 py-2">
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="border-t p-3">
            <form
              onSubmit={(e) => { e.preventDefault(); send(); }}
              className="flex gap-2"
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about ice products & support..."
                className="text-sm h-9"
                disabled={isLoading}
              />
              <Button type="submit" size="icon" className="h-9 w-9 flex-shrink-0" disabled={isLoading || !input.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

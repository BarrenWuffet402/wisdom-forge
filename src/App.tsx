import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import { AppLayout } from "@/components/layout/AppLayout";
import Index from "./pages/Index";
import AuthPage from "./pages/AuthPage";
import ArticleView from "./pages/ArticleView";
import ArticleNew from "./pages/ArticleNew";
import ArticleEdit from "./pages/ArticleEdit";
import ForumPage from "./pages/ForumPage";
import ForumThreadView from "./pages/ForumThreadView";
import CommunityForumPage from "./pages/CommunityForumPage";
import CommunityThreadView from "./pages/CommunityThreadView";
import PublicKnowledgeBase from "./pages/PublicKnowledgeBase";
import TeamPage from "./pages/TeamPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/articles/new" element={<ArticleNew />} />
              <Route path="/articles/:slug" element={<ArticleView />} />
              <Route path="/articles/:slug/edit" element={<ArticleEdit />} />
              <Route path="/forum" element={<ForumPage />} />
              <Route path="/forum/:id" element={<ForumThreadView />} />
              <Route path="/help" element={<PublicKnowledgeBase />} />
              <Route path="/community" element={<CommunityForumPage />} />
              <Route path="/community/:id" element={<CommunityThreadView />} />
              <Route path="/team" element={<TeamPage />} />
              <Route path="/contact" element={<TeamPage />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;

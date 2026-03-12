import { Outlet } from "react-router-dom";
import { AppHeader } from "./AppHeader";
import { WikiChatWidget } from "@/components/chat/WikiChatWidget";

export function AppLayout() {
  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main>
        <Outlet />
      </main>
      <WikiChatWidget />
    </div>
  );
}

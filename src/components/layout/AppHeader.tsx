import { Link, useLocation } from "react-router-dom";
import { BookOpen, MessageSquare, Search, LogIn, LogOut, User, Sparkles, Users, Contact, Headset } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/useAuth";
import { useState } from "react";

export function AppHeader() {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);

  const internalNav = [
    { label: "Knowledge Base", href: "/", icon: BookOpen },
    { label: "Team Forum", href: "/forum", icon: MessageSquare },
    { label: "Team Directory", href: "/team", icon: Contact },
  ];

  const communityNav = [
    { label: "Help Center", href: "/help", icon: BookOpen },
    { label: "Community", href: "/community", icon: Users },
    { label: "Contact Us", href: "/contact", icon: Headset },
  ];

  const isActive = (href: string) =>
    location.pathname === href ||
    (href !== "/" && location.pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-50 border-b bg-card/80 backdrop-blur-md">
      <div className="container flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link to={user ? "/" : "/community"} className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <Sparkles className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-heading text-xl font-bold tracking-tight">ice</span>
            <span className="text-xs text-muted-foreground font-medium ml-[-4px] mt-1">
              {user ? "CS Hub" : "Community"}
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {/* Internal section — staff only */}
            {user && (
              <>
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-semibold px-2">Internal</span>
                {internalNav.map((item) => (
                  <Link key={item.href} to={item.href}>
                    <Button
                      variant={isActive(item.href) ? "secondary" : "ghost"}
                      size="sm"
                      className="gap-2"
                    >
                      <item.icon className="h-4 w-4" />
                      {item.label}
                    </Button>
                  </Link>
                ))}
                <Separator orientation="vertical" className="mx-2 h-6" />
              </>
            )}

            {/* Community section — visible to all */}
            {user && (
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-semibold px-2">Public</span>
            )}
            {communityNav.map((item) => (
              <Link key={item.href} to={item.href}>
                <Button
                  variant={isActive(item.href) ? "secondary" : "ghost"}
                  size="sm"
                  className="gap-2"
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Button>
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {searchOpen ? (
            <Input
              placeholder="Search..."
              className="w-48 md:w-64"
              autoFocus
              onBlur={() => setSearchOpen(false)}
            />
          ) : (
            <Button variant="ghost" size="icon" onClick={() => setSearchOpen(true)}>
              <Search className="h-4 w-4" />
            </Button>
          )}
          {user ? (
            <div className="flex items-center gap-2">
              <Link to="/profile">
                <Button variant="ghost" size="icon">
                  <User className="h-4 w-4" />
                </Button>
              </Link>
              <Button variant="ghost" size="icon" onClick={signOut}>
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <Link to="/auth">
              <Button size="sm" className="gap-2">
                <LogIn className="h-4 w-4" />
                Sign In
              </Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

import { useAuth } from "@/hooks/useAuth";
import { useTeamMembers, TeamMember } from "@/hooks/useTeamMembers";
import { Mail, Phone, MessageSquare, Users, Building2, Sparkles, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { useState } from "react";

/* ─── Internal: Org Chart View ─── */
function OrgStructure({ members }: { members: TeamMember[] }) {
  const departments = members.reduce<Record<string, TeamMember[]>>((acc, m) => {
    (acc[m.department] ??= []).push(m);
    return acc;
  }, {});

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-heading text-3xl font-bold tracking-tight">Team Directory</h1>
        <p className="text-muted-foreground mt-1">
          Find the right person and reach out directly — by email, phone, or message.
        </p>
      </div>

      {Object.entries(departments).map(([dept, people]) => (
        <section key={dept} className="space-y-4">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-primary" />
            <h2 className="font-heading text-xl font-semibold">{dept}</h2>
            <Badge variant="secondary" className="ml-1">{people.length}</Badge>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {people.map((member) => (
              <MemberCard key={member.id} member={member} showAll />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/* ─── Public: Contact Page ─── */
function ContactPage({ members }: { members: TeamMember[] }) {
  const publicMembers = members.filter((m) => m.is_public);
  const [formData, setFormData] = useState({ name: "", email: "", message: "" });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      toast.error("Please fill in all fields");
      return;
    }
    toast.success("Message sent! We'll get back to you soon.");
    setFormData({ name: "", email: "", message: "" });
  };

  return (
    <div className="space-y-12">
      {/* Hero */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-1.5 text-sm font-medium text-accent-foreground">
          <Sparkles className="h-4 w-4" />
          We're here to help
        </div>
        <h1 className="font-heading text-4xl font-bold tracking-tight">Contact Customer Service</h1>
        <p className="text-muted-foreground max-w-xl mx-auto">
          Have a question or need assistance? Reach out to our friendly team — we're happy to help you.
        </p>
      </div>

      {/* Contact Form */}
      <Card className="max-w-xl mx-auto">
        <CardContent className="pt-6 space-y-4">
          <h3 className="font-heading text-lg font-semibold flex items-center gap-2">
            <Send className="h-4 w-4 text-primary" />
            Send us a message
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                placeholder="Your name"
                value={formData.name}
                onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
              />
              <Input
                type="email"
                placeholder="Your email"
                value={formData.email}
                onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <Textarea
              placeholder="How can we help you?"
              rows={4}
              value={formData.message}
              onChange={(e) => setFormData((p) => ({ ...p, message: e.target.value }))}
            />
            <Button type="submit" className="w-full gap-2">
              <Send className="h-4 w-4" />
              Send Message
            </Button>
          </form>
        </CardContent>
      </Card>

      <Separator />

      {/* Friendly Faces */}
      <div className="space-y-6">
        <div className="text-center">
          <h2 className="font-heading text-2xl font-bold">Meet Our Team</h2>
          <p className="text-muted-foreground mt-1">Friendly faces ready to assist you</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 max-w-4xl mx-auto">
          {publicMembers.map((member) => (
            <MemberCard key={member.id} member={member} showAll={false} />
          ))}
        </div>
      </div>

      {/* Quick Contact Info */}
      <Card className="max-w-xl mx-auto">
        <CardContent className="pt-6 space-y-3 text-center">
          <h3 className="font-heading text-lg font-semibold">Other ways to reach us</h3>
          <div className="flex flex-wrap justify-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Mail className="h-4 w-4 text-primary" /> support@ice.no
            </span>
            <span className="flex items-center gap-1.5">
              <Phone className="h-4 w-4 text-primary" /> +47 400 00 100
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/* ─── Shared Member Card ─── */
function MemberCard({ member, showAll }: { member: TeamMember; showAll: boolean }) {
  const initials = member.full_name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2);

  return (
    <Card className="group hover:shadow-md transition-shadow">
      <CardContent className="pt-6 space-y-3">
        <div className="flex items-start gap-3">
          {member.avatar_url ? (
            <img
              src={member.avatar_url}
              alt={member.full_name}
              className="h-12 w-12 rounded-full object-cover ring-2 ring-border"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary font-heading font-semibold text-sm ring-2 ring-border">
              {initials}
            </div>
          )}
          <div className="min-w-0">
            <h3 className="font-heading font-semibold leading-tight truncate">{member.full_name}</h3>
            <p className="text-sm text-muted-foreground truncate">{member.job_title}</p>
          </div>
        </div>

        {member.bio && (
          <p className="text-sm text-muted-foreground line-clamp-2">{member.bio}</p>
        )}

        {showAll && member.expertise.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {member.expertise.map((skill) => (
              <Badge key={skill} variant="outline" className="text-xs">
                {skill}
              </Badge>
            ))}
          </div>
        )}

        <div className="flex gap-2 pt-1">
          {member.email && (
            <Button variant="outline" size="sm" className="gap-1.5 text-xs" asChild>
              <a href={`mailto:${member.email}`}>
                <Mail className="h-3.5 w-3.5" /> Email
              </a>
            </Button>
          )}
          {showAll && member.phone && (
            <Button variant="outline" size="sm" className="gap-1.5 text-xs" asChild>
              <a href={`tel:${member.phone}`}>
                <Phone className="h-3.5 w-3.5" /> Call
              </a>
            </Button>
          )}
          <Button variant="ghost" size="sm" className="gap-1.5 text-xs ml-auto">
            <MessageSquare className="h-3.5 w-3.5" /> Message
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

/* ─── Loading Skeleton ─── */
function TeamSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-64" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-48 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

/* ─── Main Page ─── */
export default function TeamPage() {
  const { user } = useAuth();
  const { data: members, isLoading } = useTeamMembers();

  if (isLoading) return <div className="container py-8"><TeamSkeleton /></div>;

  const teamMembers = members ?? [];

  return (
    <div className="container max-w-5xl py-8">
      {user ? (
        <OrgStructure members={teamMembers} />
      ) : (
        <ContactPage members={teamMembers} />
      )}
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { DemoNotice, PageHeader, Panel } from "@/components/app/primitives";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { readDemoSession, updateDemoSession } from "@/lib/mock-auth";

export const Route = createFileRoute("/_shell/profile")({
  head: () => ({
    meta: [
      { title: "Profile — Lumen BI" },
      { name: "description", content: "Manage your name, business details and password." },
      { property: "og:title", content: "Profile — Lumen BI" },
      { property: "og:description", content: "Your account and business information." },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const session = readDemoSession();
  const [form, setForm] = useState({
    fullName: session.fullName,
    email: session.email,
    businessName: session.businessName,
  });

  const initials = form.fullName
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

  return (
    <>
      <PageHeader
        eyebrow="Account"
        title="Profile"
        description="Your details as they appear across the workspace."
      />

      <Panel title="Your details">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar className="size-16">
            <AvatarFallback className="bg-primary/15 text-lg font-semibold text-primary">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="text-base font-semibold text-foreground">{form.fullName}</p>
            <p className="text-sm text-muted-foreground">{form.businessName}</p>
            <Badge variant="outline" className="mt-2 capitalize">
              {session.role}
            </Badge>
          </div>
        </div>

        <form
          className="mt-6 grid gap-4 md:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            updateDemoSession(form);
            toast.success("Profile updated");
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="fullName">Full name</Label>
            <Input
              id="fullName"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="businessName">Business name</Label>
            <Input
              id="businessName"
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
            />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="md:col-span-2">
            <Button type="submit">Save changes</Button>
          </div>
        </form>
      </Panel>

      <Panel title="Password" description="Choose a strong, unique password">
        <form
          className="grid gap-4 md:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            toast.success("Password updated");
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="current">Current password</Label>
            <Input id="current" type="password" autoComplete="current-password" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new">New password</Label>
            <Input id="new" type="password" autoComplete="new-password" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirm">Confirm password</Label>
            <Input id="confirm" type="password" autoComplete="new-password" />
          </div>
          <div className="md:col-span-3">
            <Button type="submit" variant="outline">
              Update password
            </Button>
          </div>
        </form>
        <DemoNotice className="mt-4">
          Changes are kept in this browser only until the account service is connected.
        </DemoNotice>
      </Panel>
    </>
  );
}

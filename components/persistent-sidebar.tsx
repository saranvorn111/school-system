"use client";

import { useState, type ReactNode } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { api } from "@/lib/api/client";

/**
 * Sidebar provider that remembers whether the sidebar is expanded or collapsed.
 * The server reads the saved value (an httpOnly cookie) and passes it in as
 * `defaultOpen`; every change is sent back through /api/preferences.
 */
export function PersistentSidebarProvider({ defaultOpen, children }: { defaultOpen: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <SidebarProvider
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        api("/api/preferences", { method: "POST", body: { sidebar: next } }).catch(() => {});
      }}
    >
      {children}
    </SidebarProvider>
  );
}

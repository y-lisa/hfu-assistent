"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { BookOpen, Bot, ChevronLeft, ChevronRight, Info, MessageSquare, Moon, Plus, Sun, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { useActiveChat } from "@/contexts/active-chat-context";
import { useTheme } from "@/components/theme-provider";
import type { ChatSession } from "@/lib/chat-types";

import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import { KnowledgePanel } from "@/components/knowledge/knowledge-panel";
import { cn, tealOutlinePillClass } from "@/lib/utils";

/** Expanded: sits in sidebar header — blends with panel (no pill chrome). */
const sidebarCollapseInHeaderClass = cn(
  "inline-flex size-9 shrink-0 items-center justify-center rounded-full",
  "border-0 bg-transparent shadow-none",
  "text-sidebar-accent-foreground",
  "transition-colors duration-150",
  "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-focus)] focus-visible:ring-offset-0"
);

/** Collapsed: floating expand control — same teal pill chrome as welcome suggestions. */
const sidebarExpandWhenCollapsedClass = cn(
  "inline-flex size-9 shrink-0 items-center justify-center rounded-full",
  tealOutlinePillClass
);

function SidebarCollapseButton() {
  const { toggleSidebar } = useSidebar();
  return (
    <button
      type="button"
      onClick={toggleSidebar}
      aria-label="Skjul sidepanel"
      className={sidebarCollapseInHeaderClass}
    >
      <ChevronRight className="size-4 shrink-0" strokeWidth={2} aria-hidden />
    </button>
  );
}

/**
 * When the sidebar is hidden, show expand control top-left.
 * Mobile uses `openMobile` (sheet); desktop uses `open` (offcanvas). Context `state` only
 * reflects `open`, so we must not rely on `state === "collapsed"` on mobile.
 */
function SidebarExpandWhenCollapsed() {
  const { toggleSidebar, isMobile, openMobile, open } = useSidebar();
  const isSidebarCollapsed = isMobile ? !openMobile : !open;
  if (!isSidebarCollapsed) return null;
  return (
    <button
      type="button"
      onClick={toggleSidebar}
      aria-label="Vis sidepanel"
      className={cn(sidebarExpandWhenCollapsedClass, "fixed left-4 top-4 z-[100]")}
    >
      <ChevronLeft className="size-4 shrink-0" strokeWidth={2} aria-hidden />
    </button>
  );
}

export function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { chatsSorted, activeChatId, newChat, openChat, deleteChat } = useActiveChat();
  const { theme, toggleTheme } = useTheme();
  const [deleteTarget, setDeleteTarget] = useState<ChatSession | null>(null);

  /** Chat UI only mounts on `/`; other routes (e.g. `/om`) must navigate home to show messages. */
  function ensureChatRoute() {
    if (pathname !== "/") router.push("/");
  }

  function handleNewChat() {
    newChat();
    ensureChatRoute();
  }

  function handleOpenChat(id: string) {
    openChat(id);
    ensureChatRoute();
  }

  const handleConfirmDelete = () => {
    if (deleteTarget) {
      deleteChat(deleteTarget.id);
      toast.success("Samtalen ble slettet.");
      setDeleteTarget(null);
    }
  };

  return (
    <>
    <Sidebar collapsible="offcanvas">
      {/* Brand header */}
      <SidebarHeader>
        <div className="flex items-center gap-2 px-2 py-1">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4 text-brand-800 dark:text-brand-200" />
            </div>
            <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
              <p className="text-sm font-semibold text-brand-800 dark:text-brand-100 leading-tight truncate">
                HFU Assistent
              </p>
              <p className="text-xs text-brand-400">Hjelper deg</p>
            </div>
          </div>
          <SidebarCollapseButton />
        </div>
      </SidebarHeader>

      <SidebarContent>
        {/* New conversation */}
        <SidebarGroup className="pt-3 pb-1">
          <SidebarGroupContent>
            <Button
              onClick={handleNewChat}
              className="w-full gap-2 group-data-[collapsible=icon]:w-8 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:justify-center"
            >
              <Plus className="w-4 h-4 flex-shrink-0" />
              <span className="group-data-[collapsible=icon]:hidden">Ny samtale</span>
            </Button>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        {chatsSorted.length > 0 && (
          <SidebarGroup>
            <SidebarGroupLabel className="uppercase text-brand-300">Nylige samtaler</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {chatsSorted.map((chat) => (
                  <SidebarMenuItem key={chat.id} className="group/item">
                    <SidebarMenuButton
                      isActive={activeChatId === chat.id}
                      tooltip={chat.title}
                      onClick={() => handleOpenChat(chat.id)}
                      className="pr-8"
                    >
                      <MessageSquare className="w-4 h-4 shrink-0" />
                      <span className="min-w-0 truncate">{chat.title}</span>
                    </SidebarMenuButton>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setDeleteTarget(chat); }}
                      aria-label={`Slett ${chat.title}`}
                      className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-md text-sidebar-foreground/40 opacity-0 transition-all duration-150 hover:bg-[--color-error-bg] hover:text-[--color-error-text] focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[--color-border-focus] group-hover/item:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      {/* Footer — dark mode toggle, knowledge sources + settings */}
      <SidebarFooter>
        <SidebarSeparator className="bg-white/15" />
        <SidebarMenu>
          <SidebarMenuItem>
            <div className="flex items-center gap-3 px-2 py-1.5 text-sidebar-foreground/80">
              {theme === "dark" ? (
                <Moon className="w-4 h-4 shrink-0" />
              ) : (
                <Sun className="w-4 h-4 shrink-0" />
              )}
              <span className="flex-1 text-sm group-data-[collapsible=icon]:hidden">
                {theme === "dark" ? "Mørkt modus" : "Lyst modus"}
              </span>
              <Switch
                checked={theme === "dark"}
                onCheckedChange={toggleTheme}
                aria-label="Bytt mellom lyst og mørkt modus"
                className="group-data-[collapsible=icon]:hidden data-[state=checked]:bg-brand-400 data-[state=unchecked]:bg-brand-500"
              />
            </div>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <KnowledgePanel>
              <SidebarMenuButton
                tooltip="Kunnskapsbase"
                className="text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-accent"
              >
                <BookOpen className="w-4 h-4" />
                <span>Kunnskapsbase</span>
              </SidebarMenuButton>
            </KnowledgePanel>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              isActive={pathname === "/om"}
              tooltip="Om HFU Assistent"
              className="text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-accent cursor-default"
            >
              <Link href="/om">
                <Info className="w-4 h-4" />
                <span>Om HFU Assistent</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>

    <SidebarExpandWhenCollapsed />

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Slette samtale?</AlertDialogTitle>
            <AlertDialogDescription>
              Er du sikker på at du vil slette{" "}
              {deleteTarget ? (
                <span className="font-medium text-foreground">«{deleteTarget.title}»</span>
              ) : (
                "denne samtalen"
              )}
              ? Dette kan ikke angres.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Avbryt</AlertDialogCancel>
            <Button type="button" variant="destructive" onClick={handleConfirmDelete}>
              Slett
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

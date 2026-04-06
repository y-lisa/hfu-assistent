import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/sidebar";
import { ActiveChatProvider } from "@/contexts/active-chat-context";

export default function ChatLayout({ children }: { children: React.ReactNode }) {
  return (
    <ActiveChatProvider>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset className="h-screen overflow-hidden">
          {children}
        </SidebarInset>
      </SidebarProvider>
    </ActiveChatProvider>
  );
}

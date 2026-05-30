import { useState, useEffect } from "react";
import { useLocation, Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Search,
  Library,
  Settings,
  Moon,
  Sun,
  Folder,
  Plus,
  Share2,
  MessageSquare,
  MessageSquarePlus,
  Pin,
  Trash2,
  Zap,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useTheme } from "@/hooks/useTheme";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCollections } from "@/stores/collectionsStore";
import { useChatHistory } from "@/stores/chatHistoryStore";
import { useAuth } from "@/contexts/AuthContext";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  SidebarFooter,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useDroppable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { copyShareLink } from "@/services/shareService";
import { useSubscription } from "@/stores/subscriptionStore";

function DroppableSubButton({ id, children }: { id: string; children: React.ReactNode }) {
  const { isOver, setNodeRef } = useDroppable({
    id: `col-${id}`,
  });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "rounded-md transition-colors",
        isOver ? "bg-primary/20 scale-[1.02] shadow-sm" : ""
      )}
    >
      {children}
    </div>
  );
}

const navItems = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Research", url: "/research", icon: Search },
  { title: "Library", url: "/library", icon: Library },
  { title: "Settings", url: "/settings", icon: Settings },
];

function formatRelativeTime(timestamp: any): string {
  if (!timestamp) return "";
  // Handle Firestore Timestamp
  const date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMs / 3600000);
  const diffDay = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function AppSidebar() {
  const { theme, toggleTheme } = useTheme();
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { collections, addCollection } = useCollections();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { plan, fetchStatus } = useSubscription();
  const [hasCheckedSubscription, setHasCheckedSubscription] = useState(false);

  const {
    sessions,
    activeSessionId,
    fetchSessions,
    setActiveSession,
    deleteSession,
  } = useChatHistory();

  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");

  // Fetch chat sessions on mount
  useEffect(() => {
    if (user?.id) {
      fetchSessions(user.id);
    }
  }, [user?.id, fetchSessions]);

  useEffect(() => {
    const loadSubscription = async () => {
      if (!user?.id) {
        setHasCheckedSubscription(false);
        return;
      }

      await fetchStatus(user.id);
      setHasCheckedSubscription(true);
    };

    void loadSubscription();
  }, [user?.id, fetchStatus]);

  const handleCreate = () => {
    if (newName.trim()) {
      addCollection("local-user", newName.trim());
      setNewName("");
      setShowCreate(false);
      toast.success("Collection created");
    }
  };

  const handleNewChat = () => {
    setActiveSession(null);
    navigate("/research");
  };

  const handleOpenChat = (sessionId: string) => {
    setActiveSession(sessionId);
    navigate(`/research?chat=${sessionId}`);
  };

  const handleDeleteChat = async (e: React.MouseEvent, sessionId: string) => {
    e.stopPropagation();
    e.preventDefault();
    if (user?.id) {
      await deleteSession(user.id, sessionId);
      toast.success("Chat deleted");
    }
  };

  // Split sessions into pinned and recent
  const pinnedSessions = sessions.filter((s) => s.pinned);
  const recentSessions = sessions.filter((s) => !s.pinned).slice(0, 10);

  const handleShare = async () => {
    try {
      await copyShareLink();
      toast.success("Share link copied to clipboard");
    } catch (error) {
      toast.error("Unable to copy share link");
    }
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="p-4">
        <Link to="/" className="flex items-center gap-2.5 overflow-hidden">
          <img
            src="/ReuptakeAIlogo.svg"
            alt="ReuptakeAI logo"
            className="h-8 w-8 shrink-0"
          />
          {!collapsed && (
            <span className="text-base font-bold tracking-tight text-sidebar-foreground">
              ReuptakeAI
            </span>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild tooltip={item.title}>
                    <NavLink
                      to={item.url}
                      end={item.url === "/"}
                      className="hover:bg-sidebar-accent"
                      activeClassName="bg-sidebar-accent text-sidebar-primary font-medium"
                    >
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                    </NavLink>
                  </SidebarMenuButton>

                  {/* Past Chats under Research */}
                  {item.title === "Research" && !collapsed && (
                    <SidebarMenuSub>
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton
                          onClick={handleNewChat}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <MessageSquarePlus className="h-3.5 w-3.5" />
                          <span>New Chat</span>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>

                      {/* Pinned chats */}
                      {pinnedSessions.map((session) => (
                        <SidebarMenuSubItem key={session.id}>
                          <SidebarMenuSubButton
                            onClick={() => handleOpenChat(session.id)}
                            className={cn(
                              "flex items-center gap-2 py-1.5 group/chat",
                              activeSessionId === session.id && "bg-sidebar-accent text-sidebar-primary font-medium"
                            )}
                          >
                            <Pin className="h-3 w-3 shrink-0 text-amber-500" />
                            <span className="truncate flex-1 text-xs">{session.title}</span>
                            <button
                              onClick={(e) => handleDeleteChat(e, session.id)}
                              className="opacity-0 group-hover/chat:opacity-100 transition-opacity"
                            >
                              <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                            </button>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      ))}

                      {/* Recent chats */}
                      {recentSessions.map((session) => (
                        <SidebarMenuSubItem key={session.id}>
                          <SidebarMenuSubButton
                            onClick={() => handleOpenChat(session.id)}
                            className={cn(
                              "flex items-center gap-2 py-1.5 group/chat",
                              activeSessionId === session.id && "bg-sidebar-accent text-sidebar-primary font-medium"
                            )}
                          >
                            <MessageSquare className="h-3 w-3 shrink-0 text-muted-foreground" />
                            <span className="truncate flex-1 text-xs">{session.title}</span>
                            <button
                              onClick={(e) => handleDeleteChat(e, session.id)}
                              className="opacity-0 group-hover/chat:opacity-100 transition-opacity"
                            >
                              <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                            </button>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      ))}

                      {sessions.length === 0 && (
                        <SidebarMenuSubItem>
                          <div className="px-3 py-2 text-[10px] text-muted-foreground/60 italic">
                            No past chats yet
                          </div>
                        </SidebarMenuSubItem>
                      )}
                    </SidebarMenuSub>
                  )}

                  {item.title === "Library" && !collapsed && (
                    <SidebarMenuSub>
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton onClick={() => setShowCreate(true)} className="text-muted-foreground hover:text-foreground">
                          <Plus className="h-3.5 w-3.5" />
                          <span>New Collection</span>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                      {collections.map((col) => (
                        <SidebarMenuSubItem key={col.id}>
                          <DroppableSubButton id={col.id}>
                            <SidebarMenuSubButton asChild>
                              <Link
                                to={`/library?tab=${col.id}`}
                                className="flex items-center gap-2 py-1.5"
                              >
                                <Folder className="h-3.5 w-3.5" style={{ color: `hsl(${col.color})` }} />
                                <span className="truncate">{col.name}</span>
                              </Link>
                            </SidebarMenuSubButton>
                          </DroppableSubButton>
                        </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSub>
                  )}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-3 space-y-1">
        {hasCheckedSubscription && plan === "free" && (
          <Button
            variant="default"
            size={collapsed ? "icon" : "sm"}
            onClick={() => navigate("/pricing")}
            className="w-full justify-start gap-2"
          >
            <Zap className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Upgrade</span>}
          </Button>
        )}
        <Button
          variant="ghost"
          size={collapsed ? "icon" : "sm"}
          onClick={handleShare}
          className="w-full justify-start gap-2 text-sidebar-foreground hover:bg-sidebar-accent"
        >
          <Share2 className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Share</span>}
        </Button>
        <Button
          variant="ghost"
          size={collapsed ? "icon" : "sm"}
          onClick={toggleTheme}
          className="w-full justify-start gap-2 text-sidebar-foreground hover:bg-sidebar-accent"
        >
          {theme === "light" ? <Moon className="h-4 w-4 shrink-0" /> : <Sun className="h-4 w-4 shrink-0" />}
          {!collapsed && <span>{theme === "light" ? "Dark mode" : "Light mode"}</span>}
        </Button>
      </SidebarFooter>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Collection</DialogTitle>
          </DialogHeader>
          <Input
            placeholder="Collection name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCreate()}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Sidebar>
  );
}

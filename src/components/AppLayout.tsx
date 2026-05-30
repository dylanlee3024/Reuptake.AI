import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { SidebarProvider, SidebarTrigger, SidebarFooter, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Settings, LogOut, User } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import {
  DndContext,
  DragEndEvent,
  useSensor,
  useSensors,
  PointerSensor,
  KeyboardSensor
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useCollections } from "@/stores/collectionsStore";
import { useSearchStore } from "@/stores/searchStore";
import { toast } from "sonner";
import { useTheme } from "@/hooks/useTheme";

const routeNames: Record<string, string> = {
  "/": "Dashboard",
  "/research": "Research",
  "/library": "Library",
  "/settings": "Settings",
};

export function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const pageName = routeNames[location.pathname] || "Page";
  const { user, signOut } = useAuth();
  const { addArticleToCollection, collections, fetchCollections } = useCollections();
  const { results } = useSearchStore();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    if (user?.id) {
      fetchCollections(user.id);
    }
  }, [user?.id, fetchCollections]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && over.id.toString().startsWith("col-")) {
      const collectionId = over.id.toString().replace("col-", "");
      const collection = collections.find(c => c.id === collectionId);

      // articleIds can be a single ID or an array of IDs (for multi-select)
      const data = active.data.current;
      if (!data) return;

      const articleIds = (data.articleIds as string[]) || [];
      const articlesToAdd = results.filter(a => articleIds.includes(a.id));

      if (articlesToAdd.length > 0 && collection && user?.id) {
        articlesToAdd.forEach(article => {
          if (user.id) {
            addArticleToCollection(user.id, collectionId, article);
          }
        });

        toast.success(`Added ${articlesToAdd.length} article${articlesToAdd.length > 1 ? 's' : ''} to ${collection.name}`);
      }
    }
  };

  return (
    <SidebarProvider>
      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="flex min-h-screen w-full">
          <AppSidebar />
          <div className="flex flex-1 flex-col overflow-hidden">
            <header className="flex h-14 shrink-0 items-center gap-3 border-b bg-background px-4">
              <SidebarTrigger />
              <Separator orientation="vertical" className="h-5" />
              <Breadcrumb>
                <BreadcrumbList>
                  <BreadcrumbItem>
                    <BreadcrumbPage className="font-medium">{pageName}</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
              <div className="ml-auto">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="rounded-full outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                      <Avatar className="h-8 w-8 cursor-pointer">
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                          {user?.initials ?? "DR"}
                        </AvatarFallback>
                      </Avatar>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel className="font-normal">
                      <div className="flex flex-col space-y-1">
                        <p className="text-sm font-medium leading-none">{user?.displayName ?? "Guest"}</p>
                        <p className="text-xs leading-none text-muted-foreground">{user?.email ?? ""}</p>
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />

                    <DropdownMenuItem onClick={() => navigate("/settings")} className="cursor-pointer">
                      <Settings className="mr-2 h-4 w-4" />
                      Settings
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleSignOut} className="cursor-pointer text-destructive focus:text-destructive">
                      <LogOut className="mr-2 h-4 w-4" />
                      Sign out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </header>
            <main className="flex-1 overflow-auto">
              <Outlet />
            </main>
          </div>
        </div>
      </DndContext>
    </SidebarProvider>
  );
}

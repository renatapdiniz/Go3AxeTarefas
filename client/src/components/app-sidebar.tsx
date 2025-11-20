import { useState } from "react";
import { Home, Building2, Users, BarChart3, UserCog, Edit, LogOut } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { UserProfileModal } from "@/components/user-profile-modal";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { User } from "@shared/schema";
import logo from "@assets/logo go3axe (1)_1763423161784.png";

const menuItems = [
  {
    title: "Minhas Tarefas",
    url: "/",
    icon: Home,
  },
  {
    title: "Tarefas da Equipe",
    url: "/team-tasks",
    icon: Users,
  },
  {
    title: "Dashboard",
    url: "/dashboard",
    icon: BarChart3,
    adminOnly: true,
  },
  {
    title: "Empresas",
    url: "/companies",
    icon: Building2,
  },
  {
    title: "Usuários",
    url: "/users",
    icon: UserCog,
    adminOnly: true,
  },
];

interface AppSidebarProps {
  userId?: string;
  user?: User;
  isAdmin?: boolean;
}

export function AppSidebar({ userId, user, isAdmin }: AppSidebarProps) {
  const [location, setLocation] = useLocation();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { state } = useSidebar();
  const { toast } = useToast();

  // Query for pending users count (only for admins)
  const { data: pendingCount } = useQuery<{ count: number }>({
    queryKey: ["/api/users/pending/count"],
    enabled: isAdmin,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const getInitials = (user: User) => {
    if (user.firstName && user.lastName) {
      return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
    }
    return user.id.substring(0, 2).toUpperCase();
  };

  const getDisplayName = (user: User) => {
    if (user.firstName && user.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    return "Configurar Perfil";
  };

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      
      // Call logout endpoint (apiRequest throws on error)
      await apiRequest("POST", "/api/logout", {});
      
      // Clear all React Query cache
      queryClient.clear();
      
      // Show success message
      toast({
        title: "Logout realizado",
        description: "Você foi desconectado com sucesso.",
      });
      
      // Redirect to Landing Page
      window.location.assign("/");
    } catch (error) {
      console.error("Logout error:", error);
      toast({
        title: "Erro ao sair",
        description: "Ocorreu um erro ao fazer logout. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <Sidebar>
      <SidebarHeader className="p-6 border-b border-sidebar-border">
        <div className="flex justify-center">
          <img 
            src={logo} 
            alt="Go3Axe - Soluções Comerciais" 
            className={(state === "collapsed" || state === "mobile") ? "h-8 w-auto" : "h-12 w-auto"}
            data-testid={(state === "collapsed" || state === "mobile") ? "img-logo-icon" : "img-logo-full"}
          />
        </div>
        
        {user && (
          <div className="mt-4 p-3 rounded-md bg-sidebar-accent hover-elevate active-elevate-2">
            <div className="flex items-start gap-3">
              <Avatar className="h-10 w-10">
                <AvatarImage src={user.avatar || undefined} alt={getDisplayName(user)} />
                <AvatarFallback>{getInitials(user)}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-sidebar-foreground truncate">
                  {getDisplayName(user)}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant={user.role === "admin" ? "default" : "secondary"} className="text-xs">
                    {user.role === "admin" ? "Admin" : "Membro"}
                  </Badge>
                </div>
              </div>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setIsProfileOpen(true)}
                className="h-8 w-8 shrink-0"
                data-testid="button-edit-profile"
              >
                <Edit className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems
                .filter((item) => !item.adminOnly || isAdmin)
                .map((item) => {
                  const showBadge = item.url === "/users" && pendingCount && pendingCount.count > 0;
                  
                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        isActive={location === item.url}
                        data-testid={`link-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                      >
                        <Link href={item.url}>
                          <item.icon className="w-5 h-5" />
                          <span className="flex-1">{item.title}</span>
                          {showBadge && (
                            <Badge 
                              variant="default" 
                              className="ml-auto"
                              data-testid="badge-pending-users-count"
                            >
                              {pendingCount.count}
                            </Badge>
                          )}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-sidebar-border">
        <Button
          variant="outline"
          className="w-full justify-start gap-2 hover-elevate active-elevate-2"
          onClick={handleLogout}
          disabled={isLoggingOut}
          data-testid="button-logout"
        >
          <LogOut className="w-5 h-5" />
          <span>{isLoggingOut ? "Saindo..." : "Sair"}</span>
        </Button>
      </SidebarFooter>

      {user && (
        <UserProfileModal
          user={user}
          open={isProfileOpen}
          onOpenChange={setIsProfileOpen}
        />
      )}
    </Sidebar>
  );
}

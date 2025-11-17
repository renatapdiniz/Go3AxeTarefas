import { useState } from "react";
import { Home, Building2, Users, BarChart3, UserCog, Edit } from "lucide-react";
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
  useSidebar,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { UserProfileModal } from "@/components/user-profile-modal";
import { useAuth } from "@/hooks/use-auth";
import type { User } from "@shared/schema";
import iconLogo from "@assets/Design sem nome (1)_1763421703150.png";
import fullLogo from "@assets/logo go3axe_1763421703152.jpg";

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
}

export function AppSidebar({ userId }: AppSidebarProps) {
  const [location] = useLocation();
  const { user, isAdmin } = useAuth();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const { state } = useSidebar();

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

  return (
    <Sidebar>
      <SidebarHeader className="p-6 border-b border-sidebar-border">
        {state === "collapsed" || state === "mobile" ? (
          <div className="flex justify-center">
            <img 
              src={iconLogo} 
              alt="Go3Axe" 
              className="w-10 h-10"
              data-testid="img-logo-icon"
            />
          </div>
        ) : (
          <div className="flex justify-center">
            <img 
              src={fullLogo} 
              alt="Go3Axe - Soluções Comerciais" 
              className="h-12 w-auto"
              data-testid="img-logo-full"
            />
          </div>
        )}
        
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

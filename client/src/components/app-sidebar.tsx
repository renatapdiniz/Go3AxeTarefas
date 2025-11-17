import { Home, Building2, Users, BarChart3 } from "lucide-react";
import { Link, useLocation } from "wouter";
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
} from "@/components/ui/sidebar";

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
  },
  {
    title: "Empresas",
    url: "/companies",
    icon: Building2,
  },
];

interface AppSidebarProps {
  userId?: string;
}

export function AppSidebar({ userId }: AppSidebarProps) {
  const [location] = useLocation();

  return (
    <Sidebar>
      <SidebarHeader className="p-6 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-md bg-primary flex items-center justify-center">
            <span className="text-xl font-bold text-primary-foreground">G3</span>
          </div>
          <div>
            <h2 className="text-lg font-bold text-sidebar-foreground">Go3Axe</h2>
            <p className="text-xs text-muted-foreground">Task Manager</p>
          </div>
        </div>
        {userId && (
          <div className="mt-4 p-3 rounded-md bg-sidebar-accent">
            <p className="text-xs text-muted-foreground mb-1">User ID</p>
            <p className="text-xs font-mono text-primary break-all" data-testid="text-user-id">
              {userId}
            </p>
          </div>
        )}
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={location === item.url}
                    data-testid={`link-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <Link href={item.url}>
                      <item.icon className="w-5 h-5" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

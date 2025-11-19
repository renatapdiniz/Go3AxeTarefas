import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { GlobalSearch } from "@/components/global-search";
import { NotificationsBell } from "@/components/notifications-bell";
import { useAuth } from "@/hooks/use-auth";
import Landing from "@/pages/landing";
import Login from "@/pages/login";
import Register from "@/pages/register";
import ForgotPassword from "@/pages/forgot-password";
import ResetPassword from "@/pages/reset-password";
import PendingApproval from "@/pages/pending-approval";
import Rejected from "@/pages/rejected";
import MyTasks from "@/pages/my-tasks";
import TeamTasks from "@/pages/team-tasks";
import Dashboard from "@/pages/dashboard";
import Companies from "@/pages/companies";
import UsersManagement from "@/pages/users-management";
import NotFound from "@/pages/not-found";

import type { User } from "@shared/schema";

interface AuthenticatedRouterProps {
  currentUser?: User;
}

function AuthenticatedRouter({ currentUser }: AuthenticatedRouterProps) {
  return (
    <Switch>
      <Route path="/my-tasks" component={MyTasks} />
      <Route path="/team-tasks" component={TeamTasks} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/companies" component={Companies} />
      <Route path="/users">
        <UsersManagement currentUser={currentUser} />
      </Route>
      <Route path="/">
        <Redirect to="/my-tasks" />
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function PublicRouter() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/forgot-password" component={ForgotPassword} />
      <Route path="/reset-password/:token" component={ResetPassword} />
      <Route>
        <Redirect to="/" />
      </Route>
    </Switch>
  );
}

interface AuthenticatedAppProps {
  userId?: string;
  user?: User;
  isAdmin?: boolean;
}

function AuthenticatedApp({ userId, user, isAdmin }: AuthenticatedAppProps) {
  const style = {
    "--sidebar-width": "20rem",
    "--sidebar-width-icon": "4rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar userId={userId} user={user} isAdmin={isAdmin} />
        <div className="flex flex-col flex-1 min-w-0">
          <header className="flex items-center justify-between gap-4 p-4 border-b border-border bg-background sticky top-0 z-10">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <div className="flex-1 max-w-md">
              <GlobalSearch />
            </div>
            <NotificationsBell />
          </header>
          <main className="flex-1 overflow-hidden bg-background">
            <AuthenticatedRouter currentUser={user} />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function AppContent() {
  const { isLoading, isAuthenticated, isPending, isRejected, isApproved, userId, user, isAdmin } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg text-muted-foreground">Carregando...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <PublicRouter />;
  }

  if (isPending) {
    return <PendingApproval user={user} />;
  }

  if (isRejected) {
    return <Rejected user={user} />;
  }

  if (isApproved) {
    return <AuthenticatedApp userId={userId} user={user} isAdmin={isAdmin} />;
  }

  return <PublicRouter />;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppContent />
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

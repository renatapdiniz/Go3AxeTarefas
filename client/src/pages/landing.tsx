import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Users, BarChart3 } from "lucide-react";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-4xl space-y-8">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold tracking-tight">
            Go3Axe Task Manager
          </h1>
          <p className="text-xl text-muted-foreground">
            Professional multi-user task management for your team
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CheckCircle className="w-10 h-10 mb-2 text-primary" />
              <CardTitle>Task Management</CardTitle>
              <CardDescription>
                Create, assign, and track tasks across your entire team
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <Users className="w-10 h-10 mb-2 text-primary" />
              <CardTitle>Team Collaboration</CardTitle>
              <CardDescription>
                Work together with real-time updates and notifications
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <BarChart3 className="w-10 h-10 mb-2 text-primary" />
              <CardTitle>Analytics Dashboard</CardTitle>
              <CardDescription>
                Track progress with detailed metrics and reports
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        <Card className="w-full max-w-md mx-auto">
          <CardHeader className="text-center">
            <CardTitle>Get Started</CardTitle>
            <CardDescription>
              Sign in with your preferred method to access the task manager
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button 
              onClick={handleLogin} 
              className="w-full" 
              size="lg"
              data-testid="button-login"
            >
              Sign In with Replit Auth
            </Button>
            <p className="text-sm text-center text-muted-foreground">
              New users will need admin approval before accessing the system
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

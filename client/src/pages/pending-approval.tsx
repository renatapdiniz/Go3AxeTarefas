import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Clock, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

export default function PendingApproval() {
  const { user } = useAuth();

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <Clock className="w-16 h-16 text-primary" />
          </div>
          <CardTitle className="text-2xl">Awaiting Admin Approval</CardTitle>
          <CardDescription>
            Your account is currently pending approval
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Thank you for registering with Go3Axe Task Manager. Your account has been created successfully.
            </p>
            <p className="text-sm text-muted-foreground">
              An administrator needs to approve your access before you can start using the system. You will be notified once your account is approved.
            </p>
            {user?.email && (
              <div className="mt-4 p-3 bg-muted rounded-md">
                <p className="text-sm font-medium">Registered Email</p>
                <p className="text-sm text-muted-foreground" data-testid="text-user-email">
                  {user.email}
                </p>
              </div>
            )}
          </div>
          <Button 
            onClick={handleLogout} 
            variant="outline" 
            className="w-full"
            data-testid="button-logout"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Sign Out
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

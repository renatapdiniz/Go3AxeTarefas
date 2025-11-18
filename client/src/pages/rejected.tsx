import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { XCircle, LogOut } from "lucide-react";
import type { User } from "@shared/schema";

interface RejectedProps {
  user?: User;
}

export default function Rejected({ user }: RejectedProps) {

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <XCircle className="w-16 h-16 text-destructive" />
          </div>
          <CardTitle className="text-2xl">Acesso Negado</CardTitle>
          <CardDescription>
            Sua solicitação de acesso foi recusada
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Infelizmente, seu acesso ao Go3Axe Task Manager foi recusado por um administrador.
            </p>
            <p className="text-sm text-muted-foreground">
              Entre em contato com seu administrador se você acredita que isso é um erro.
            </p>
            {user?.email && (
              <div className="mt-4 p-3 bg-muted rounded-md">
                <p className="text-sm font-medium">Seu Email</p>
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
            Sair
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

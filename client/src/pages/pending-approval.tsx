import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Clock, LogOut } from "lucide-react";
import type { User } from "@shared/schema";

interface PendingApprovalProps {
  user?: User;
}

export default function PendingApproval({ user }: PendingApprovalProps) {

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
          <CardTitle className="text-2xl">Aguardando Aprovação do Admin</CardTitle>
          <CardDescription>
            Sua conta está aguardando aprovação
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              Obrigado por se registrar no Go3Axe Task Manager. Sua conta foi criada com sucesso.
            </p>
            <p className="text-sm text-muted-foreground">
              Um administrador precisa aprovar seu acesso antes que você possa começar a usar o sistema. Você será notificado assim que sua conta for aprovada.
            </p>
            {user?.email && (
              <div className="mt-4 p-3 bg-muted rounded-md">
                <p className="text-sm font-medium">Email Registrado</p>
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

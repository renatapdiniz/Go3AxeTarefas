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
            Gerenciamento profissional de tarefas multi-usuário para sua equipe
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CheckCircle className="w-10 h-10 mb-2 text-primary" />
              <CardTitle>Gerenciamento de Tarefas</CardTitle>
              <CardDescription>
                Crie, atribua e acompanhe tarefas em toda sua equipe
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <Users className="w-10 h-10 mb-2 text-primary" />
              <CardTitle>Colaboração em Equipe</CardTitle>
              <CardDescription>
                Trabalhe junto com atualizações em tempo real e notificações
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <BarChart3 className="w-10 h-10 mb-2 text-primary" />
              <CardTitle>Dashboard Analytics</CardTitle>
              <CardDescription>
                Acompanhe o progresso com métricas e relatórios detalhados
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        <Card className="w-full max-w-md mx-auto">
          <CardHeader className="text-center">
            <CardTitle>Começar</CardTitle>
            <CardDescription>
              Entre com seu método preferido para acessar o gerenciador de tarefas
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button 
              onClick={handleLogin} 
              className="w-full" 
              size="lg"
              data-testid="button-login"
            >
              Entrar com Replit Auth
            </Button>
            <p className="text-sm text-center text-muted-foreground">
              Novos usuários precisam de aprovação do admin antes de acessar o sistema
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

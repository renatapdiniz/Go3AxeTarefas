import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Users, BarChart3, LogIn, UserPlus } from "lucide-react";
import fullLogo from "@assets/logo go3axe_1763421703152.jpg";

export default function Landing() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-4xl space-y-8">
        <div className="text-center space-y-4">
          <div className="flex justify-center mb-6">
            <img 
              src={fullLogo} 
              alt="Go3Axe - Soluções Comerciais" 
              className="h-20 md:h-24 w-auto"
              data-testid="img-logo"
            />
          </div>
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
              Acesse sua conta ou crie uma nova para começar
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link href="/login">
              <Button 
                className="w-full" 
                size="lg"
                data-testid="button-login"
              >
                <LogIn className="w-4 h-4 mr-2" />
                Entrar
              </Button>
            </Link>
            <Link href="/register">
              <Button 
                variant="outline"
                className="w-full" 
                size="lg"
                data-testid="button-register"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Cadastrar-se
              </Button>
            </Link>
            <p className="text-sm text-center text-muted-foreground pt-2">
              O primeiro usuário torna-se admin automaticamente. Demais usuários precisam de aprovação.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

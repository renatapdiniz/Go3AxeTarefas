import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "wouter";
import { Mail, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import logo from "@assets/logo go3axe (1)_1763423161784.png";

const forgotPasswordSchema = z.object({
  email: z.string().email("Email inválido"),
});

type ForgotPasswordForm = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPassword() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [resetLink, setResetLink] = useState<string | null>(null);

  const form = useForm<ForgotPasswordForm>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  const onSubmit = async (data: ForgotPasswordForm) => {
    setIsLoading(true);
    try {
      const res = await apiRequest("POST", "/api/forgot-password", data);
      const result = await res.json();
      
      setEmailSent(true);
      
      // In development, show the reset link
      if (result.resetLink) {
        setResetLink(result.resetLink);
      }
      
      toast({
        title: "Email enviado!",
        description: result.message,
      });
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Ocorreu um erro ao processar sua solicitação",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (emailSent) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center">
                <Mail className="w-8 h-8 text-emerald-500" />
              </div>
            </div>
            <CardTitle className="text-2xl">Email Enviado</CardTitle>
            <CardDescription>
              Verifique sua caixa de entrada e siga as instruções para redefinir sua senha
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {resetLink && (
              <div className="p-4 rounded-lg bg-muted text-sm">
                <p className="font-medium text-foreground mb-2">🔧 Modo Desenvolvimento</p>
                <p className="text-muted-foreground mb-2">Link de redefinição:</p>
                <a 
                  href={resetLink} 
                  className="text-emerald-500 hover:underline break-all"
                  data-testid="link-reset-password"
                >
                  {resetLink}
                </a>
              </div>
            )}
            <div className="text-center text-sm text-muted-foreground">
              <p className="mb-1">Não recebeu o email?</p>
              <button
                type="button"
                className="text-emerald-500 hover:text-emerald-600 hover:underline cursor-pointer"
                onClick={() => {
                  setEmailSent(false);
                  form.reset();
                  setResetLink(null);
                }}
                data-testid="button-resend"
              >
                Enviar novamente
              </button>
            </div>
            <Link href="/login" data-testid="link-back-to-login">
              <Button variant="outline" className="w-full gap-2">
                <ArrowLeft className="w-4 h-4" />
                Voltar para Login
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <img 
              src={logo} 
              alt="Go3Axe - Soluções Comerciais" 
              className="h-16 w-auto"
              data-testid="img-logo"
            />
          </div>
          <CardTitle className="text-2xl">Esqueci minha senha</CardTitle>
          <CardDescription>
            Digite seu email e enviaremos um link para redefinir sua senha
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="seu@email.com"
                        data-testid="input-email"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
                data-testid="button-submit"
              >
                <Mail className="w-4 h-4 mr-2" />
                {isLoading ? "Enviando..." : "Enviar link de redefinição"}
              </Button>
            </form>
          </Form>
          <div className="mt-4 text-center text-sm text-muted-foreground">
            Lembrou sua senha?{" "}
            <Link href="/login" data-testid="link-login">
              <span className="text-emerald-500 hover:underline cursor-pointer">
                Entrar
              </span>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

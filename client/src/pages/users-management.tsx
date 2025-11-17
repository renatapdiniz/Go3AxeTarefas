import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Shield, User as UserIcon, Clock, CheckCircle, XCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import type { User } from "@shared/schema";

export default function UsersManagement() {
  const { toast } = useToast();
  const { user: currentUser } = useAuth();

  const { data: users = [], isLoading } = useQuery<User[]>({
    queryKey: ["/api/users"],
  });

  const { data: pendingUsers = [], isLoading: isLoadingPending } = useQuery<User[]>({
    queryKey: ["/api/users/pending"],
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: "admin" | "member" }) =>
      apiRequest("PUT", `/api/users/${userId}/role`, { role }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({
        title: "Sucesso",
        description: "Permissão do usuário atualizada com sucesso!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro",
        description: error.message || "Falha ao atualizar permissão do usuário.",
        variant: "destructive",
      });
    },
  });

  const approveUserMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: "admin" | "member" }) =>
      apiRequest("POST", `/api/users/${userId}/approve`, { role }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users/pending"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({
        title: "Sucesso",
        description: "Usuário aprovado com sucesso!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro",
        description: error.message || "Falha ao aprovar usuário.",
        variant: "destructive",
      });
    },
  });

  const rejectUserMutation = useMutation({
    mutationFn: (userId: string) =>
      apiRequest("POST", `/api/users/${userId}/reject`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users/pending"] });
      toast({
        title: "Sucesso",
        description: "Usuário rejeitado.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro",
        description: error.message || "Falha ao rejeitar usuário.",
        variant: "destructive",
      });
    },
  });

  const handleRoleChange = (userId: string, role: "admin" | "member") => {
    updateRoleMutation.mutate({ userId, role });
  };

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
    return `Usuário ${user.id.substring(0, 8)}...`;
  };

  // Check if current user is admin
  const isAdmin = currentUser?.role === "admin";

  if (!isAdmin) {
    return (
      <div className="h-full flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-destructive" />
              Acesso Negado
            </CardTitle>
            <CardDescription>
              Você não tem permissão para acessar esta página.
              Apenas administradores podem gerenciar usuários.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto">
      <div className="container max-w-7xl mx-auto p-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Gerenciamento de Usuários</h1>
          <p className="text-muted-foreground mt-1">
            Gerencie permissões e visualize todos os usuários do sistema
          </p>
        </div>

        {/* Pending Users Section */}
        {!isLoadingPending && pendingUsers.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              <h2 className="text-2xl font-bold text-foreground">
                Aguardando Aprovação
                <Badge variant="secondary" className="ml-2">
                  {pendingUsers.length}
                </Badge>
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {pendingUsers.map((user) => (
                <Card key={user.id} data-testid={`pending-user-card-${user.id}`} className="border-primary/50">
                  <CardHeader>
                    <div className="flex items-start gap-4">
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={user.profileImageUrl || undefined} alt={getDisplayName(user)} />
                        <AvatarFallback>{getInitials(user)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-lg truncate">
                          {getDisplayName(user)}
                        </CardTitle>
                        {user.email && (
                          <CardDescription className="truncate" data-testid={`pending-user-email-${user.id}`}>
                            {user.email}
                          </CardDescription>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Aprovar como:</label>
                      <div className="flex gap-2">
                        <Button
                          onClick={() => approveUserMutation.mutate({ userId: user.id, role: "member" })}
                          disabled={approveUserMutation.isPending || rejectUserMutation.isPending}
                          variant="outline"
                          className="flex-1"
                          data-testid={`button-approve-member-${user.id}`}
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Membro
                        </Button>
                        <Button
                          onClick={() => approveUserMutation.mutate({ userId: user.id, role: "admin" })}
                          disabled={approveUserMutation.isPending || rejectUserMutation.isPending}
                          variant="default"
                          className="flex-1"
                          data-testid={`button-approve-admin-${user.id}`}
                        >
                          <Shield className="w-4 h-4 mr-2" />
                          Admin
                        </Button>
                      </div>
                    </div>
                    <Button
                      onClick={() => rejectUserMutation.mutate(user.id)}
                      disabled={approveUserMutation.isPending || rejectUserMutation.isPending}
                      variant="destructive"
                      className="w-full"
                      data-testid={`button-reject-${user.id}`}
                    >
                      <XCircle className="w-4 h-4 mr-2" />
                      Rejeitar
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Approved Users Section */}
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-foreground">Usuários Aprovados</h2>
          
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-40 rounded-lg" />
            ))}
          </div>
        ) : users.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <UserIcon className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">
                Nenhum usuário encontrado
              </h3>
              <p className="text-muted-foreground">
                Não há usuários cadastrados no sistema
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {users.map((user) => (
              <Card key={user.id} data-testid={`user-card-${user.id}`}>
                <CardHeader>
                  <div className="flex items-start gap-4">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={user.avatar || undefined} alt={getDisplayName(user)} />
                      <AvatarFallback>{getInitials(user)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-lg truncate">
                        {getDisplayName(user)}
                      </CardTitle>
                      <CardDescription className="truncate">
                        {user.id.substring(0, 16)}...
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Permissão:</span>
                    <Badge variant={user.role === "admin" ? "default" : "secondary"}>
                      {user.role === "admin" ? "Admin" : "Membro"}
                    </Badge>
                  </div>

                  {user.id !== currentUser?.id && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Alterar Permissão</label>
                      <Select
                        value={user.role}
                        onValueChange={(value: "admin" | "member") => handleRoleChange(user.id, value)}
                        disabled={updateRoleMutation.isPending}
                      >
                        <SelectTrigger data-testid={`select-role-${user.id}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="member">Membro</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {user.id === currentUser?.id && (
                    <p className="text-sm text-muted-foreground italic">
                      Você não pode alterar sua própria permissão
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
        </div>
      </div>
    </div>
  );
}

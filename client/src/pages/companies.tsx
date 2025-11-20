import { useState } from "react";
import { Plus } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CompanyCard } from "@/components/company-card";
import { CompanyModal } from "@/components/company-modal";
import { DeleteConfirmDialog } from "@/components/delete-confirm-dialog";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/hooks/use-websocket";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Company, InsertCompany } from "@shared/schema";

export default function Companies() {
  useWebSocket();
  const { toast } = useToast();
  const { userId } = useAuth();
  const [isCompanyModalOpen, setIsCompanyModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<Company | undefined>();
  const [companyToDelete, setCompanyToDelete] = useState<Company | undefined>();

  const { data: companies = [], isLoading } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
    enabled: !!userId,
  });

  const createCompanyMutation = useMutation({
    mutationFn: async (data: InsertCompany) => {
      const res = await apiRequest("POST", "/api/companies", data);
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || errorData.message || "Erro desconhecido");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      setIsCompanyModalOpen(false);
      toast({
        title: "Sucesso",
        description: "Empresa criada com sucesso!",
      });
    },
    onError: (error: any) => {
      console.error("❌ Erro ao criar empresa:", error);
      toast({
        title: "Erro ao criar empresa",
        description: error.message || "Falha ao criar empresa. Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const updateCompanyMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: InsertCompany }) => {
      const res = await apiRequest("PUT", `/api/companies/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      setIsCompanyModalOpen(false);
      setSelectedCompany(undefined);
      toast({
        title: "Sucesso",
        description: "Empresa atualizada com sucesso!",
      });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao atualizar empresa. Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const deleteCompanyMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/companies/${id}`);
      if (!res.ok) {
        throw new Error("Failed to delete company");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      setIsDeleteDialogOpen(false);
      setCompanyToDelete(undefined);
      toast({
        title: "Sucesso",
        description: "Empresa excluída com sucesso!",
      });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao excluir empresa. Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const handleCreateCompany = (data: InsertCompany) => {
    createCompanyMutation.mutate(data);
  };

  const handleEditCompany = (company: Company) => {
    setSelectedCompany(company);
    setIsCompanyModalOpen(true);
  };

  const handleUpdateCompany = (data: InsertCompany) => {
    if (selectedCompany) {
      updateCompanyMutation.mutate({ id: selectedCompany.id, data });
    }
  };

  const handleDeleteClick = (company: Company) => {
    setCompanyToDelete(company);
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = () => {
    if (companyToDelete) {
      deleteCompanyMutation.mutate(companyToDelete.id);
    }
  };

  return (
    <div className="h-full overflow-auto">
      <div className="container max-w-7xl mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Empresas Clientes</h1>
            <p className="text-muted-foreground mt-1">
              Gerencie o cadastro de empresas clientes
            </p>
          </div>
          <Button
            onClick={() => {
              setSelectedCompany(undefined);
              setIsCompanyModalOpen(true);
            }}
            className="gap-2"
            disabled={isLoading}
            data-testid="button-add-company"
          >
            <Plus className="w-4 h-4" />
            Nova Empresa
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-32 rounded-lg" />
            ))}
          </div>
        ) : companies.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Plus className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">
              Nenhuma empresa cadastrada
            </h3>
            <p className="text-muted-foreground mb-6 max-w-sm">
              Comece cadastrando sua primeira empresa cliente
            </p>
            <Button
              onClick={() => {
                setSelectedCompany(undefined);
                setIsCompanyModalOpen(true);
              }}
              className="gap-2"
              data-testid="button-add-first-company"
            >
              <Plus className="w-4 h-4" />
              Cadastrar Primeira Empresa
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {companies.map((company) => (
              <CompanyCard
                key={company.id}
                company={company}
                onEdit={handleEditCompany}
                onDelete={handleDeleteClick}
              />
            ))}
          </div>
        )}

        <CompanyModal
          open={isCompanyModalOpen}
          onClose={() => {
            setIsCompanyModalOpen(false);
            setSelectedCompany(undefined);
          }}
          onSubmit={selectedCompany ? handleUpdateCompany : handleCreateCompany}
          company={selectedCompany}
          isLoading={createCompanyMutation.isPending || updateCompanyMutation.isPending}
        />

        <DeleteConfirmDialog
          open={isDeleteDialogOpen}
          onClose={() => {
            setIsDeleteDialogOpen(false);
            setCompanyToDelete(undefined);
          }}
          onConfirm={handleConfirmDelete}
          title="Excluir Empresa"
          description={`Tem certeza que deseja excluir a empresa "${companyToDelete?.name}"? Esta ação não pode ser desfeita.`}
          isLoading={deleteCompanyMutation.isPending}
        />
      </div>
    </div>
  );
}

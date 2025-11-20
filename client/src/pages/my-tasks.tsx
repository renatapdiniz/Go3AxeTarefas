import { useState } from "react";
import { Plus } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskCard } from "@/components/task-card";
import { TaskModal } from "@/components/task-modal";
import { DeleteConfirmDialog } from "@/components/delete-confirm-dialog";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/hooks/use-websocket";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { TaskWithDetails, Company, User, InsertTask } from "@shared/schema";

type TaskStatus = "all" | "todo" | "in_progress" | "completed";
type SortOption = "dueDate" | "createdAt" | "updatedAt" | "title" | "status";

export default function MyTasks() {
  useWebSocket();
  const { toast } = useToast();
  const { userId } = useAuth();
  const [selectedStatus, setSelectedStatus] = useState<TaskStatus>("all");
  const [selectedTag, setSelectedTag] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortOption>("dueDate");
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskWithDetails | undefined>();
  const [taskToDelete, setTaskToDelete] = useState<TaskWithDetails | undefined>();

  const { data: tasks = [], isLoading: isLoadingTasks } = useQuery<TaskWithDetails[]>({
    queryKey: ["/api/tasks"],
    enabled: !!userId,
  });

  const { data: companies = [] } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
    enabled: !!userId,
  });

  const { data: users = [] } = useQuery<User[]>({
    queryKey: ["/api/users"],
    enabled: !!userId,
  });

  const createTaskMutation = useMutation({
    mutationFn: async (data: InsertTask) => {
      const res = await apiRequest("POST", "/api/tasks", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      setIsTaskModalOpen(false);
      toast({
        title: "Sucesso",
        description: "Tarefa criada com sucesso!",
      });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao criar tarefa. Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: InsertTask }) => {
      const res = await apiRequest("PUT", `/api/tasks/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      setIsTaskModalOpen(false);
      setSelectedTask(undefined);
      toast({
        title: "Sucesso",
        description: "Tarefa atualizada com sucesso!",
      });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao atualizar tarefa. Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/tasks/${id}`);
      if (!res.ok) {
        throw new Error("Failed to delete task");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      setIsDeleteDialogOpen(false);
      setTaskToDelete(undefined);
      toast({
        title: "Sucesso",
        description: "Tarefa excluída com sucesso!",
      });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Falha ao excluir tarefa. Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const handleCreateTask = (data: InsertTask) => {
    createTaskMutation.mutate(data);
  };

  const handleEditTask = (task: TaskWithDetails) => {
    setSelectedTask(task);
    setIsTaskModalOpen(true);
  };

  const handleUpdateTask = (data: InsertTask) => {
    if (selectedTask) {
      updateTaskMutation.mutate({ id: selectedTask.id, data });
    }
  };

  const handleDeleteClick = (task: TaskWithDetails) => {
    setTaskToDelete(task);
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = () => {
    if (taskToDelete) {
      deleteTaskMutation.mutate(taskToDelete.id);
    }
  };

  // Get all unique tags from tasks
  const allTags = Array.from(
    new Set(tasks.flatMap((task) => task.tags || []))
  ).sort();

  // Apply filters
  const filteredTasks = tasks.filter((task) => {
    if (selectedStatus !== "all" && task.status !== selectedStatus) return false;
    if (selectedTag !== "all" && !(task.tags || []).includes(selectedTag)) return false;
    return true;
  });

  // Apply sorting
  const sortedTasks = [...filteredTasks].sort((a, b) => {
    switch (sortBy) {
      case "dueDate":
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      case "createdAt":
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      case "updatedAt":
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      case "title":
        return a.title.localeCompare(b.title);
      case "status":
        const statusOrder = { todo: 0, in_progress: 1, completed: 2 };
        return statusOrder[a.status] - statusOrder[b.status];
      default:
        return 0;
    }
  });

  const isLoading = isLoadingTasks;

  return (
    <div className="h-full overflow-auto">
      <div className="container max-w-7xl mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Minhas Tarefas</h1>
            <p className="text-muted-foreground mt-1">
              Gerencie suas tarefas e acompanhe o progresso
            </p>
          </div>
          <Button
            onClick={() => {
              setSelectedTask(undefined);
              setIsTaskModalOpen(true);
            }}
            className="gap-2"
            disabled={isLoading}
            data-testid="button-add-task"
          >
            <Plus className="w-4 h-4" />
            Nova Tarefa
          </Button>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 items-start">
          <Tabs value={selectedStatus} onValueChange={(v) => setSelectedStatus(v as TaskStatus)} className="flex-1">
            <TabsList data-testid="tabs-task-status">
              <TabsTrigger value="all" data-testid="tab-all">
                Todas
              </TabsTrigger>
              <TabsTrigger value="todo" data-testid="tab-todo">
                A Fazer
              </TabsTrigger>
              <TabsTrigger value="in_progress" data-testid="tab-in-progress">
                Em Progresso
              </TabsTrigger>
              <TabsTrigger value="completed" data-testid="tab-completed">
                Concluídas
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Tag Filter */}
          {allTags.length > 0 && (
            <Select value={selectedTag} onValueChange={setSelectedTag}>
              <SelectTrigger className="w-full sm:w-[200px]" data-testid="filter-tag">
                <SelectValue placeholder="Filtrar por Tag" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as Tags</SelectItem>
                {allTags.map((tag) => (
                  <SelectItem key={tag} value={tag}>
                    {tag}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {/* Sort By */}
          <Select value={sortBy} onValueChange={(value) => setSortBy(value as SortOption)}>
            <SelectTrigger className="w-full sm:w-[200px]" data-testid="select-sort">
              <SelectValue placeholder="Ordenar por" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="dueDate">Data de Vencimento</SelectItem>
              <SelectItem value="createdAt">Data de Criação (Mais Recente)</SelectItem>
              <SelectItem value="updatedAt">Data de Atualização (Mais Recente)</SelectItem>
              <SelectItem value="title">Título (A-Z)</SelectItem>
              <SelectItem value="status">Status</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-48 rounded-lg" />
            ))}
          </div>
        ) : sortedTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <Plus className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">
              Nenhuma tarefa encontrada
            </h3>
            <p className="text-muted-foreground mb-6 max-w-sm">
              {selectedStatus === "all"
                ? "Comece criando sua primeira tarefa"
                : `Não há tarefas com status "${selectedStatus === "todo" ? "A Fazer" : selectedStatus === "in_progress" ? "Em Progresso" : "Concluídas"}"`}
            </p>
            {selectedStatus === "all" && (
              <Button
                onClick={() => {
                  setSelectedTask(undefined);
                  setIsTaskModalOpen(true);
                }}
                className="gap-2"
                data-testid="button-add-first-task"
              >
                <Plus className="w-4 h-4" />
                Criar Primeira Tarefa
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedTasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onEdit={handleEditTask}
                onDelete={handleDeleteClick}
              />
            ))}
          </div>
        )}

        <TaskModal
          open={isTaskModalOpen}
          onClose={() => {
            setIsTaskModalOpen(false);
            setSelectedTask(undefined);
          }}
          onSubmit={selectedTask ? handleUpdateTask : handleCreateTask}
          companies={companies}
          users={users}
          task={selectedTask}
          isLoading={createTaskMutation.isPending || updateTaskMutation.isPending}
        />

        <DeleteConfirmDialog
          open={isDeleteDialogOpen}
          onClose={() => {
            setIsDeleteDialogOpen(false);
            setTaskToDelete(undefined);
          }}
          onConfirm={handleConfirmDelete}
          title="Excluir Tarefa"
          description={`Tem certeza que deseja excluir a tarefa "${taskToDelete?.title}"? Esta ação não pode ser desfeita.`}
          isLoading={deleteTaskMutation.isPending}
        />
      </div>
    </div>
  );
}

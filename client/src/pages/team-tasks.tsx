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

export default function TeamTasks() {
  useWebSocket();
  const { toast } = useToast();
  const { userId } = useAuth();
  const [selectedStatus, setSelectedStatus] = useState<TaskStatus>("all");
  const [selectedCompany, setSelectedCompany] = useState<string>("all");
  const [selectedAssignee, setSelectedAssignee] = useState<string>("all");
  const [selectedTag, setSelectedTag] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortOption>("dueDate");
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskWithDetails | undefined>();
  const [taskToDelete, setTaskToDelete] = useState<TaskWithDetails | undefined>();

  const { data: tasks = [], isLoading: isLoadingTasks } = useQuery<TaskWithDetails[]>({
    queryKey: ["/api/team/tasks"],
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
      queryClient.invalidateQueries({ queryKey: ["/api/team/tasks"] });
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
      queryClient.invalidateQueries({ queryKey: ["/api/team/tasks"] });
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
      queryClient.invalidateQueries({ queryKey: ["/api/team/tasks"] });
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
    if (selectedCompany !== "all" && task.companyId !== selectedCompany) return false;
    if (selectedAssignee !== "all") {
      if (selectedAssignee === "unassigned" && task.assignedToUserId !== null) return false;
      if (selectedAssignee !== "unassigned" && task.assignedToUserId !== selectedAssignee) return false;
    }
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
  const isEmpty = sortedTasks.length === 0;

  return (
    <div className="h-screen flex flex-col">
      <div className="flex-1 flex flex-col min-h-0">
        <div className="border-b bg-card px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-3xl font-bold text-card-foreground">Tarefas da Equipe</h1>
            <Button
              onClick={() => {
                setSelectedTask(undefined);
                setIsTaskModalOpen(true);
              }}
              className="gap-2"
              disabled={isLoading}
              data-testid="button-add-team-task"
            >
              <Plus className="w-4 h-4" />
              Nova Tarefa
            </Button>
          </div>

          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Status Filter */}
            <Tabs
              value={selectedStatus}
              onValueChange={(value) => setSelectedStatus(value as TaskStatus)}
              className="flex-1"
            >
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="all" data-testid="filter-status-all">
                  Todos
                </TabsTrigger>
                <TabsTrigger value="todo" data-testid="filter-status-todo">
                  A Fazer
                </TabsTrigger>
                <TabsTrigger value="in_progress" data-testid="filter-status-in-progress">
                  Em Progresso
                </TabsTrigger>
                <TabsTrigger value="completed" data-testid="filter-status-completed">
                  Concluído
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Company Filter */}
            <Select value={selectedCompany} onValueChange={setSelectedCompany}>
              <SelectTrigger className="w-full sm:w-[200px]" data-testid="filter-company">
                <SelectValue placeholder="Empresa" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas Empresas</SelectItem>
                {companies.map((company) => (
                  <SelectItem key={company.id} value={company.id}>
                    {company.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Assignee Filter */}
            <Select value={selectedAssignee} onValueChange={setSelectedAssignee}>
              <SelectTrigger className="w-full sm:w-[200px]" data-testid="filter-assignee">
                <SelectValue placeholder="Atribuído a" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="unassigned">Não Atribuído</SelectItem>
                {users.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.id.substring(0, 8)}...
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Tag Filter */}
            {allTags.length > 0 && (
              <Select value={selectedTag} onValueChange={setSelectedTag}>
                <SelectTrigger className="w-full sm:w-[200px]" data-testid="filter-tag">
                  <SelectValue placeholder="Tag" />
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
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-6">
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[...Array(6)].map((_, i) => (
                  <Skeleton key={i} className="h-48" />
                ))}
              </div>
            ) : isEmpty ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <p className="text-xl font-semibold text-card-foreground mb-2">
                  {tasks.length === 0 ? "Nenhuma tarefa encontrada" : "Nenhuma tarefa corresponde aos filtros"}
                </p>
                <p className="text-muted-foreground mb-6">
                  {tasks.length === 0 ? "Crie sua primeira tarefa da equipe" : "Ajuste os filtros ou crie uma nova tarefa"}
                </p>
                <Button
                  onClick={() => {
                    setSelectedTask(undefined);
                    setIsTaskModalOpen(true);
                  }}
                  className="gap-2"
                  data-testid="button-add-first-team-task"
                >
                  <Plus className="w-4 h-4" />
                  Nova Tarefa
                </Button>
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
          </div>
        </div>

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
          onClose={() => setIsDeleteDialogOpen(false)}
          onConfirm={handleConfirmDelete}
          title="Excluir Tarefa"
          description={`Tem certeza que deseja excluir a tarefa "${taskToDelete?.title}"? Esta ação não pode ser desfeita.`}
          isLoading={deleteTaskMutation.isPending}
        />
      </div>
    </div>
  );
}

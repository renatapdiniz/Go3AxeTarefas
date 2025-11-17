import { useState } from "react";
import { Plus } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { TaskCard } from "@/components/task-card";
import { TaskModal } from "@/components/task-modal";
import { DeleteConfirmDialog } from "@/components/delete-confirm-dialog";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/hooks/use-websocket";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { TaskWithDetails, Company, User, InsertTask } from "@shared/schema";

type TaskStatus = "all" | "todo" | "in_progress" | "completed";

export default function MyTasks() {
  useWebSocket();
  const { toast } = useToast();
  const [selectedStatus, setSelectedStatus] = useState<TaskStatus>("all");
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskWithDetails | undefined>();
  const [taskToDelete, setTaskToDelete] = useState<TaskWithDetails | undefined>();

  const { data: tasks = [], isLoading: isLoadingTasks } = useQuery<TaskWithDetails[]>({
    queryKey: ["/api/tasks"],
  });

  const { data: companies = [] } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  const { data: users = [] } = useQuery<User[]>({
    queryKey: ["/api/users"],
  });

  const createTaskMutation = useMutation({
    mutationFn: (data: InsertTask) => apiRequest("POST", "/api/tasks", data),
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
    mutationFn: ({ id, data }: { id: string; data: InsertTask }) =>
      apiRequest("PUT", `/api/tasks/${id}`, data),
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
    mutationFn: (id: string) => apiRequest("DELETE", `/api/tasks/${id}`),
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

  const filteredTasks = selectedStatus === "all" 
    ? tasks 
    : tasks.filter(task => task.status === selectedStatus);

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

        <Tabs value={selectedStatus} onValueChange={(v) => setSelectedStatus(v as TaskStatus)}>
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

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-48 rounded-lg" />
            ))}
          </div>
        ) : filteredTasks.length === 0 ? (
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
            {filteredTasks.map((task) => (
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

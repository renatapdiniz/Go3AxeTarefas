import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertTaskSchema, type InsertTask, type TaskWithDetails, type Company, type User } from "@shared/schema";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";
import { useEffect, useState } from "react";

const SUGGESTED_TAGS = ["Marketing", "Desenvolvimento", "Financeiro", "Suporte", "Vendas", "RH", "Design", "Operações"];

// Form data type (uses string for dueDate instead of Date)
type TaskFormData = Omit<InsertTask, 'dueDate'> & { 
  dueDate?: string;
  tags: string[];
};

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: InsertTask) => void;
  companies: Company[];
  users: User[];
  task?: TaskWithDetails;
  isLoading?: boolean;
}

export function TaskModal({
  open,
  onClose,
  onSubmit,
  companies,
  users,
  task,
  isLoading,
}: TaskModalProps) {
  const formSchema = insertTaskSchema.omit({ dueDate: true }).extend({
    dueDate: z.string().optional(),
  });

  const form = useForm<TaskFormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      dueDate: undefined,
      status: "todo",
      tags: [],
      companyId: companies[0]?.id || "",
      assignedToUserId: undefined,
    },
  });

  const [tagInput, setTagInput] = useState("");

  useEffect(() => {
    if (task) {
      form.reset({
        title: task.title,
        description: task.description || "",
        dueDate: task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : undefined,
        status: task.status,
        tags: task.tags || [],
        companyId: task.companyId,
        assignedToUserId: task.assignedToUserId || "unassigned",
      });
    } else {
      form.reset({
        title: "",
        description: "",
        dueDate: undefined,
        status: "todo",
        tags: [],
        companyId: companies[0]?.id || "",
        assignedToUserId: undefined,
      });
    }
    setTagInput("");
  }, [task, form, open]);

  const handleSubmit = (data: TaskFormData) => {
    // Prepare data for submission - Zod will transform dueDate string to Date
    const submitData = {
      title: data.title,
      status: data.status,
      tags: data.tags || [],
      companyId: data.companyId,
      description: data.description,
      dueDate: data.dueDate || undefined, // Send as string, Zod will transform
      assignedToUserId: data.assignedToUserId === "unassigned" ? undefined : data.assignedToUserId, // Handle "unassigned" value
    } as InsertTask;
    onSubmit(submitData);
    form.reset();
    setTagInput("");
  };

  const addTag = (tag: string, currentTags: string[]) => {
    const trimmedTag = tag.trim();
    if (trimmedTag && !currentTags.includes(trimmedTag)) {
      return [...currentTags, trimmedTag];
    }
    return currentTags;
  };

  const removeTag = (tagToRemove: string, currentTags: string[]) => {
    return currentTags.filter(tag => tag !== tagToRemove);
  };

  return (
    <Dialog open={open} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[500px]" data-testid="dialog-task">
        <DialogHeader>
          <DialogTitle>{task ? "Editar Tarefa" : "Nova Tarefa"}</DialogTitle>
          <DialogDescription>
            {task ? "Edite os campos abaixo para atualizar a tarefa" : "Preencha os campos abaixo para criar uma nova tarefa"}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Título</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="Digite o título da tarefa"
                      data-testid="input-task-title"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Adicione uma descrição (opcional)"
                      rows={3}
                      data-testid="input-task-description"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="companyId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Empresa</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-task-company">
                        <SelectValue placeholder="Selecione uma empresa" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {companies.map((company) => (
                        <SelectItem key={company.id} value={company.id}>
                          {company.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="assignedToUserId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Atribuído a</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value || ""}>
                    <FormControl>
                      <SelectTrigger data-testid="select-task-assigned-to">
                        <SelectValue placeholder="Ninguém (opcional)" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="unassigned">Ninguém</SelectItem>
                      {users.map((user) => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.firstName && user.lastName 
                            ? `${user.firstName} ${user.lastName}`.trim()
                            : user.email || `ID: ${user.id.substring(0, 8)}...`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="tags"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tags / Categorias</FormLabel>
                  <FormControl>
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <Input
                          value={tagInput}
                          onChange={(e) => setTagInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const newTags = addTag(tagInput, field.value || []);
                              field.onChange(newTags);
                              setTagInput("");
                            }
                          }}
                          placeholder="Digite uma tag e pressione Enter"
                          data-testid="input-task-tags"
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => {
                            const newTags = addTag(tagInput, field.value || []);
                            field.onChange(newTags);
                            setTagInput("");
                          }}
                          data-testid="button-add-tag"
                        >
                          Adicionar
                        </Button>
                      </div>
                      
                      {field.value && field.value.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {field.value.map((tag) => (
                            <Badge
                              key={tag}
                              variant="secondary"
                              className="gap-1"
                              data-testid={`badge-tag-${tag}`}
                            >
                              {tag}
                              <button
                                type="button"
                                onClick={() => {
                                  const newTags = removeTag(tag, field.value || []);
                                  field.onChange(newTags);
                                }}
                                className="hover-elevate rounded-sm"
                                data-testid={`button-remove-tag-${tag}`}
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </Badge>
                          ))}
                        </div>
                      )}

                      <div className="pt-1">
                        <p className="text-xs text-muted-foreground mb-2">Sugestões:</p>
                        <div className="flex flex-wrap gap-2">
                          {SUGGESTED_TAGS.filter(tag => !field.value?.includes(tag)).map((tag) => (
                            <Badge
                              key={tag}
                              variant="outline"
                              className="cursor-pointer hover-elevate"
                              onClick={() => {
                                const newTags = addTag(tag, field.value || []);
                                field.onChange(newTags);
                              }}
                              data-testid={`badge-suggested-tag-${tag}`}
                            >
                              + {tag}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="dueDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Data de Vencimento</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="date"
                        data-testid="input-task-due-date"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-task-status">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="todo">A Fazer</SelectItem>
                        <SelectItem value="in_progress">Em Progresso</SelectItem>
                        <SelectItem value="completed">Concluído</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="secondary"
                onClick={onClose}
                disabled={isLoading}
                data-testid="button-cancel-task"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isLoading}
                data-testid="button-submit-task"
              >
                {isLoading ? "Salvando..." : task ? "Salvar" : "Criar"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

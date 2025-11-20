import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Pencil, Trash2, Calendar, Building2, UserCircle, Tag } from "lucide-react";
import { StatusBadge } from "./status-badge";
import type { TaskWithDetails } from "@shared/schema";
import { format } from "date-fns";

interface TaskCardProps {
  task: TaskWithDetails;
  onEdit: (task: TaskWithDetails) => void;
  onDelete: (task: TaskWithDetails) => void;
}

export function TaskCard({ task, onEdit, onDelete }: TaskCardProps) {
  return (
    <Card className="hover-elevate" data-testid={`card-task-${task.id}`}>
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-semibold text-card-foreground mb-2 break-words">
            {task.title}
          </h3>
          <div className="flex flex-wrap gap-2 items-center">
            <StatusBadge status={task.status} />
            {task.tags && task.tags.length > 0 && (
              <>
                {task.tags.map((tag) => (
                  <Badge
                    key={tag}
                    variant="outline"
                    className="text-xs gap-1"
                    data-testid={`task-tag-${tag}`}
                  >
                    <Tag className="w-3 h-3" />
                    {tag}
                  </Badge>
                ))}
              </>
            )}
          </div>
        </div>
        <div className="flex gap-2 ml-4 flex-shrink-0">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => onEdit(task)}
            data-testid={`button-edit-task-${task.id}`}
          >
            <Pencil className="w-4 h-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => onDelete(task)}
            data-testid={`button-delete-task-${task.id}`}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {task.description && (
          <p className="text-sm text-muted-foreground break-words">
            {task.description}
          </p>
        )}
        <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4" />
            <span>{task.company.name}</span>
          </div>
          {task.dueDate && (
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              <span>
                {typeof task.dueDate === 'string' || task.dueDate instanceof Date
                  ? format(new Date(task.dueDate), "dd/MM/yyyy")
                  : "Sem data"}
              </span>
            </div>
          )}
          {task.assignedTo && (
            <div className="flex items-center gap-2" data-testid={`assigned-to-${task.id}`}>
              <UserCircle className="w-4 h-4 text-emerald-500" />
              <span className="text-sm">
                Atribuído: <span className="text-emerald-500 font-medium">
                  {task.assignedTo.firstName && task.assignedTo.lastName
                    ? `${task.assignedTo.firstName} ${task.assignedTo.lastName}`.trim()
                    : task.assignedTo.email || `ID: ${task.assignedTo.id.substring(0, 8)}...`}
                </span>
              </span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type TaskStatus = "todo" | "in_progress" | "completed";

interface StatusBadgeProps {
  status: TaskStatus;
  className?: string;
}

const statusConfig = {
  todo: {
    label: "A Fazer",
    className: "bg-muted text-muted-foreground border-muted-border",
  },
  in_progress: {
    label: "Em Progresso",
    className: "bg-primary/20 text-primary border-primary/50",
  },
  completed: {
    label: "Concluído",
    className: "bg-secondary text-secondary-foreground border-secondary-border",
  },
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status];
  
  return (
    <Badge 
      variant="outline" 
      className={cn(config.className, "border", className)}
      data-testid={`badge-status-${status}`}
    >
      {config.label}
    </Badge>
  );
}

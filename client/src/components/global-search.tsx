import { useState, useEffect, memo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Search, FileText, Building2 } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import type { TaskWithDetails, Company } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";

export const GlobalSearch = memo(function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [, setLocation] = useLocation();
  const { userId } = useAuth();

  const { data: tasks = [] } = useQuery<TaskWithDetails[]>({
    queryKey: ["/api/team/tasks"],
    enabled: !!userId,
  });

  const { data: companies = [] } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
    enabled: !!userId,
  });

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const handleSelectTask = (taskId: string) => {
    setOpen(false);
    setLocation("/team-tasks");
  };

  const handleSelectCompany = (companyId: string) => {
    setOpen(false);
    setLocation("/companies");
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground hover-elevate rounded-md border border-border bg-background"
        data-testid="button-open-search"
      >
        <Search className="w-4 h-4" />
        <span className="hidden sm:inline">Pesquisar...</span>
        <kbd className="hidden sm:inline pointer-events-none ml-auto h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100">
          <span className="text-xs">⌘</span>K
        </kbd>
      </button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Pesquisar tarefas ou empresas..." data-testid="input-global-search" />
        <CommandList>
          <CommandEmpty>Nenhum resultado encontrado.</CommandEmpty>

          {tasks.length > 0 && (
            <CommandGroup heading="Tarefas">
              {tasks.map((task) => (
                <CommandItem
                  key={task.id}
                  value={`task-${task.id}-${task.title}-${task.description || ""}-${task.company.name}-${task.tags?.join(" ") || ""}`}
                  onSelect={() => handleSelectTask(task.id)}
                  data-testid={`search-result-task-${task.id}`}
                >
                  <FileText className="mr-2 h-4 w-4" />
                  <div className="flex flex-col">
                    <span className="font-medium">{task.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {task.company.name}
                      {task.description && ` • ${task.description.substring(0, 60)}...`}
                      {task.tags && task.tags.length > 0 && ` • ${task.tags.join(", ")}`}
                    </span>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {companies.length > 0 && (
            <CommandGroup heading="Empresas">
              {companies.map((company) => (
                <CommandItem
                  key={company.id}
                  value={`company-${company.id}-${company.name}-${company.description || ""}`}
                  onSelect={() => handleSelectCompany(company.id)}
                  data-testid={`search-result-company-${company.id}`}
                >
                  <Building2 className="mr-2 h-4 w-4" />
                  <div className="flex flex-col">
                    <span className="font-medium">{company.name}</span>
                    {company.description && (
                      <span className="text-xs text-muted-foreground">
                        {company.description.substring(0, 80)}...
                      </span>
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </CommandDialog>
    </>
  );
});

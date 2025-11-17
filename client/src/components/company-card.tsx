import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2, Building2 } from "lucide-react";
import type { Company } from "@shared/schema";

interface CompanyCardProps {
  company: Company;
  onEdit: (company: Company) => void;
  onDelete: (company: Company) => void;
}

export function CompanyCard({ company, onEdit, onDelete }: CompanyCardProps) {
  return (
    <Card className="hover-elevate" data-testid={`card-company-${company.id}`}>
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-md bg-primary/20 flex items-center justify-center flex-shrink-0">
            <Building2 className="w-5 h-5 text-primary" />
          </div>
          <h3 className="text-lg font-semibold text-card-foreground break-words">
            {company.name}
          </h3>
        </div>
        <div className="flex gap-2 ml-4 flex-shrink-0">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => onEdit(company)}
            data-testid={`button-edit-company-${company.id}`}
          >
            <Pencil className="w-4 h-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => onDelete(company)}
            data-testid={`button-delete-company-${company.id}`}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </CardHeader>
      {company.description && (
        <CardContent>
          <p className="text-sm text-muted-foreground break-words">
            {company.description}
          </p>
        </CardContent>
      )}
    </Card>
  );
}

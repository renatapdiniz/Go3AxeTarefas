import { useQuery } from "@tanstack/react-query";
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart3, Users, Building2 } from "lucide-react";
import type { DashboardMetrics } from "@shared/schema";
import { useWebSocket } from "@/hooks/use-websocket";
import { useAuth } from "@/hooks/use-auth";

const STATUS_COLORS = {
  todo: "#f97316", // orange-500
  in_progress: "#3b82f6", // blue-500  
  completed: "#10b981", // emerald-500
};

const STATUS_LABELS = {
  todo: "A Fazer",
  in_progress: "Em Andamento",
  completed: "Concluído",
};

export default function Dashboard() {
  useWebSocket();
  const { isAdmin } = useAuth();

  const { data: metrics, isLoading } = useQuery<DashboardMetrics>({
    queryKey: ["/api/dashboard/metrics"],
    enabled: isAdmin,
  });

  if (isLoading) {
    return (
      <div className="h-full overflow-auto">
        <div className="container max-w-7xl mx-auto p-6 space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Dashboard Gerencial</h1>
            <p className="text-muted-foreground mt-1">
              Visualize métricas e estatísticas das tarefas
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-32 rounded-lg" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[1, 2].map((i) => (
              <Skeleton key={i} className="h-96 rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!metrics) return null;

  const tasksByStatusData = [
    { name: STATUS_LABELS.todo, value: metrics.tasksByStatus.todo, color: STATUS_COLORS.todo },
    { name: STATUS_LABELS.in_progress, value: metrics.tasksByStatus.in_progress, color: STATUS_COLORS.in_progress },
    { name: STATUS_LABELS.completed, value: metrics.tasksByStatus.completed, color: STATUS_COLORS.completed },
  ];

  const totalTasks = metrics.tasksByStatus.todo + metrics.tasksByStatus.in_progress + metrics.tasksByStatus.completed;

  return (
    <div className="h-full overflow-auto">
      <div className="container max-w-7xl mx-auto p-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Dashboard Gerencial</h1>
          <p className="text-muted-foreground mt-1">
            Visualize métricas e estatísticas das tarefas
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card data-testid="card-total-tasks">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total de Tarefas</CardTitle>
              <BarChart3 className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalTasks}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {metrics.tasksByStatus.todo} a fazer • {metrics.tasksByStatus.in_progress} em andamento • {metrics.tasksByStatus.completed} concluídas
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-total-users">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Usuários Ativos</CardTitle>
              <Users className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.tasksByUser.length}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Usuários com tarefas atribuídas
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-total-companies">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Empresas Ativas</CardTitle>
              <Building2 className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{metrics.tasksByCompany.length}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Empresas com tarefas vinculadas
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Tasks by Status Chart */}
          <Card data-testid="chart-tasks-by-status">
            <CardHeader>
              <CardTitle>Tarefas por Status</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={tasksByStatusData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => value > 0 ? `${name}: ${value}` : ""}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {tasksByStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Tasks by Company Chart */}
          <Card data-testid="chart-tasks-by-company">
            <CardHeader>
              <CardTitle>Tarefas por Empresa</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={metrics.tasksByCompany}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="companyName" 
                    angle={-45}
                    textAnchor="end"
                    height={100}
                  />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="count" name="Tarefas" fill="#10b981" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Tasks by User Chart */}
        <Card data-testid="chart-tasks-by-user">
          <CardHeader>
            <CardTitle>Tarefas por Usuário</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={metrics.tasksByUser}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="userId" 
                  angle={-45}
                  textAnchor="end"
                  height={100}
                  tickFormatter={(value) => value.substring(0, 8) + "..."}
                />
                <YAxis />
                <Tooltip 
                  formatter={(value) => [value, "Tarefas"]}
                  labelFormatter={(label) => `Usuário: ${label.substring(0, 12)}...`}
                />
                <Legend />
                <Bar dataKey="count" name="Tarefas" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

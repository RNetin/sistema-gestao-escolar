import React, { useState, useEffect } from "react";
import DashboardLayout from "../components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardStats } from "../types";
import { Users, BookOpen, GraduationCap, TrendingUp, AlertTriangle, Activity, CheckCircle2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      setIsLoading(true);
      try {
        const response = await fetch("/api/dashboard");
        if (!response.ok) throw new Error("Falha ao carregar");
        const data = await response.json();
        setStats(data);
      } catch (error) {
        console.error(error);
        toast.error("Erro ao carregar dados do dashboard");
      } finally {
        setIsLoading(false);
      }
    };
    loadStats();
  }, []);

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-8 w-48" />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (<Skeleton key={i} className="h-32 rounded-xl" />))}
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
            <Skeleton className="col-span-4 h-64 rounded-xl" />
            <Skeleton className="col-span-3 h-64 rounded-xl" />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Dados padrão para evitar erros visuais se a API falhar
  const data = stats || {
    totalStudents: 0,
    totalClasses: 0,
    totalExams: 0,
    averageScore: 0,
    recentActivity: [],
    alerts: []
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Visão geral do desempenho e atividades escolares
          </p>
        </div>

        {/* Cards de Topo - Estética Original Restaurada */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total de Alunos</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.totalStudents}</div>
              <p className="text-xs text-muted-foreground">
                Matriculados no sistema
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Turmas Ativas</CardTitle>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.totalClasses}</div>
              <p className="text-xs text-muted-foreground">
                Classes registradas
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Simulados</CardTitle>
              <GraduationCap className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.totalExams}</div>
              <p className="text-xs text-muted-foreground">
                Provas criadas
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Média Geral</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.averageScore.toFixed(1)}</div>
              <p className="text-xs text-muted-foreground">
                Baseado no carômetro (0-10)
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Seção Inferior - Estética Original Restaurada */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="col-span-4">
            <CardHeader>
              <CardTitle>Atividade Recente</CardTitle>
              <CardDescription>
                Últimas ações registradas no sistema
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.recentActivity.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <Activity className="h-8 w-8 mb-2 opacity-50" />
                  <p>Nenhuma atividade recente.</p>
                </div>
              ) : (
                <div className="space-y-8">
                  {data.recentActivity.map((activity: any, index: number) => (
                    <div key={index} className="flex items-center">
                      <div className="space-y-1">
                        <p className="text-sm font-medium leading-none">{activity.action}</p>
                        <p className="text-sm text-muted-foreground">
                          {activity.details}
                        </p>
                      </div>
                      <div className="ml-auto font-medium text-xs text-muted-foreground">
                        {new Date(activity.timestamp).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="col-span-3">
            <CardHeader>
              <CardTitle>Alertas</CardTitle>
              <CardDescription>
                Atenção necessária
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.alerts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-green-600">
                  <CheckCircle2 className="h-8 w-8 mb-2" />
                  <p>Tudo certo! Sem alertas.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {data.alerts.map((alert: any, i: number) => (
                    <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-yellow-50 border border-yellow-100">
                      <AlertTriangle className="h-5 w-5 text-yellow-600 shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-yellow-800">Atenção</p>
                        <p className="text-sm text-yellow-700">{alert.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
import React, { useState, useEffect } from "react";
import DashboardLayout from "../components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Users, Calendar as CalendarIcon, Clock, TrendingUp, AlertTriangle, User, CheckCircle2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar } from "@/components/ui/calendar";
import { toast } from "sonner";
import { ptBR } from "date-fns/locale";

export default function StudentDashboard() {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());

  useEffect(() => {
    const load = async () => {
      try {
        const me = await fetch("/api/auth/me?email=aluno@escola.com").then(r => r.json());
        if (me.error) throw new Error(me.error);
        const dashboard = await fetch(`/api/student/dashboard/${me.id}`).then(r => r.json());
        setData(dashboard);
      } catch (error) {
        toast.error("Erro ao carregar dados.");
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  if (isLoading) return <DashboardLayout><div>Carregando...</div></DashboardLayout>;
  if (!data) return <DashboardLayout><div>Erro ao carregar dados.</div></DashboardLayout>;

  const selectedDateExams = data.calendarExams.filter((exam: any) => 
    new Date(exam.date).toDateString() === selectedDate?.toDateString()
  );

  const examDates = data.calendarExams.map((exam: any) => new Date(exam.date));

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex items-center gap-2 mb-4 bg-blue-50 p-4 rounded-lg text-blue-800 border border-blue-200">
          <User className="h-5 w-5" />
          <span className="font-medium">Bem-vindo, {data.studentName}!</span>
          <span className="text-sm opacity-80">({data.className})</span>
        </div>

        {/* Cards de Resumo */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="bg-primary/5 border-primary/20">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium text-primary">Minha Média</CardTitle><TrendingUp className="h-4 w-4 text-primary" /></CardHeader>
            <CardContent><div className="text-3xl font-bold text-primary">{data.averageScore.toFixed(1)} <span className="text-lg text-muted-foreground font-normal">/ 10</span></div></CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Pendentes</CardTitle><AlertTriangle className="h-4 w-4 text-red-500" /></CardHeader>
            <CardContent><div className="text-2xl font-bold text-red-500">{data.pendingExamsCount}</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Assiduidade</CardTitle><Users className="h-4 w-4 text-muted-foreground" /></CardHeader>
            <CardContent><div className="text-2xl font-bold">{data.attendance}%</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Próxima Prova</CardTitle><CalendarIcon className="h-4 w-4 text-muted-foreground" /></CardHeader>
            <CardContent>
              <div className="text-lg font-semibold truncate" title={data.nextExamTitle}>{data.nextExamTitle}</div>
              {data.nextExamDate && <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1"><Clock className="h-3 w-3" /> {new Date(data.nextExamDate).toLocaleDateString()}</p>}
            </CardContent>
          </Card>
        </div>

        {/* Seção do Calendário e Eventos */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          
          {/* Calendário: "w-auto" faz ele ficar do tamanho do conteúdo */}
          <Card className="border-2 border-primary/10 shadow-md w-full lg:w-auto shrink-0">
            <CardHeader>
              <CardTitle className="text-xl">Calendário Acadêmico</CardTitle>
              <CardDescription>Datas importantes</CardDescription>
            </CardHeader>
            <CardContent className="p-4 flex justify-center">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={setSelectedDate}
                className="rounded-md border shadow-sm" 
                locale={ptBR}
                modifiers={{ hasExam: examDates }}
                modifiersStyles={{
                  hasExam: { 
                    fontWeight: '900', 
                    color: '#2563eb',
                    backgroundColor: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    borderRadius: '4px'
                  }
                }}
              />
            </CardContent>
          </Card>

          {/* Lista de Eventos: "flex-1" faz ocupar todo o resto */}
          <Card className="flex-1 w-full h-full bg-slate-50/50 min-h-[400px]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarIcon className="h-5 w-5 text-primary" />
                Eventos em {selectedDate?.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {selectedDateExams.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground border-2 border-dashed rounded-lg bg-white/50">
                  <CalendarIcon className="h-12 w-12 mb-3 opacity-10" />
                  <p className="text-lg">Dia livre!</p>
                  <p className="text-sm">Nenhuma prova agendada.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {selectedDateExams.map((exam: any) => (
                    <div key={exam.id} className="flex flex-col p-5 bg-white border rounded-xl shadow-sm hover:shadow-md transition-all">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-bold text-lg text-slate-800">{exam.title}</h4>
                        {exam.isSubmitted ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-green-700 bg-green-100 px-3 py-1 rounded-full border border-green-200">
                            <CheckCircle2 className="h-3 w-3" /> Entregue
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-100 px-3 py-1 rounded-full border border-amber-200">
                            <AlertTriangle className="h-3 w-3" /> Pendente
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-slate-500">
                        <Clock className="h-4 w-4" />
                        <span>Disponível a partir de: {new Date(exam.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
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
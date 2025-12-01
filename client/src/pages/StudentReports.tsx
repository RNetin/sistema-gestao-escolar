import React, { useState, useEffect } from "react";
import DashboardLayout from "../components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { PerformanceReport } from "../types";
import { CheckCircle2, Trophy, Download, BarChart } from "lucide-react";
import { toast } from "sonner";

export default function StudentReports() {
  const [report, setReport] = useState<PerformanceReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const me = await fetch("/api/auth/me?email=aluno@escola.com").then(r => r.json());
        if(me.error) throw new Error(me.error);
        const data = await fetch(`/api/reports/student/${me.id}`).then(r => r.json());
        setReport(data);
      } catch (e) { toast.error("Erro ao carregar boletim."); } finally { setLoading(false); }
    };
    load();
  }, []);

  if (loading) return <DashboardLayout><div>Carregando...</div></DashboardLayout>;
  if (!report) return <DashboardLayout><div className="text-center py-12">Nenhum boletim disponível.</div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center bg-muted/30 p-4 rounded-lg border">
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2"><Trophy className="h-5 w-5 text-yellow-600" /> Meu Boletim</h2>
            <p className="text-sm text-muted-foreground">{report.studentName}</p>
          </div>
          <Button variant="outline" onClick={() => toast.success("Download iniciado!")}><Download className="mr-2 h-4 w-4" /> PDF</Button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card className="bg-primary/5 border-primary/20">
            <CardHeader className="pb-2"><CardTitle className="text-sm text-primary">Nota Geral</CardTitle></CardHeader>
            <CardContent><div className="text-4xl font-bold text-primary">{report.averageScore.toFixed(1)}</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Assiduidade</CardTitle></CardHeader>
            <CardContent><div className="text-3xl font-bold">{report.attendance}%</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Status</CardTitle></CardHeader>
            <CardContent><div className="text-xl font-bold text-green-600 flex items-center gap-2"><CheckCircle2 className="h-5 w-5" /> Regular</div></CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader><CardTitle>Competências</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-6">
              {[
                { label: "Assiduidade", val: report.carometer.attendance },
                { label: "Participação", val: report.carometer.participation },
                { label: "Responsabilidade", val: report.carometer.responsibility },
                { label: "Sociabilidade", val: report.carometer.sociability },
              ].map((item, idx) => (
                <div key={idx} className="space-y-2">
                  <div className="flex justify-between"><span className="font-medium text-sm">{item.label}</span><span className="font-bold text-sm">{item.val.toFixed(1)}/5</span></div>
                  <Progress value={(item.val / 5) * 100} className="h-2" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
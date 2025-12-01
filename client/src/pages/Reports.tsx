import React, { useState, useEffect } from "react";
import DashboardLayout from "../components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Student, Class, CarometerAssessment } from "../types";
import { toast } from "sonner";

export default function Reports() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [students, setStudents] = useState<(Student & { assessments: CarometerAssessment[] })[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  
  // Estado para o modal de detalhes do aluno
  const [selectedStudentReport, setSelectedStudentReport] = useState<(Student & { assessments: CarometerAssessment[] }) | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Carregar turmas ao abrir
  useEffect(() => {
    fetch("/api/classes")
      .then(res => res.json())
      .then(setClasses)
      .catch(() => toast.error("Erro ao carregar turmas"));
  }, []);

  // Carregar alunos quando seleciona turma
  useEffect(() => {
    if (selectedClass) {
      setIsLoading(true);
      fetch(`/api/students?classId=${selectedClass}`)
        .then(res => res.json())
        .then(data => {
          setStudents(data);
          setIsLoading(false);
        })
        .catch(() => {
          toast.error("Erro ao carregar alunos");
          setIsLoading(false);
        });
    } else {
      setStudents([]);
    }
  }, [selectedClass]);

  // Helpers de cálculo
  const getLastAssessment = (s: any) => s.assessments && s.assessments.length > 0 ? s.assessments[s.assessments.length - 1] : null;
  
  const calculateAvg = (a: any) => {
    if (!a) return 0;
    return (a.attendance + a.participation + a.responsibility + a.sociability) / 4;
  };

  const evaluatedStudents = students.filter(s => s.assessments && s.assessments.length > 0);
  const evaluatedCount = evaluatedStudents.length;
  const pendingCount = students.length - evaluatedCount;
  const progress = students.length > 0 ? (evaluatedCount / students.length) * 100 : 0;

  const handleStudentClick = (student: Student & { assessments: CarometerAssessment[] }) => {
    const assessment = getLastAssessment(student);
    if (assessment) {
      setSelectedStudentReport(student);
      setIsDialogOpen(true);
    } else {
      toast.warning("Este aluno ainda não foi avaliado.");
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Relatórios da Turma</h1>
            <p className="text-muted-foreground">Visão geral das avaliações do Carômetro</p>
          </div>
        </div>

        {/* Filtro de Turma */}
        <Card className="border-l-4 border-l-primary">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Selecione a Turma</CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={selectedClass} onValueChange={setSelectedClass}>
              <SelectTrigger className="w-full md:w-[300px]">
                <SelectValue placeholder="Selecione uma turma..." />
              </SelectTrigger>
              <SelectContent>
                {classes.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {selectedClass && (
          <>
            {/* Cards de Resumo */}
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Progresso da Turma</CardTitle></CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{Math.round(progress)}%</div>
                  <Progress value={progress} className="mt-2 h-2" />
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Avaliados</CardTitle></CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">{evaluatedCount}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm font-medium">Pendentes</CardTitle></CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-500">{pendingCount}</div>
                </CardContent>
              </Card>
            </div>

            {/* Lista de Alunos */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {students.map((student) => {
                const assessment = getLastAssessment(student);
                const avg = calculateAvg(assessment);
                
                return (
                  <Card 
                    key={student.id} 
                    className={`cursor-pointer hover:shadow-md transition-all ${assessment ? 'border-green-200 bg-green-50/30' : 'border-red-100 bg-red-50/30'}`}
                    onClick={() => handleStudentClick(student)}
                  >
                    <CardContent className="pt-6">
                      <div className="flex items-center gap-3 mb-4">
                        <Avatar>
                          <AvatarImage src={student.photo || ""} />
                          <AvatarFallback>{student.name[0]}</AvatarFallback>
                        </Avatar>
                        <div>
                          <h3 className="font-semibold">{student.name}</h3>
                          <p className="text-xs text-muted-foreground">{student.email}</p>
                        </div>
                      </div>
                      
                      <div className="flex justify-between items-center pt-2 border-t">
                        <span className="text-sm text-muted-foreground">Média Comportamental</span>
                        {assessment ? (
                          <span className="font-bold text-lg">
                            {avg.toFixed(1)} <span className="text-xs font-normal text-muted-foreground">/ 5</span>
                          </span>
                        ) : (
                          <span className="text-sm text-muted-foreground">--</span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </>
        )}

        {/* Modal de Detalhes do Aluno */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Detalhes: {selectedStudentReport?.name}</DialogTitle>
            </DialogHeader>
            
            {selectedStudentReport && getLastAssessment(selectedStudentReport) && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { key: 'attendance', label: 'Assiduidade' },
                    { key: 'participation', label: 'Participação' },
                    { key: 'responsibility', label: 'Responsabilidade' },
                    { key: 'sociability', label: 'Sociabilidade' }
                  ].map((crit) => (
                    <div key={crit.key} className="bg-muted p-3 rounded-lg">
                      <span className="text-sm text-muted-foreground block mb-1">{crit.label}</span>
                      <div className="font-bold text-xl">
                        {(getLastAssessment(selectedStudentReport) as any)[crit.key]} / 5
                      </div>
                    </div>
                  ))}
                </div>
                
                {getLastAssessment(selectedStudentReport)?.comments && (
                  <div className="bg-muted/50 p-4 rounded-lg border">
                    <p className="text-sm italic text-muted-foreground">
                      "{getLastAssessment(selectedStudentReport)?.comments}"
                    </p>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
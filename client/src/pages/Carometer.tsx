import React, { useState, useEffect } from "react";
import DashboardLayout from "../components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Student, Class, CarometerAssessment } from "../types";
import { Check, UserCircle, Save } from "lucide-react"; // Apenas Lucide
import { toast } from "sonner";

export default function Carometer() {
  const [selectedClass, setSelectedClass] = useState<string>("");
  const [classes, setClasses] = useState<Class[]>([]);
  // Tipagem composta para o aluno com suas avaliações
  const [students, setStudents] = useState<(Student & { assessments: CarometerAssessment[] })[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<(Student & { assessments: CarometerAssessment[] }) | null>(null);
  
  const defaultAssessment = {
    attendance: 3,
    participation: 3,
    responsibility: 3,
    sociability: 3,
    comments: "",
  };

  const [currentAssessment, setCurrentAssessment] = useState(defaultAssessment);

  // Carregar turmas ao iniciar
  useEffect(() => {
    fetch("/api/classes").then(res => res.json()).then(setClasses);
  }, []);

  // Função para recarregar alunos (usada ao mudar turma ou salvar)
  const loadStudents = () => {
    if (selectedClass) {
      fetch(`/api/students?classId=${selectedClass}`)
        .then(res => res.json())
        .then(data => {
          setStudents(data);
        });
    }
  };

  useEffect(() => {
    loadStudents();
    setSelectedStudent(null);
  }, [selectedClass]);

  const handleStudentSelect = (student: Student & { assessments: CarometerAssessment[] }) => {
    setSelectedStudent(student);
    
    // Verifica se existe avaliação anterior
    const lastAssessment = student.assessments && student.assessments.length > 0 
      ? student.assessments[student.assessments.length - 1] 
      : null;

    // Se existir, preenche os campos. Se não, usa o padrão.
    if (lastAssessment) {
      setCurrentAssessment({
        attendance: lastAssessment.attendance,
        participation: lastAssessment.participation,
        responsibility: lastAssessment.responsibility,
        sociability: lastAssessment.sociability,
        comments: lastAssessment.comments || "",
      });
      toast.info("Carregando avaliação anterior...");
    } else {
      setCurrentAssessment(defaultAssessment);
    }
  };

  const handleFinalize = async () => {
    if (!selectedStudent) return;

    try {
      const response = await fetch("/api/carometer/assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: selectedStudent.id,
          classId: selectedClass,
          criteria: currentAssessment,
          comments: currentAssessment.comments,
          status: "finalized"
        }),
      });

      if (!response.ok) throw new Error();

      toast.success("Avaliação salva com sucesso!");
      
      // Atualiza a lista para mostrar o "Check" no aluno avaliado
      loadStudents();

      // Passa para o próximo aluno automaticamente
      const currentIndex = students.findIndex((s) => s.id === selectedStudent.id);
      if (currentIndex < students.length - 1) {
        const nextStudent = students[currentIndex + 1];
        // Precisamos garantir que ao selecionar o próximo, também carregamos os dados dele se existirem
        // Mas como loadStudents é assíncrono, a melhor UX aqui é limpar ou selecionar o próximo localmente
        handleStudentSelect(students[currentIndex + 1]);
      }
    } catch (error) {
      toast.error("Erro ao salvar avaliação");
    }
  };

  const getCriteriaLabel = (value: number) => {
    const labels = ["Muito Baixo", "Baixo", "Regular", "Bom", "Muito Bom", "Excelente"];
    return labels[value] || "Regular";
  };

  const getCriteriaColor = (value: number) => {
    if (value <= 1) return "text-red-600";
    if (value <= 3) return "text-yellow-600";
    return "text-green-600";
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Carômetro</h1>
          <p className="text-muted-foreground">Avalie os alunos por critérios comportamentais</p>
        </div>

        <Card>
          <CardHeader><CardTitle>Selecionar Turma</CardTitle></CardHeader>
          <CardContent>
            <Select value={selectedClass} onValueChange={setSelectedClass}>
              <SelectTrigger><SelectValue placeholder="Selecione uma turma" /></SelectTrigger>
              <SelectContent>
                {classes.map((c) => (<SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {selectedClass && (
          <div className="grid lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-1 h-[600px] overflow-y-auto">
              <CardHeader>
                <CardTitle>Alunos</CardTitle>
                <CardDescription>{students.length} alunos na turma</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {students.map((student) => {
                  const isEvaluated = student.assessments && student.assessments.length > 0;
                  return (
                    <div
                      key={student.id}
                      onClick={() => handleStudentSelect(student)}
                      className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${selectedStudent?.id === student.id ? "bg-primary/10 border-primary" : "hover:bg-accent"}`}
                    >
                      <Avatar>
                        {/* Correção do erro de null na foto */}
                        <AvatarImage src={student.photo || ""} />
                        <AvatarFallback>{student.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{student.name}</p>
                        {isEvaluated && <p className="text-xs text-green-600 font-medium flex items-center gap-1">Avaliado</p>}
                      </div>
                      {isEvaluated && (
                        <Badge className="bg-green-100 hover:bg-green-200 text-green-800 p-1">
                          <Check className="h-3 w-3" />
                        </Badge>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>
                  {selectedStudent ? (
                    <div className="flex items-center gap-3">
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={selectedStudent.photo || ""} />
                        <AvatarFallback>{selectedStudent.name[0]}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div>{selectedStudent.name}</div>
                        <div className="text-sm font-normal text-muted-foreground">{selectedStudent.email}</div>
                      </div>
                    </div>
                  ) : "Selecione um aluno"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {selectedStudent ? (
                  <div className="space-y-6">
                    {[
                      { key: 'attendance', label: 'Assiduidade' },
                      { key: 'participation', label: 'Participação' },
                      { key: 'responsibility', label: 'Responsabilidade' },
                      { key: 'sociability', label: 'Sociabilidade' }
                    ].map((crit) => (
                      <div key={crit.key} className="space-y-2">
                        <div className="flex justify-between items-center">
                          <Label>{crit.label}</Label>
                          <span className={`text-sm font-medium ${getCriteriaColor((currentAssessment as any)[crit.key])}`}>
                            {getCriteriaLabel((currentAssessment as any)[crit.key])} ({(currentAssessment as any)[crit.key]})
                          </span>
                        </div>
                        <Slider
                          value={[(currentAssessment as any)[crit.key]]}
                          onValueChange={([val]) => setCurrentAssessment({...currentAssessment, [crit.key]: val})}
                          min={0} max={5} step={1}
                        />
                      </div>
                    ))}
                    
                    <div className="space-y-2 pt-4 border-t">
                      <Label>Comentários / Observações</Label>
                      <Textarea 
                        placeholder="Observações do professor..."
                        value={currentAssessment.comments} 
                        onChange={(e) => setCurrentAssessment({...currentAssessment, comments: e.target.value})} 
                        rows={4}
                      />
                    </div>

                    <Button onClick={handleFinalize} className="w-full mt-4">
                      <Save className="mr-2 h-4 w-4" /> 
                      {selectedStudent.assessments.length > 0 ? "Atualizar Avaliação" : "Salvar Avaliação"}
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                    <UserCircle className="h-16 w-16 mb-4 opacity-20" />
                    <p>Selecione um aluno na lista ao lado para iniciar a avaliação.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
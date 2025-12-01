import React, { useState, useEffect } from "react";
import DashboardLayout from "../components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Student, Exam } from "../types";
import { FileText, Clock, Calendar, CheckCircle, PlayCircle } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function MyExams() {
  const [currentStudent, setCurrentStudent] = useState<Student | null>(null);
  const [exams, setExams] = useState<(Exam & { isSubmitted: boolean })[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeExam, setActiveExam] = useState<Exam | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  useEffect(() => {
    const init = async () => {
      setIsLoading(true);
      try {
        const studentRes = await fetch("/api/auth/me?email=aluno@escola.com");
        if (!studentRes.ok) throw new Error("Aluno não encontrado");
        const student = await studentRes.json();
        setCurrentStudent(student);

        const examsRes = await fetch(`/api/student/exams?classId=${student.classId}&studentId=${student.id}`);
        const examsData = await examsRes.json();
        setExams(examsData);
      } catch (error) {
        toast.error("Erro ao carregar exames");
      } finally {
        setIsLoading(false);
      }
    };
    init();
  }, []);

  const handleStartExam = (exam: Exam) => {
    setActiveExam(exam);
    setAnswers({});
  };

  const handleAnswerChange = (questionId: string, value: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }));
  };

  const handleSubmitExam = async () => {
    if (!activeExam || !currentStudent) return;
    try {
      const response = await fetch("/api/student/exams/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examId: activeExam.id,
          studentId: currentStudent.id,
          answers: answers
        }),
      });
      if (!response.ok) throw new Error();
      toast.success("Prova enviada com sucesso!");
      setActiveExam(null);
      setExams(prev => prev.map(e => e.id === activeExam.id ? { ...e, isSubmitted: true } : e));
    } catch (error) {
      toast.error("Erro ao enviar prova");
    }
  };

  if (isLoading) return <DashboardLayout><div className="p-8 text-center">Carregando...</div></DashboardLayout>;
  if (!currentStudent) return <DashboardLayout><div className="p-8 text-center text-red-500">Erro: Aluno não encontrado.</div></DashboardLayout>;

  // TELA DE REALIZAÇÃO DA PROVA
  if (activeExam) {
    return (
      <div className="min-h-screen bg-background p-6 max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">{activeExam.title}</h1>
            <p className="text-muted-foreground">{activeExam.description}</p>
          </div>
          <div className="flex items-center gap-2 text-red-500 font-bold bg-red-50 px-3 py-1 rounded-full">
            <Clock className="h-5 w-5" /> <span>{activeExam.timeLimit} min</span>
          </div>
        </div>
        <div className="space-y-8 mb-8">
          {activeExam.questions.map((item: any, index: number) => {
            const q = item.question;
            return (
              <Card key={q.id} className="border-l-4 border-l-primary">
                <CardHeader><CardTitle className="text-lg flex gap-2"><span className="text-muted-foreground">#{index + 1}</span>{q.content}</CardTitle></CardHeader>
                <CardContent>
                  {q.type === 'multiple_choice' ? (
                    <RadioGroup value={answers[q.id]} onValueChange={(val) => handleAnswerChange(q.id, val)}>
                      {q.options.map((opt: string, idx: number) => (
                        <div key={idx} className={`flex items-center space-x-2 border p-3 rounded-md cursor-pointer transition-colors ${answers[q.id] === idx.toString() ? 'bg-primary/10 border-primary' : 'hover:bg-accent'}`}>
                          <RadioGroupItem value={idx.toString()} id={`${q.id}-${idx}`} />
                          <Label htmlFor={`${q.id}-${idx}`} className="flex-1 cursor-pointer font-normal">{opt}</Label>
                        </div>
                      ))}
                    </RadioGroup>
                  ) : (
                    <Textarea placeholder="Sua resposta..." rows={6} value={answers[q.id] || ""} onChange={(e) => handleAnswerChange(q.id, e.target.value)} />
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
        <div className="flex justify-end gap-4 pb-12 sticky bottom-0 bg-background/90 p-4 border-t backdrop-blur">
          <Button variant="outline" onClick={() => setActiveExam(null)}>Cancelar</Button>
          <Button size="lg" onClick={handleSubmitExam} className="px-8">Finalizar e Enviar</Button>
        </div>
      </div>
    );
  }

  // LISTA DE PROVAS (Dashboard Aluno)
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16 border-2 border-primary">
            <AvatarImage src={currentStudent.photo || ""} />
            <AvatarFallback>{currentStudent.name[0]}</AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Meus Exames</h1>
            <p className="text-muted-foreground">Olá, {currentStudent.name}. Confira suas avaliações pendentes.</p>
          </div>
        </div>

        {exams.length === 0 ? (
          <div className="text-center py-16 border-2 border-dashed rounded-lg">
            <FileText className="h-12 w-12 mx-auto mb-2 opacity-20" />
            <p className="text-muted-foreground">Nenhuma prova agendada.</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {exams.map((exam) => (
              <Card key={exam.id} className={`flex flex-col ${exam.isSubmitted ? "opacity-75 bg-muted/30" : "hover:shadow-md transition-shadow"}`}>
                <CardHeader>
                  <div className="flex justify-between items-start mb-2">
                    {exam.isSubmitted ? <Badge variant="secondary" className="bg-green-100 text-green-800"><CheckCircle className="h-3 w-3 mr-1" /> Entregue</Badge> : <Badge className="bg-blue-600">Disponível</Badge>}
                    <span className="text-xs text-muted-foreground flex items-center gap-1"><Calendar className="h-3 w-3" /> {new Date(exam.endDate).toLocaleDateString()}</span>
                  </div>
                  <CardTitle className="line-clamp-1">{exam.title}</CardTitle>
                  <CardDescription className="line-clamp-2">{exam.description || "Sem descrição"}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 text-sm flex-1">
                  <div className="flex items-center gap-2"><Clock className="h-4 w-4 text-muted-foreground"/> {exam.timeLimit} min</div>
                  <div className="flex items-center gap-2"><FileText className="h-4 w-4 text-muted-foreground"/> {exam.questions.length} questões</div>
                </CardContent>
                <CardFooter>
                  <Button className="w-full" disabled={exam.isSubmitted} variant={exam.isSubmitted ? "outline" : "default"} onClick={() => handleStartExam(exam)}>
                    {exam.isSubmitted ? "Concluída" : "Iniciar Prova"} {!exam.isSubmitted && <PlayCircle className="ml-2 h-4 w-4" />}
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
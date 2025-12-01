import React, { useState, useEffect } from "react";
import DashboardLayout from "../components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Exam, Question, Class } from "../types";
import { Plus, Calendar, Clock, Users, Edit, Trash2, FileText } from "lucide-react";
import { toast } from "sonner";

export default function Exams() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]); // Questões disponíveis para escolher
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  
  // IDs das questões selecionadas para a prova
  const [selectedQuestions, setSelectedQuestions] = useState<string[]>([]);
  
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    classId: "",
    timeLimit: 60,
    shuffleQuestions: true,
    shuffleOptions: true,
    startDate: "",
    endDate: "",
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [examsRes, classesRes, questionsRes] = await Promise.all([
        fetch("/api/exams"),
        fetch("/api/classes"),
        fetch("/api/questions")
      ]);

      const examsData = await examsRes.json();
      setExams(examsData);
      setClasses(await classesRes.json());
      setQuestions(await questionsRes.json());
    } catch (error) {
      toast.error("Erro ao carregar dados");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title || !formData.classId || !formData.startDate || !formData.endDate) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    if (selectedQuestions.length === 0) {
      toast.error("Selecione pelo menos uma questão");
      return;
    }

    try {
      // Prepara o array de objetos { id: "..." } que o backend espera
      const questionsPayload = selectedQuestions.map(id => ({ id }));

      const payload = {
        ...formData,
        questions: questionsPayload
      };

      const url = editingExam ? `/api/exams/${editingExam.id}` : "/api/exams";
      const method = editingExam ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) throw new Error();

      toast.success(editingExam ? "Simulado atualizado!" : "Simulado criado!");
      loadData(); // Recarrega tudo para garantir consistência
      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      toast.error("Erro ao salvar simulado");
    }
  };

  const handleEdit = (exam: Exam) => {
    setEditingExam(exam);
    
    // Formata datas para o input datetime-local (YYYY-MM-DDTHH:MM)
    const startDate = new Date(exam.startDate).toISOString().slice(0, 16);
    const endDate = new Date(exam.endDate).toISOString().slice(0, 16);

    setFormData({
      title: exam.title,
      description: exam.description || "",
      classId: exam.classId,
      timeLimit: exam.timeLimit || 60,
      shuffleQuestions: exam.shuffleQuestions,
      shuffleOptions: exam.shuffleOptions,
      startDate,
      endDate,
    });

    // Extrai os IDs das questões vinculadas (o backend retorna estrutura aninhada)
    // exam.questions é um array de { question: { id: "..." } } ou direto se não tiver include
    // Vamos assumir a estrutura que vem do Prisma com include
    const examQuestionIds = exam.questions.map((eq: any) => eq.question.id);
    setSelectedQuestions(examQuestionIds);
    
    setIsDialogOpen(true);
  };

  const handleDelete = async (examId: string) => {
    if (!confirm("Tem certeza que deseja excluir este simulado?")) return;
    try {
      await fetch(`/api/exams/${examId}`, { method: "DELETE" });
      setExams(prev => prev.filter(e => e.id !== examId));
      toast.success("Simulado excluído");
    } catch (error) {
      toast.error("Erro ao excluir simulado");
    }
  };

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      classId: "",
      timeLimit: 60,
      shuffleQuestions: true,
      shuffleOptions: true,
      startDate: "",
      endDate: "",
    });
    setSelectedQuestions([]);
    setEditingExam(null);
  };

  const toggleQuestion = (questionId: string) => {
    setSelectedQuestions((prev) =>
      prev.includes(questionId)
        ? prev.filter((id) => id !== questionId)
        : [...prev, questionId]
    );
  };

  const getClassName = (classId: string) => {
    return classes.find((c) => c.id === classId)?.name || "N/A";
  };

  const getExamStatus = (exam: Exam) => {
    const now = new Date();
    const start = new Date(exam.startDate);
    const end = new Date(exam.endDate);
    
    if (now < start) {
      return { label: "Agendado", variant: "secondary" as const };
    } else if (now > end) {
      return { label: "Encerrado", variant: "outline" as const };
    } else {
      return { label: "Em Andamento", variant: "default" as const };
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Simulados e Provas</h1>
            <p className="text-muted-foreground">Crie e gerencie avaliações para suas turmas</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if(!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button><Plus className="mr-2 h-4 w-4" /> Novo Simulado</Button>
            </DialogTrigger>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
              <form onSubmit={handleSubmit}>
                <DialogHeader>
                  <DialogTitle>{editingExam ? "Editar Simulado" : "Novo Simulado"}</DialogTitle>
                  <DialogDescription>Configure o simulado e selecione as questões</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Título *</Label>
                    <Input id="title" placeholder="Ex: Prova de Matemática" value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} required />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Descrição</Label>
                    <Textarea id="description" placeholder="Descrição opcional..." value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} rows={3} />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="classId">Turma *</Label>
                      <Select value={formData.classId} onValueChange={(val) => setFormData({...formData, classId: val})}>
                        <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                        <SelectContent>
                          {classes.map((c) => (<SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="timeLimit">Tempo (min)</Label>
                      <Input id="timeLimit" type="number" value={formData.timeLimit} onChange={(e) => setFormData({...formData, timeLimit: parseInt(e.target.value)})} min={1} />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="startDate">Início *</Label>
                      <Input id="startDate" type="datetime-local" value={formData.startDate} onChange={(e) => setFormData({...formData, startDate: e.target.value})} required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="endDate">Término *</Label>
                      <Input id="endDate" type="datetime-local" value={formData.endDate} onChange={(e) => setFormData({...formData, endDate: e.target.value})} required />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Questões Disponíveis * ({selectedQuestions.length} selecionadas)</Label>
                    {questions.length === 0 ? (
                      <div className="text-sm text-muted-foreground p-4 border rounded bg-muted/50 text-center">
                        Nenhuma questão cadastrada. Vá em "Questões" para criar.
                      </div>
                    ) : (
                      <div className="border rounded-lg p-4 max-h-64 overflow-y-auto space-y-2">
                        {questions.map((question) => (
                          <div key={question.id} className="flex items-start space-x-2 p-2 hover:bg-accent rounded">
                            <Checkbox 
                              id={`q-${question.id}`} 
                              checked={selectedQuestions.includes(question.id)}
                              onCheckedChange={() => toggleQuestion(question.id)}
                            />
                            <Label htmlFor={`q-${question.id}`} className="flex-1 font-normal cursor-pointer">
                              <div className="flex items-center gap-2 mb-1">
                                <Badge variant="outline" className="text-xs">{question.subject}</Badge>
                                <Badge variant="secondary" className="text-xs">{question.difficulty}</Badge>
                              </div>
                              <p className="text-sm text-muted-foreground line-clamp-2">{question.content}</p>
                            </Label>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <DialogFooter><Button type="submit">{editingExam ? "Salvar" : "Criar"}</Button></DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Lista de Simulados */}
        {exams.length === 0 && !isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <FileText className="h-12 w-12 mb-4 opacity-20" />
            <p>Nenhum simulado criado.</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {exams.map((exam) => {
              const status = getExamStatus(exam);
              return (
                <Card key={exam.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-xl mb-2">{exam.title}</CardTitle>
                        <CardDescription className="line-clamp-2">{exam.description}</CardDescription>
                      </div>
                      <Badge variant={status.variant}>{status.label}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Users className="h-4 w-4" /> <span>{getClassName(exam.classId)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <FileText className="h-4 w-4" /> <span>{exam.questions.length} questões</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Clock className="h-4 w-4" /> <span>{exam.timeLimit} min</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="h-4 w-4" /> 
                        <span className="text-xs">
                          {new Date(exam.startDate).toLocaleDateString()} - {new Date(exam.endDate).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex gap-2 pt-2">
                        <Button variant="outline" size="sm" className="flex-1" onClick={() => handleEdit(exam)}>
                          <Edit className="h-4 w-4 mr-2" /> Editar
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(exam.id)}>
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
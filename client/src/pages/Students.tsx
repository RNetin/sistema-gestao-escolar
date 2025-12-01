import React, { useState, useEffect } from "react";
import DashboardLayout from "../components/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Student, Class } from "../types";
import { Plus, Search, Edit, Trash2, Mail, UserCircle } from "lucide-react";
import { toast } from "sonner";

export default function Students() {
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  
  // CORREÇÃO AQUI: Inicializa lendo o parâmetro 'class' da URL
  const [selectedClass, setSelectedClass] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("class") || "all";
  });

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    classId: "",
    nickname: "",
    photoConsent: false,
  });

  useEffect(() => {
    loadData();
  }, []);

  // Esse efeito roda sempre que os dados ou o filtro mudam
  useEffect(() => {
    filterStudents();
  }, [students, searchTerm, selectedClass]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      // Busca tudo do servidor
      const [classesRes, studentsRes] = await Promise.all([
        fetch("/api/classes"),
        fetch("/api/students")
      ]);
      const classesData = await classesRes.json();
      const studentsData = await studentsRes.json();
      
      setClasses(classesData);
      setStudents(studentsData);
    } catch (error) {
      toast.error("Erro ao carregar dados");
    } finally {
      setIsLoading(false);
    }
  };

  const filterStudents = () => {
    let filtered = students;
    
    // Filtro de texto
    if (searchTerm) {
      filtered = filtered.filter(s => 
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        s.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Filtro de turma (aqui é onde a mágica acontece)
    if (selectedClass !== "all") {
      filtered = filtered.filter(s => s.classId === selectedClass);
    }
    
    setFilteredStudents(filtered);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.classId) {
      toast.error("Preencha os campos obrigatórios");
      return;
    }

    try {
      const url = editingStudent ? `/api/students/${editingStudent.id}` : "/api/students";
      const method = editingStudent ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!response.ok) throw new Error();
      
      const savedStudent = await response.json();

      if (editingStudent) {
        setStudents(prev => prev.map(s => s.id === savedStudent.id ? savedStudent : s));
        toast.success("Aluno atualizado!");
      } else {
        setStudents(prev => [...prev, savedStudent]);
        toast.success("Aluno cadastrado!");
      }

      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      toast.error("Erro ao salvar aluno");
    }
  };

  const handleEdit = (student: Student) => {
    setEditingStudent(student);
    setFormData({
      name: student.name,
      email: student.email,
      classId: student.classId,
      nickname: student.nickname || "",
      photoConsent: student.photoConsent,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (studentId: string) => {
    if (!confirm("Tem certeza que deseja excluir este aluno?")) return;
    try {
      const response = await fetch(`/api/students/${studentId}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      setStudents(prev => prev.filter(s => s.id !== studentId));
      toast.success("Aluno excluído");
    } catch (error) {
      toast.error("Erro ao excluir aluno");
    }
  };

  const resetForm = () => {
    setFormData({ name: "", email: "", classId: "", nickname: "", photoConsent: false });
    setEditingStudent(null);
  };

  const getClassName = (classId: string) => {
    return classes.find((c) => c.id === classId)?.name || "N/A";
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Alunos</h1>
          <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if(!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button><Plus className="mr-2 h-4 w-4" /> Novo Aluno</Button>
            </DialogTrigger>
            <DialogContent>
              <form onSubmit={handleSubmit}>
                <DialogHeader>
                  <DialogTitle>{editingStudent ? "Editar Aluno" : "Novo Aluno"}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nome Completo *</Label>
                    <Input id="name" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">E-mail *</Label>
                    <Input id="email" type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} required />
                  </div>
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
                    <Label htmlFor="nickname">Apelido</Label>
                    <Input id="nickname" value={formData.nickname} onChange={(e) => setFormData({...formData, nickname: e.target.value})} />
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="photoConsent" checked={formData.photoConsent} onCheckedChange={(c) => setFormData({...formData, photoConsent: c as boolean})} />
                    <Label htmlFor="photoConsent">Consentimento de foto</Label>
                  </div>
                </div>
                <DialogFooter><Button type="submit">{editingStudent ? "Salvar Alterações" : "Cadastrar"}</Button></DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex gap-4">
          <Input placeholder="Buscar..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="max-w-sm" />
          {/* O valor deste Select agora começa sincronizado com a URL */}
          <Select value={selectedClass} onValueChange={setSelectedClass}>
            <SelectTrigger className="w-[200px]"><SelectValue placeholder="Filtrar por turma" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as turmas</SelectItem>
              {classes.map((c) => (<SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>))}
            </SelectContent>
          </Select>
        </div>

        {/* Lista de Alunos */}
        {filteredStudents.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <UserCircle className="h-12 w-12 mb-4 opacity-20" />
            <p>Nenhum aluno encontrado {selectedClass !== 'all' ? 'nesta turma' : ''}.</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredStudents.map((student) => (
              <Card key={student.id}>
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <Avatar className="h-16 w-16">
                      <AvatarImage src={student.photo || ""} />
                      <AvatarFallback>{student.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold truncate">{student.name}</h3>
                      <p className="text-sm text-muted-foreground truncate">{student.email}</p>
                      <Badge variant="outline" className="mt-1">{getClassName(student.classId)}</Badge>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <Button variant="outline" size="sm" className="flex-1" onClick={() => handleEdit(student)}>
                      <Edit className="h-4 w-4 mr-2" /> Editar
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(student.id)}>
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
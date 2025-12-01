import express from "express";
import { createServer } from "http";
import path from "path";
import { fileURLToPath } from "url";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper para formatar questões (Banco MAIÚSCULO -> Front minúsculo)
const formatQuestionForFrontend = (q: any) => ({
  ...q,
  type: q.type === 'MULTIPLE_CHOICE' ? 'multiple_choice' : 'essay',
  difficulty: q.difficulty.toLowerCase(),
  options: Array.isArray(q.options) ? q.options : [] 
});

// Função para garantir que usuários demo existam ao iniciar
async function seedDemoUsers() {
  try {
    // 1. Professor
    const teacher = await prisma.user.findUnique({ where: { email: "prof@escola.com" } });
    if (!teacher) await prisma.user.create({ data: { name: "Prof. Padrão", email: "prof@escola.com", password: "123", role: "TEACHER" } });

    // 2. Admin
    const admin = await prisma.user.findUnique({ where: { email: "admin@escola.com" } });
    if (!admin) await prisma.user.create({ data: { name: "Administrador", email: "admin@escola.com", password: "123", role: "ADMIN" } });

    // 3. Coordenador
    const coord = await prisma.user.findUnique({ where: { email: "coord@escola.com" } });
    if (!coord) await prisma.user.create({ data: { name: "Coordenador", email: "coord@escola.com", password: "123", role: "COORDINATOR" } });

    console.log("Usuários demo verificados/criados com sucesso.");
  } catch (error) {
    console.error("Erro ao criar usuários demo:", error);
  }
}

async function startServer() {
  const app = express();
  const server = createServer(app);

  app.use(express.json());

  // Cria usuários de teste se não existirem
  await seedDemoUsers();

  
  // AUTENTICAÇÃO
  
  
  // Login Real
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;

      // 1. Tenta achar como Usuário (Prof, Admin, Coord)
      const user = await prisma.user.findUnique({ where: { email } });
      if (user) {
        if (user.password !== password) return res.status(401).json({ error: "Senha incorreta" });
        return res.json({ ...user, token: "fake-jwt-token" });
      }

      // 2. Tenta achar como Aluno
      const student = await prisma.student.findUnique({ where: { email } });
      if (student) {
        // Aluno usa senha fixa 'aluno123' na demo
        if (password !== "aluno123") return res.status(401).json({ error: "Senha incorreta" });
        return res.json({ ...student, role: "student", token: "fake-jwt-token" });
      }

      res.status(404).json({ error: "Usuário não encontrado" });
    } catch (error) {
      res.status(500).json({ error: "Erro no login" });
    }
  });

  // Identificação do Aluno (Simulação de sessão)
  app.get("/api/auth/me", async (req, res) => {
    try {
      const email = req.query.email as string;
      const student = await prisma.student.findUnique({ where: { email }, include: { class: true } });
      if (!student) return res.status(404).json({ error: "Não encontrado" });
      res.json(student);
    } catch { res.status(500).json({ error: "Erro" }); }
  });

 
  // DASHBOARDS
  

  // Dashboard do Professor (Geral)
  app.get("/api/dashboard", async (req, res) => {
    try {
      const totalStudents = await prisma.student.count();
      const totalClasses = await prisma.class.count();
      const totalExams = await prisma.exam.count();
      const assessments = await prisma.carometerAssessment.findMany();
      
      let averageScore = 0;
      if (assessments.length > 0) {
        let totalPoints = 0;
        assessments.forEach(a => { 
          totalPoints += (a.attendance + a.participation + a.responsibility + a.sociability) / 4 * 2; 
        });
        averageScore = parseFloat((totalPoints / assessments.length).toFixed(1));
      }
      
      const lastStudents = await prisma.student.findMany({ take: 3, orderBy: { createdAt: 'desc' }, include: { class: true } });
      const recentActivity = lastStudents.map(s => ({
        action: "Novo aluno", details: `${s.name} - ${s.class.name}`, timestamp: s.createdAt
      }));

      // Alertas simples
      const alerts = [];
      if(totalStudents > 0 && assessments.length === 0) alerts.push({ type: "warning", message: "Nenhuma avaliação realizada ainda." });

      res.json({ totalStudents, totalClasses, totalExams, averageScore, recentActivity, alerts });
    } catch { res.status(500).json({ error: "Erro" }); }
  });

  // Dashboard do Aluno (Pessoal + Calendário)
  app.get("/api/student/dashboard/:id", async (req, res) => {
    try {
      const { id } = req.params;
      
      const student = await prisma.student.findUnique({
        where: { id },
        include: { assessments: true, class: true }
      });

      if (!student) return res.status(404).json({ error: "Aluno não encontrado" });

      // Cálculos de Média e Assiduidade
      let averageScore = 0;
      let attendance = 0;
      if (student.assessments.length > 0) {
        let totalScore = 0;
        let totalAttendance = 0;
        student.assessments.forEach(a => {
          totalScore += (a.attendance + a.participation + a.responsibility + a.sociability) / 4 * 2;
          totalAttendance += a.attendance;
        });
        averageScore = parseFloat((totalScore / student.assessments.length).toFixed(1));
        attendance = Math.round((totalAttendance / (student.assessments.length * 5)) * 100);
      }

      const now = new Date();
      
      // Busca TODAS as provas da turma (para o calendário)
      const allExams = await prisma.exam.findMany({
        where: { classId: student.classId },
        include: { submissions: { where: { studentId: id } } },
        orderBy: { startDate: 'asc' }
      });

      // Filtra pendentes (futuras e não entregues)
      const pendingExams = allExams.filter(e => new Date(e.endDate) >= now && e.submissions.length === 0);
      const nextExam = pendingExams.length > 0 ? pendingExams[0] : null;

      // Formata dados para o calendário
      const calendarExams = allExams.map(e => ({
        id: e.id,
        title: e.title,
        date: e.startDate, 
        isSubmitted: e.submissions.length > 0
      }));

      res.json({
        studentName: student.name,
        className: student.class.name,
        averageScore,
        attendance,
        pendingExamsCount: pendingExams.length,
        nextExamTitle: nextExam ? nextExam.title : "Nenhuma prova agendada",
        nextExamDate: nextExam ? nextExam.startDate : null,
        calendarExams, // <--- Importante para o calendário
        recentActivity: []
      });

    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Erro ao carregar dashboard do aluno" });
    }
  });

 
  // CRUDs (TURMAS, ALUNOS, QUESTÕES)
 

  // --- TURMAS ---
  app.get("/api/classes", async (req, res) => { try { res.json(await prisma.class.findMany()); } catch { res.status(500).json({error: "Erro"}); } });
  app.post("/api/classes", async (req, res) => { try { let teacher = await prisma.user.findFirst({ where: { role: 'TEACHER' } }); if (!teacher) teacher = await prisma.user.create({ data: { name: "Prof. Padrão", email: "prof@escola.com", password: "123", role: "TEACHER" } }); res.json(await prisma.class.create({ data: { ...req.body, year: parseInt(req.body.year), teacherId: teacher.id } })); } catch { res.status(500).json({error: "Erro"}); } });
  app.put("/api/classes/:id", async (req, res) => { try { res.json(await prisma.class.update({ where: { id: req.params.id }, data: { ...req.body, year: parseInt(req.body.year) } })); } catch { res.status(500).json({error: "Erro"}); } });
  app.delete("/api/classes/:id", async (req, res) => { try { await prisma.class.delete({ where: { id: req.params.id } }); res.json({ success: true }); } catch { res.status(500).json({error: "Erro"}); } });

  // --- ALUNOS ---
  app.get("/api/students", async (req, res) => { const where = req.query.classId && req.query.classId !== "all" ? { classId: req.query.classId as string } : {}; res.json(await prisma.student.findMany({ where, orderBy: { name: 'asc' }, include: { assessments: true } })); });
  app.post("/api/students", async (req, res) => { try { res.json(await prisma.student.create({ data: { ...req.body, photo: req.body.photo || `https://api.dicebear.com/7.x/avataaars/svg?seed=${req.body.name}` } })); } catch { res.status(500).json({error: "Erro"}); } });
  app.put("/api/students/:id", async (req, res) => { try { res.json(await prisma.student.update({ where: { id: req.params.id }, data: req.body })); } catch { res.status(500).json({error: "Erro"}); } });
  app.delete("/api/students/:id", async (req, res) => { try { await prisma.student.delete({ where: { id: req.params.id } }); res.json({ success: true }); } catch { res.status(500).json({error: "Erro"}); } });

  // --- QUESTÕES ---
  app.get("/api/questions", async (req, res) => { try { const questions = await prisma.question.findMany({ orderBy: { createdAt: 'desc' } }); res.json(questions.map(formatQuestionForFrontend)); } catch { res.status(500).json({error: "Erro"}); } });
  app.post("/api/questions", async (req, res) => { try { const q = await prisma.question.create({ data: { ...req.body, type: req.body.type === 'multiple_choice' ? 'MULTIPLE_CHOICE' : 'ESSAY', difficulty: req.body.difficulty.toUpperCase(), correctAnswer: String(req.body.correctAnswer) } }); res.json(formatQuestionForFrontend(q)); } catch { res.status(500).json({error: "Erro"}); } });
  app.put("/api/questions/:id", async (req, res) => { try { const q = await prisma.question.update({ where: { id: req.params.id }, data: { ...req.body, type: req.body.type === 'multiple_choice' ? 'MULTIPLE_CHOICE' : 'ESSAY', difficulty: req.body.difficulty.toUpperCase(), correctAnswer: String(req.body.correctAnswer) } }); res.json(formatQuestionForFrontend(q)); } catch { res.status(500).json({error: "Erro"}); } });
  app.delete("/api/questions/:id", async (req, res) => { try { await prisma.question.delete({ where: { id: req.params.id } }); res.json({ success: true }); } catch { res.status(500).json({error: "Erro"}); } });

  
  // SIMULADOS E PROVAS
  

  // Rotas do Professor (CRUD)
  app.get("/api/exams", async (req, res) => { try { const exams = await prisma.exam.findMany({ include: { questions: { include: { question: true } } }, orderBy: { createdAt: 'desc' } }); res.json(exams); } catch { res.status(500).json({ error: "Erro" }); } });
  app.post("/api/exams", async (req, res) => { try { const data = req.body; const creator = await prisma.user.findFirst(); res.json(await prisma.exam.create({ data: { title: data.title, description: data.description, classId: data.classId, timeLimit: parseInt(data.timeLimit), shuffleQuestions: data.shuffleQuestions, shuffleOptions: data.shuffleOptions, startDate: new Date(data.startDate), endDate: new Date(data.endDate), createdById: creator?.id || "", questions: { create: data.questions.map((q: any) => ({ question: { connect: { id: q.id } } })) } } })); } catch { res.status(500).json({ error: "Erro" }); } });
  app.put("/api/exams/:id", async (req, res) => { try { const { id } = req.params; const data = req.body; await prisma.examQuestion.deleteMany({ where: { examId: id } }); res.json(await prisma.exam.update({ where: { id }, data: { title: data.title, description: data.description, classId: data.classId, timeLimit: parseInt(data.timeLimit), shuffleQuestions: data.shuffleQuestions, shuffleOptions: data.shuffleOptions, startDate: new Date(data.startDate), endDate: new Date(data.endDate), questions: { create: data.questions.map((q: any) => ({ question: { connect: { id: q.id } } })) } } })); } catch { res.status(500).json({ error: "Erro" }); } });
  app.delete("/api/exams/:id", async (req, res) => { try { await prisma.examQuestion.deleteMany({ where: { examId: req.params.id } }); await prisma.exam.delete({ where: { id: req.params.id } }); res.json({ success: true }); } catch { res.status(500).json({ error: "Erro" }); } });

  // Rotas do Aluno (Listar e Submeter)
  app.get("/api/student/exams", async (req, res) => { try { const classId = req.query.classId as string; const studentId = req.query.studentId as string; if (!classId) return res.json([]); const exams = await prisma.exam.findMany({ where: { classId }, include: { questions: { include: { question: true } }, submissions: { where: { studentId: studentId } } }, orderBy: { startDate: 'desc' } }); const formattedExams = exams.map(exam => ({ ...exam, questions: exam.questions.map(eq => ({ ...eq, question: formatQuestionForFrontend(eq.question) })), isSubmitted: exam.submissions.length > 0 })); res.json(formattedExams); } catch { res.status(500).json({ error: "Erro" }); } });
  app.post("/api/student/exams/submit", async (req, res) => { try { const { examId, studentId, answers } = req.body; const existing = await prisma.examSubmission.findFirst({ where: { examId, studentId } }); if (existing) return res.status(400).json({ error: "Já enviada" }); res.json(await prisma.examSubmission.create({ data: { examId, studentId, answers, status: "submitted", startedAt: new Date(), submittedAt: new Date() } })); } catch { res.status(500).json({ error: "Erro" }); } });

  
  // CARÔMETRO E RELATÓRIOS
  
  app.post("/api/carometer/assessments", async (req, res) => { try { const { studentId, classId, criteria, comments, status } = req.body; let carometer = await prisma.carometer.findFirst({ where: { classId: classId } }); if (!carometer) carometer = await prisma.carometer.create({ data: { classId, date: new Date() } }); await prisma.carometerAssessment.deleteMany({ where: { carometerId: carometer.id, studentId: studentId } }); res.json(await prisma.carometerAssessment.create({ data: { carometerId: carometer.id, studentId, attendance: criteria.attendance, participation: criteria.participation, responsibility: criteria.responsibility, sociability: criteria.sociability, comments, status } })); } catch { res.status(500).json({ error: "Erro" }); } });
  
  app.get("/api/reports/student/:id", async (req, res) => { try { const { id } = req.params; const student = await prisma.student.findUnique({ where: { id }, include: { assessments: true, class: true } }); if (!student) return res.status(404).json({ error: "Aluno não encontrado" }); const total = student.assessments.length; let avgs = { attendance: 0, participation: 0, responsibility: 0, sociability: 0 }; if (total > 0) { student.assessments.forEach(a => { avgs.attendance += a.attendance; avgs.participation += a.participation; avgs.responsibility += a.responsibility; avgs.sociability += a.sociability; }); Object.keys(avgs).forEach(k => (avgs as any)[k] /= total); } res.json({ studentId: student.id, studentName: student.name, className: student.class.name, averageScore: (avgs.attendance + avgs.participation + avgs.responsibility + avgs.sociability) / 4 * 2, attendance: Math.round((avgs.attendance / 5) * 100), carometer: avgs, exams: [], trend: "stable", period: { start: new Date(), end: new Date() } }); } catch { res.status(500).json({ error: "Erro" }); } });

  
  // SERVING STATIC FILES
  
  const staticPath = process.env.NODE_ENV === "production" ? path.resolve(__dirname, "public") : path.resolve(__dirname, "..", "dist", "public");
  app.use(express.static(staticPath));
  app.get("*", (req, res) => { if (!req.path.startsWith("/api")) res.sendFile(path.join(staticPath, "index.html")); });
  
  const port = process.env.PORT || 3001;
  server.listen(port, () => console.log(`Server running on http://localhost:${port}/`));
}

startServer().catch(console.error);
import { Switch, Route, Redirect } from "wouter";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import Login from "./pages/Login";
import Register from "./pages/Register";
import NotFound from "./pages/NotFound";
import Home from "./pages/Home"; // Importando a Home

// Páginas Gerais
import Settings from "./pages/Settings";

// Páginas do Professor
import Dashboard from "./pages/Dashboard";
import Classes from "./pages/Classes";
import Students from "./pages/Students";
import Questions from "./pages/Questions";
import Exams from "./pages/Exams";
import Carometer from "./pages/Carometer";
import Reports from "./pages/Reports";

// Páginas do Aluno
import StudentDashboard from "./pages/StudentDashboard";
import MyExams from "./pages/MyExams";
import StudentReports from "./pages/StudentReports";

// Componente para proteger rotas (só deixa entrar se estiver logado)
function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return null;

  if (!isAuthenticated) {
    return <Redirect to="/login" />;
  }

  return <Component />;
}

function Router() {
  return (
    <Switch>
      {/* Rota Pública Principal */}
      <Route path="/" component={Home} />
      
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      
      {/* Rotas Protegidas (Sistema) */}
      <Route path="/settings" component={() => <ProtectedRoute component={Settings} />} />

      {/* Rotas do Professor */}
      <Route path="/dashboard" component={() => <ProtectedRoute component={Dashboard} />} />
      <Route path="/classes" component={() => <ProtectedRoute component={Classes} />} />
      <Route path="/students" component={() => <ProtectedRoute component={Students} />} />
      <Route path="/questions" component={() => <ProtectedRoute component={Questions} />} />
      <Route path="/exams" component={() => <ProtectedRoute component={Exams} />} />
      <Route path="/carometer" component={() => <ProtectedRoute component={Carometer} />} />
      <Route path="/reports" component={() => <ProtectedRoute component={Reports} />} />

      {/* Rotas do Aluno */}
      <Route path="/student-dashboard" component={() => <ProtectedRoute component={StudentDashboard} />} />
      <Route path="/my-exams" component={() => <ProtectedRoute component={MyExams} />} />
      <Route path="/my-reports" component={() => <ProtectedRoute component={StudentReports} />} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router />
        <Toaster />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
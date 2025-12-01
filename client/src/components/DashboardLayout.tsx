import React, { useState } from "react";
import { useLocation, Link } from "wouter";
import { useAuth } from "../contexts/AuthContext";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  FileText,
  BarChart2,
  Settings,
  LogOut,
  Menu,
  X,
  BookOpen,
  ClipboardCheck,
  Trophy,
} from "lucide-react";
import { Button } from "./ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { cn } from "@/lib/utils";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!user) return null;

  const handleLogout = () => {
    logout();
    setLocation("/login");
  };

  const handleSettings = () => {
    setLocation("/settings");
    setSidebarOpen(false);
  };

  const isStudent = user.role === "student";

  // Menu do Professor
  const teacherLinks = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/classes", label: "Turmas", icon: BookOpen },
    { href: "/students", label: "Alunos", icon: Users },
    { href: "/questions", label: "Questões", icon: FileText },
    { href: "/exams", label: "Simulados", icon: GraduationCap },
    { href: "/carometer", label: "Carômetro", icon: ClipboardCheck },
    { href: "/reports", label: "Relatórios", icon: BarChart2 },
  ];

  // Menu do Aluno
  const studentLinks = [
    { href: "/student-dashboard", label: "Meu Painel", icon: LayoutDashboard },
    { href: "/my-exams", label: "Meus Exames", icon: FileText },
    { href: "/my-reports", label: "Meu Boletim", icon: Trophy },
  ];

  const links = isStudent ? studentLinks : teacherLinks;

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile Header - Restaurado ao padrão original (Fixed) */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-card border-b border-border px-4 py-3 flex items-center justify-between">
        <h1 className="text-lg font-bold">Centro Educa Mais</h1>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setSidebarOpen(!sidebarOpen)}
        >
          {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {/* Sidebar - Restaurada ao padrão original (Aside + Fixed) */}
      <aside
        className={cn(
          "fixed top-0 left-0 z-40 h-screen w-64 bg-card border-r border-border transition-transform duration-300",
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-6 border-b border-border">
            <h1 className="text-xl font-bold text-primary flex items-center gap-2">
              <GraduationCap className="h-6 w-6" />
              Centro Educa Mais
            </h1>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            {links.map((link) => {
              const Icon = link.icon;
              const isActive = location === link.href;
              return (
                <Link key={link.href} href={link.href}>
                  <a
                    className={cn(
                      "flex items-center gap-3 px-3 py-2 rounded-lg transition-colors",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                    )}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="font-medium">{link.label}</span>
                  </a>
                </Link>
              );
            })}
          </nav>

          {/* User Profile & Actions - Restaurado no rodapé */}
          <div className="p-4 border-t border-border space-y-3">
            <div className="flex items-center gap-3 px-1">
              <Avatar>
                <AvatarImage src={user.avatar} alt={user.name} />
                <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{user.name}</p>
                <p className="text-xs text-muted-foreground truncate capitalize">
                  {user.role === 'student' ? 'Aluno' : 'Professor'}
                </p>
              </div>
            </div>

            <div className="grid gap-1">
               <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-muted-foreground"
                onClick={handleSettings}
              >
                <Settings className="h-4 w-4 mr-2" />
                Configurações
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start text-red-500 hover:text-red-600 hover:bg-red-50"
                onClick={handleLogout}
              >
                <LogOut className="h-4 w-4 mr-2" />
                Sair
              </Button>
            </div>
          </div>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content - Restaurado padding original */}
      <main className="lg:pl-64 pt-16 lg:pt-0">
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
};

export default DashboardLayout;
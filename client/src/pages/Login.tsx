import React, { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "../contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, GraduationCap } from "lucide-react";

export default function Login() {
  const [, setLocation] = useLocation();
  const { login, isLoading: authLoading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Por favor, preencha todos os campos");
      return;
    }
    setIsSubmitting(true);
    try {
      await login(email, password);
      toast.success("Login realizado com sucesso!");
      
      if (email.includes("aluno")) {
        setLocation("/student-dashboard");
      } else {
        setLocation("/dashboard");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao fazer login");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoLogin = async (role: string) => {
    const demoCredentials: Record<string, { email: string; password: string }> = {
      admin: { email: "admin@escola.com", password: "123" },
      coordinator: { email: "coord@escola.com", password: "123" },
      teacher: { email: "prof@escola.com", password: "123" },
      student: { email: "aluno@escola.com", password: "aluno123" },
    };

    const creds = demoCredentials[role];
    if (creds) {
      setEmail(creds.email);
      setPassword(creds.password);
      
      setIsSubmitting(true);
      try {
        await login(creds.email, creds.password);
        toast.success(`Bem-vindo, ${role}`);
        
        if (role === 'student') {
          setLocation("/student-dashboard");
        } else {
          setLocation("/dashboard");
        }
      } catch (error) {
        toast.error(`Erro ao logar como ${role}. Verifique se o servidor está rodando.`);
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50 p-4 md:p-8">
      {/* Container Principal Limitado */}
      <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-8 items-stretch">
        
        {/* Coluna da Imagem - Agora com altura dinâmica */}
        <div className="hidden lg:block relative h-full min-h-[600px] rounded-2xl overflow-hidden shadow-2xl border border-white/20">
            {/* Overlay sutil para garantir contraste se tiver texto, ou apenas estética */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent z-10" />
            
            <img 
                src="/hero-education.png" 
                alt="Sistema Educacional" 
                // 'absolute inset-0' + 'h-full' faz a imagem esticar para preencher o container pai
                // 'object-cover' garante que ela não distorça
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 hover:scale-105" 
            />
            
            {/* Texto decorativo sobre a imagem (Opcional, dá um toque profissional) */}
            <div className="absolute bottom-0 left-0 p-8 z-20 text-white">
                <h3 className="text-2xl font-bold mb-2">Transformando a Educação</h3>
                <p className="text-white/90">Gestão simplificada para um futuro brilhante.</p>
            </div>
        </div>

        {/* Coluna do Formulário */}
        <div className="w-full flex flex-col justify-center">
          <div className="max-w-md mx-auto w-full">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-primary rounded-2xl mb-4 shadow-lg shadow-primary/20">
                <GraduationCap className="h-8 w-8 text-primary-foreground" />
              </div>
              <h1 className="text-3xl font-bold mb-2 tracking-tight text-slate-900">Bem-vindo de volta</h1>
              <p className="text-muted-foreground">Sistema Educacional Centro Educa Mais</p>
            </div>

            <Card className="border-slate-200 shadow-xl">
              <CardHeader className="space-y-1">
                <CardTitle className="text-2xl">Entrar</CardTitle>
                <CardDescription>
                  Digite suas credenciais para acessar o sistema
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">E-mail</Label>
                    <Input 
                        id="email" 
                        type="email" 
                        placeholder="seu@email.com" 
                        value={email} 
                        onChange={(e) => setEmail(e.target.value)} 
                        disabled={isSubmitting} 
                        required 
                        className="h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Senha</Label>
                    <Input 
                        id="password" 
                        type="password" 
                        placeholder="••••••••" 
                        value={password} 
                        onChange={(e) => setPassword(e.target.value)} 
                        disabled={isSubmitting} 
                        required 
                        className="h-11"
                    />
                  </div>
                  <Button type="submit" className="w-full h-11 text-base" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Entrando...</>
                    ) : (
                      "Entrar na Plataforma"
                    )}
                  </Button>
                </form>

                <div className="mt-8">
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t border-slate-200" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-white px-2 text-muted-foreground font-medium">
                        Acesso Rápido (Demo)
                      </span>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3 mt-6">
                    <Button variant="outline" className="h-auto py-3 flex flex-col gap-1 hover:bg-slate-50 hover:text-primary border-slate-200" onClick={() => handleDemoLogin("teacher")} disabled={isSubmitting}>
                        <span className="font-semibold">Professor</span>
                        <span className="text-[10px] text-muted-foreground font-normal">Acesso docente</span>
                    </Button>
                    <Button variant="outline" className="h-auto py-3 flex flex-col gap-1 hover:bg-slate-50 hover:text-primary border-slate-200" onClick={() => handleDemoLogin("student")} disabled={isSubmitting}>
                        <span className="font-semibold">Aluno</span>
                        <span className="text-[10px] text-muted-foreground font-normal">Área do estudante</span>
                    </Button>
                    <Button variant="outline" className="h-auto py-3 flex flex-col gap-1 hover:bg-slate-50 hover:text-primary border-slate-200" onClick={() => handleDemoLogin("coordinator")} disabled={isSubmitting}>
                        <span className="font-semibold">Coordenação</span>
                        <span className="text-[10px] text-muted-foreground font-normal">Gestão escolar</span>
                    </Button>
                    <Button variant="outline" className="h-auto py-3 flex flex-col gap-1 hover:bg-slate-50 hover:text-primary border-slate-200" onClick={() => handleDemoLogin("admin")} disabled={isSubmitting}>
                        <span className="font-semibold">Admin</span>
                        <span className="text-[10px] text-muted-foreground font-normal">Acesso total</span>
                    </Button>
                  </div>
                </div>
                
                <div className="mt-6 text-center text-sm text-muted-foreground">
                  <p>Não tem uma conta?</p>
                  <Button variant="link" className="p-0 h-auto font-semibold text-primary hover:underline" onClick={() => setLocation("/register")}>
                    Criar conta gratuitamente
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
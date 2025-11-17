
"use client";

import Logo from "@/components/logo";
import {Button} from "@/components/ui/button";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {useToast} from "@/hooks/use-toast";
import {getFirebaseAuth} from "@/lib/firebase";
import {createUserWithEmailAndPassword, updateProfile, GoogleAuthProvider, signInWithPopup} from "firebase/auth";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {useState} from "react";
import {Loader2} from "lucide-react";
import {Separator} from "@/components/ui/separator";
import {Checkbox} from "@/components/ui/checkbox";


export default function SignupPage() {
  const router = useRouter();
  const {toast} = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreedToTerms) {
      toast({
        variant: "destructive",
        title: "Termos não aceitos",
        description: "Você precisa aceitar os Termos de Uso e a Política de Privacidade para criar uma conta.",
      });
      return;
    }

    setIsLoading(true);
    try {
      const auth = getFirebaseAuth();
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);

      if (userCredential.user) {
        await updateProfile(userCredential.user, {
          displayName: name,
        });
      }

      toast({
        title: "Conta Criada!",
        description: "Sua conta foi criada com sucesso. Redirecionando...",
      });
      router.push("/");
    } catch (error) {
      console.error("Erro no cadastro:", error);
      toast({
        variant: "destructive",
        title: "Erro no Cadastro",
        description: error instanceof Error ? error.message : "Não foi possível criar a conta. Verifique seus dados e tente novamente.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    // Adicionamos esta verificação no início da função
    if (!agreedToTerms) {
      toast({
        variant: "destructive",
        title: "Termos não aceitos",
        description: "Você precisa aceitar os Termos de Uso e a Política de Privacidade para continuar.",
      });
      return; // Impede que o resto da função seja executado
    }

    setIsGoogleLoading(true);
    try {
      const auth = getFirebaseAuth();
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      router.push("/");
      toast({
        title: "Cadastro com Google",
        description: "Cadastro realizado com sucesso!",
      });
    } catch (error) {
      console.error("Erro no login com Google:", error);
      toast({
        variant: "destructive",
        title: "Erro no Cadastro com Google",
        description: error instanceof Error ? error.message : "Não foi possível fazer o cadastro com o Google. Tente novamente.",
      });
    } finally {
      setIsGoogleLoading(false);
    }
  };


  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mb-4 flex justify-center text-primary">
            <Logo large showText={false} />
          </div>
          <CardTitle>Crie sua conta</CardTitle>
          <CardDescription>
            É rápido e fácil. Comece a gerenciar a vida dos seus pets hoje mesmo.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSignup}>
            <div className="space-y-2">
              <Label htmlFor="name">Nome</Label>
              <Input
                id="name"
                placeholder="Seu nome completo"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isLoading || isGoogleLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="seu@email.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading || isGoogleLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                disabled={isLoading || isGoogleLoading}
              />
            </div>
            <div className="flex items-start space-x-3 mt-4">
              <Checkbox
                id="terms"
                checked={agreedToTerms}
                onCheckedChange={(checked) => setAgreedToTerms(Boolean(checked))}
                disabled={isLoading || isGoogleLoading}
                className="mt-1"
              />
              <Label htmlFor="terms" className="text-sm font-normal text-muted-foreground">
                  Eu li e concordo com os{" "}
                <Link href="/terms-of-service" className="underline hover:text-primary" target="_blank">
                    Termos de Uso
                </Link>
                {" "}e a{" "}
                <Link href="/privacy-policy-statement" className="underline hover:text-primary" target="_blank">
                    Política de Privacidade
                </Link>
                .
              </Label>
            </div>
            <Button type="submit" className="w-full" disabled={isLoading || isGoogleLoading || !agreedToTerms}>
              {isLoading ? <Loader2 className="animate-spin" /> : "Criar conta"}
            </Button>
          </form>
          <div className="my-4 flex items-center">
            <Separator className="flex-1" />
            <span className="mx-4 text-xs text-muted-foreground">OU</span>
            <Separator className="flex-1" />
          </div>
          <Button variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={isLoading || isGoogleLoading}>
            {isGoogleLoading ? <Loader2 className="animate-spin" /> : (
              <>
                <svg className="mr-2 h-4 w-4" viewBox="0 0 48 48">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0
                    14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.42-4.55H24v8.51h12.8c-.57 3.02-2.31 5.57-4.83
                    7.32l7.6 5.89c4.44-4.08 7.07-10.13 7.07-17.17z"></path>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92
                    16.46 0 20.12 0 24s.92 7.54 2.56 10.78l7.97-6.19z"></path>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.6-5.89c-2.13 1.45-4.84 2.3-7.9
                    2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                  <path fill="none" d="M0 0h48v48H0z"></path>
                </svg>
                  Cadastrar com Google
              </>
            )}
          </Button>
          <div className="mt-4 text-center text-sm">
            Já tem uma conta?{" "}
            <Link href="/login" className="underline">
              Faça login
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

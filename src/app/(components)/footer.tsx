
"use client";

import Link from "next/link";
import Logo from "@/components/logo";

export default function AppFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-12 pt-6 border-t border-border">
      <div className="container mx-auto flex flex-col md:flex-row justify-between items-center text-sm text-muted-foreground">
        <div className="flex items-center gap-2 mb-4 md:mb-0">
          <Logo showText={false} large={false} />
          <span>&copy; {currentYear} PetSignal. Todos os direitos reservados.</span>
        </div>
        <div className="flex gap-4">
          <Link href="/terms-of-service" className="hover:text-primary transition-colors">
            Termos de Uso
          </Link>
          <Link href="/privacy-policy-statement" className="hover:text-primary transition-colors">
            Política de Privacidade
          </Link>
        </div>
      </div>
    </footer>
  );
}

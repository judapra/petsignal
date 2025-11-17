
"use client";

import { usePathname } from "next/navigation";
import React from "react";
import { AuthProvider } from "@/hooks/use-auth";
import { PetProvider } from "@/context/pet-context";
import AppClientLayout from "./app-client-layout";

export default function AppProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthPage = ["/login", "/signup", "/terms-of-service", "/privacy-policy-statement"].includes(pathname);

  return (
    <AuthProvider>
      <PetProvider>
        {isAuthPage ? <>{children}</> : <AppClientLayout>{children}</AppClientLayout>}
      </PetProvider>
    </AuthProvider>
  );
}

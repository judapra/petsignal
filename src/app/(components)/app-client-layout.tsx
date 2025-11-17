
"use client";

import { usePathname } from "next/navigation";
import React from "react";
import Link from "next/link";
import {
  Settings,
  Home,
  PawPrint,
  LogOut,
  Stethoscope,
  Syringe,
  Microscope,
  Banknote,
  Droplets,
  LineChart,
  Pill,
} from "lucide-react";
import {
    Sidebar,
    SidebarContent,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuItem,
    SidebarMenuButton,
    SidebarProvider,
    SidebarInset,
    SidebarFooter,
    SidebarTrigger,
    SidebarSeparator,
} from "@/components/ui/sidebar";
import Logo from "@/components/logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/use-auth";
import AppFooter from "./footer";

export default function AppClientLayout({ children }: { children: React.ReactNode }) {
  const { user, handleLogout } = useAuth();
  const pathname = usePathname();

  const registroLinks = [
    {
      href: "/registros?tab=consultations",
      icon: Stethoscope,
      label: "Consultas",
    },
    { href: "/registros?tab=vaccines", icon: Syringe, label: "Vacinas" },
    { href: "/registros?tab=medications", icon: Pill, label: "Medicamentos" },
    { href: "/registros?tab=bath", icon: Droplets, label: "Banho e Tosa" },
    { href: "/registros?tab=exams", icon: Microscope, label: "Exames" },
    { href: "/registros?tab=expenses", icon: Banknote, label: "Despesas" },
  ];

  const getActiveTab = () => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      return params.get("tab");
    }
    return null;
  };
  
  const activeTab = getActiveTab();

  return (
    <SidebarProvider>
      <Sidebar variant="inset">
        <SidebarHeader>
          <Link href="/">
            <Logo />
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                className="font-headline text-lg"
                tooltip={{ children: "Início" }}
                isActive={pathname === "/"}
              >
                <Link href="/">
                  <Home />
                  <span>Início</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>

            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                className="font-headline text-lg"
                tooltip={{ children: "Meus Pets" }}
                isActive={pathname.startsWith("/pets")}
              >
                <Link href="/pets">
                  <PawPrint />
                  <span>Meus Pets</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>

            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                className="font-headline text-lg"
                tooltip={{ children: "Relatórios" }}
                isActive={pathname === "/reports"}
              >
                <Link href="/reports">
                  <LineChart />
                  <span>Relatórios</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>

            <SidebarSeparator />

            {registroLinks.map((link) => (
              <SidebarMenuItem key={link.label}>
                <SidebarMenuButton
                  asChild
                  className="font-headline text-lg"
                  tooltip={{ children: link.label }}
                  isActive={pathname === "/registros" && activeTab === link.href.split("=")[1]}
                >
                  <Link href={link.href}>
                    <link.icon />
                    <span>{link.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}

            <SidebarSeparator />

            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                className="font-headline text-lg"
                tooltip={{ children: "Configurações" }}
                isActive={pathname === "/settings"}
              >
                <Link href="/settings">
                  <Settings />
                  <span>Configurações</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                onClick={handleLogout}
                className="font-headline text-lg w-full justify-start"
                tooltip={{ children: "Sair" }}
              >
                <LogOut />
                <span>Sair</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
          <SidebarSeparator />
          <div className="flex items-center gap-2 p-2">
            <Avatar className="h-8 w-8">
              <AvatarImage
                src={user?.photoURL || undefined}
                alt={user?.displayName || "Usuário"}
              />
              <AvatarFallback>
                {user?.displayName?.charAt(0) || "U"}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col text-sm group-data-[collapsible=icon]:hidden">
              <span className="font-semibold text-primary">
                {user?.displayName || "Usuário"}
              </span>
              <span className="text-muted-foreground">{user?.email}</span>
            </div>
          </div>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <div className="p-4 sm:p-6 lg:p-8 flex flex-col min-h-screen">
          <div className="flex items-center justify-between md:hidden mb-4">
            <Link href="/">
              <Logo />
            </Link>
            <SidebarTrigger />
          </div>
          <main className="flex-grow">{children}</main>
          <AppFooter />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}


"use client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Plus,
  Heart,
  Syringe,
  Pill,
  Stethoscope,
  Calendar,
  Bell,
  Droplets,
  Microscope,
  Banknote,
  AlertTriangle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { AddPetProfileDialog } from "./add-pet-profile";
import React, { useMemo, useState, useEffect } from "react";
import {
  TooltipProvider,
  Tooltip as UITooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import AiDashboardCard from "./ai-dashboard-card";
import { generateRecurringExpenses } from "@/lib/utils";
import type { Pet } from "@/lib/types";

export default function DashboardPage({ pets }: { pets: Pet[] }) {
  const [processedPets, setProcessedPets] = useState<Pet[]>(pets);

  useEffect(() => {
    setProcessedPets(generateRecurringExpenses(pets));
  }, [pets]);

  const generalSummary = useMemo(() => {
    return {
      pets: processedPets.length,
      vaccines: processedPets.reduce(
        (sum, pet) =>
          sum +
          (pet.medicalHistory?.filter(
            (record) => record.type === "Vaccination"
          ).length || 0),
        0
      ),
      consultations: processedPets.reduce(
        (sum, pet) =>
          sum +
          (pet.medicalHistory?.filter(
            (record) => record.type === "Consultation"
          ).length || 0),
        0
      ),
      medications: processedPets.reduce(
        (sum, pet) =>
          sum +
          (pet.medicalHistory?.filter((record) => record.type === "Medication")
            .length || 0),
        0
      ),
      exams: processedPets.reduce(
        (sum, pet) => sum + (pet.examinations?.length || 0),
        0
      ),
      expenses: processedPets.reduce(
        (sum, pet) =>
          sum +
          (pet.expenses?.reduce((total, exp) => total + (exp.cost || 0), 0) || 0),
        0
      ),
    };
  }, [processedPets]);

  const statCards = [
    {
      title: "Meus Pets",
      value: String(generalSummary.pets),
      description: "Gerencie seus pets",
      icon: Heart,
      href: "/pets",
      iconBg: "bg-[#dae9fe]",
      iconColor: "text-[#aec8f9]",
    },
    {
      title: "Vacinas",
      value: String(generalSummary.vaccines),
      description: "Controle de vacinas",
      icon: Syringe,
      href: "/registros?tab=vaccines",
      iconBg: "bg-[#bceece]",
      iconColor: "text-[#6ac88c]",
    },
    {
      title: "Medicamentos",
      value: String(generalSummary.medications),
      description: "Medicações ativas",
      icon: Pill,
      href: "/registros?tab=medications",
      iconBg: "bg-[#edddfe]",
      iconColor: "text-[#d4aef8]",
    },
    {
      title: "Consultas",
      value: String(generalSummary.consultations),
      description: "Histórico médico",
      icon: Stethoscope,
      href: "/registros?tab=consultations",
      iconBg: "bg-[#ffedd5]",
      iconColor: "text-[#f49b67]",
    },
    {
      title: "Exames",
      value: String(generalSummary.exams),
      description: "Resultados de exames",
      icon: Microscope,
      href: "/registros?tab=exams",
      iconBg: "bg-[#d1f4f9]",
      iconColor: "text-[#84d8e3]",
    },
    {
      title: "Despesas",
      value: `R$ ${generalSummary.expenses.toFixed(2).replace(".", ",")}`,
      description: "Total gasto",
      icon: Banknote,
      href: "/registros?tab=expenses",
      iconBg: "bg-[#fef3c7]",
      iconColor: "text-[#f5b945]",
    },
  ];

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const thirtyDaysFromNow = new Date(today);
  thirtyDaysFromNow.setUTCDate(today.getUTCDate() + 30);

  const medicationsToday = processedPets.flatMap((pet) =>
    (pet.medicalHistory || [])
      .filter((record) => {
        if (record.type !== "Medication") return false;

        const startDate = new Date(record.date);
        startDate.setUTCHours(0, 0, 0, 0);

        if (record.isContinuous) {
          return startDate <= today;
        }

        if (record.endDate) {
          const endDate = new Date(record.endDate);
          endDate.setUTCHours(0, 0, 0, 0);
          return startDate <= today && today <= endDate;
        }

        // Fallback for records without endDate or isContinuous
        return startDate.getTime() === today.getTime();
      })
      .map((record) => {
        const dosageMatch =
          record.description?.match(
            /Dosagem:\s*([^,]+(?:[,.]\d+)?)\s*gramas?/i
          ) || record.description?.match(/Dosagem:\s*([0-9.,]+)/);
        const frequencyMatch = record.description?.match(/Frequência: (.*?)\./);
        const time = frequencyMatch ? frequencyMatch[1].trim() : "";
        // Remove the trailing dot from the dosage if it exists.
        const dosage = dosageMatch ?
          dosageMatch[1].trim().replace(/\.$/, "").trim() :
          "N/A";

        return {
          pet: pet.name,
          name: record.name,
          dosage: dosage,
          time: time || "Hoje",
        };
      })
  );

  const nextAppointments = processedPets
    .flatMap((pet) =>
      (pet.medicalHistory || [])
        .map((record) => {
          let eventDate: Date | null = null;
          let isRelevant = false;
          const eventType = record.type;
          let eventDescription = record.name;

          if (
            record.type === "Consultation" ||
            record.type === "BathAndGrooming"
          ) {
            const recordDate = new Date(record.date);
            recordDate.setUTCHours(0, 0, 0, 0);
            if (recordDate >= today && recordDate <= thirtyDaysFromNow) {
              eventDate = recordDate;
              isRelevant = true;
            }
          } else if (record.type === "Vaccination" && record.nextDueDate) {
            const nextDueDate = new Date(record.nextDueDate);
            nextDueDate.setUTCHours(0, 0, 0, 0);
            if (nextDueDate >= today && nextDueDate <= thirtyDaysFromNow) {
              eventDate = nextDueDate;
              eventDescription = `Próxima dose: ${record.name}`;
              isRelevant = true;
            }
          }

          if (isRelevant && eventDate) {
            return {
              type: eventType,
              description: eventDescription,
              pet: pet.name,
              date: eventDate.toLocaleDateString("pt-BR", { timeZone: "UTC" }),
              time: record.time,
              dateTime: eventDate.getTime(),
              isEmergency: record.isEmergency,
            };
          }
          return null;
        })
        .filter((item): item is NonNullable<typeof item> => item !== null)
    )
    .sort((a, b) => a.dateTime - b.dateTime);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold font-headline">Dashboard</h1>
          <p className="text-muted-foreground">Bem-vindo ao PetSignal</p>
        </div>
        <AddPetProfileDialog>
          <Button>
            <Plus className="mr-2 h-4 w-4" /> Novo Pet
          </Button>
        </AddPetProfileDialog>
      </div>

      {/* Stat Cards - Top Row */}
      <div className="grid gap-6 grid-cols-2 md:grid-cols-3">
        {statCards.map((card) => (
          <Link
            key={card.title}
            href={card.href}
            className="block hover:shadow-lg transition-shadow rounded-lg"
          >
            <Card>
              <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                <div className="space-y-1">
                  <CardTitle className="text-sm font-medium">
                    {card.title}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    {card.description}
                  </p>
                </div>
                <div className={`p-2 rounded-md ${card.iconBg}`}>
                  <card.icon className={`h-4 w-4 ${card.iconColor}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{card.value}</div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Main content grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          {pets.length > 0 && <AiDashboardCard pets={pets} />}
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" /> Medicações de Hoje
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {medicationsToday.length > 0 ? (
                medicationsToday.map((med, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between bg-secondary/50 p-3 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/10 rounded-md">
                        <Pill className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold">{med.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {med.pet} • {med.dosage}
                        </p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="font-mono text-sm">
                      {med.time}
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Nenhuma medicação para hoje.
                </p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" /> Próximos Compromissos
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {nextAppointments.length > 0 ? (
                nextAppointments.slice(0, 5).map((apt, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between bg-secondary/50 p-3 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/10 rounded-md">
                        {apt.type === "Consultation" ? (
                          <Stethoscope className="h-5 w-5 text-primary" />
                        ) : apt.type === "BathAndGrooming" ? (
                          <Droplets className="h-5 w-5 text-primary" />
                        ) : (
                          <Syringe className="h-5 w-5 text-primary" />
                        )}
                      </div>
                      <div>
                        <p className="font-semibold flex items-center gap-1">
                          {apt.isEmergency && (
                            <TooltipProvider>
                              <UITooltip>
                                <TooltipTrigger>
                                  <AlertTriangle className="h-4 w-4 text-destructive" />
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Emergência</p>
                                </TooltipContent>
                              </UITooltip>
                            </TooltipProvider>
                          )}
                          {apt.description}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {apt.pet}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge variant="secondary">{apt.date}</Badge>
                      {apt.time && (
                        <p className="text-xs text-muted-foreground mt-1">
                          {apt.time}
                        </p>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Nenhum compromisso futuro.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

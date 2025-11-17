
"use client";

import type {Pet, MedicalRecord, Examination, Expense, WeightLog} from "@/lib/types";
import {useMemo} from "react";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card";
import {
  Activity,
  Syringe,
  Pill,
  Stethoscope,
  Droplets,
  Microscope,
  Banknote,
  Scale
} from "lucide-react";

import {formatDistanceToNow} from "date-fns";
import {ptBR} from "date-fns/locale";

// Adicionando 'timestamp' ao tipo base para unificar todos os eventos.
type PetEvent = (MedicalRecord | Examination | Expense | WeightLog | Pet) & { timestamp?: string };

function formatTimestamp(timestamp?: string) {
  if (!timestamp || isNaN(new Date(timestamp).getTime())) {
    return "data indisponível";
  }
  return formatDistanceToNow(new Date(timestamp), {addSuffix: true, locale: ptBR});
}

function getIcon(event: PetEvent) {
  if ("type" in event && typeof event.type === "string") { // MedicalRecord
    switch (event.type) {
    case "Vaccination": return <Syringe className="h-5 w-5 text-blue-500" />;
    case "Medication": return <Pill className="h-5 w-5 text-green-500" />;
    case "Consultation": return <Stethoscope className="h-5 w-5 text-purple-500" />;
    case "BathAndGrooming": return <Droplets className="h-5 w-5 text-cyan-500" />;
    }
  }
  if ("results" in event) return <Microscope className="h-5 w-5 text-indigo-500" />; // Examination
  if ("item" in event) return <Banknote className="h-5 w-5 text-red-500" />; // Expense
  if ("weight" in event && typeof event.weight === "number" && "date" in event) return <Scale className="h-5 w-5 text-orange-500" />; // WeightLog
  return <Activity className="h-5 w-5 text-gray-500" />;
}

function renderEventDetails(event: PetEvent) {
  const isUpdate = event.updatedAt && event.updatedAt !== event.createdAt;
  const verb = isUpdate ? "atualizou" : "adicionou";
  const user = isUpdate ? event.updatedByName : event.createdByName;
  const userDisplay = user || "Usuário";

  let details = "";
  if ("type" in event && typeof event.type === "string") { // MedicalRecord
    details = `${verb} ${event.type.toLowerCase()}: ${event.name}`;
  } else if ("results" in event) { // Examination
    details = `${verb} o exame: ${event.name}`;
  } else if ("item" in event) { // Expense
    details = `${verb} a despesa: ${event.item}`;
  } else if ("weight" in event && typeof event.weight === "number" && "date" in event) { // WeightLog
    details = `${verb} um registro de peso: ${event.weight}kg`;
  } else {
    // This part handles Pet profile updates.
    if (isUpdate) {
      details = "atualizou o perfil do pet.";
    } else {
      details = "criou o perfil do pet.";
    }
  }

  return (
    <span>
      <span className="font-semibold">{userDisplay}</span> {details}
    </span>
  );
}

export default function ActivityLog({pet}: { pet: Pet }) {
  const allEvents = useMemo(() => {
    const basePetEvent: PetEvent = {
      ...pet,
      timestamp: pet.updatedAt || pet.createdAt || new Date(0).toISOString()
    };

    const history: PetEvent[] = [
      ...(pet.medicalHistory || []),
      ...(pet.examinations || []),
      ...(pet.weightHistory || []),
      ...(pet.expenses || []),
    ].map((event) => ({
      ...event,
      timestamp: event.updatedAt || event.createdAt || event.date,
    }));

    const combined: PetEvent[] = [basePetEvent, ...history];

    return combined
      .filter((event): event is PetEvent & { timestamp: string } => !!event.timestamp)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [pet]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Histórico de Atividades</CardTitle>
        <CardDescription>
          Veja todas as alterações e adições feitas no perfil de {pet.name}.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {allEvents.length > 0 ? (
          <div className="relative pl-6">
            <div className="absolute left-6 top-0 h-full w-0.5 bg-border -translate-x-1/2"></div>
            <ul className="space-y-8">
              {allEvents.map((event, index) => (
                <li key={`${("id" in event) ? event.id : "pet"}-${index}`} className="relative flex items-start gap-4">
                  <div className="absolute left-0 top-1.5 flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full bg-background">
                    <div className="flex h-5 w-5 items-center justify-center rounded-full bg-secondary">
                      {getIcon(event)}
                    </div>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground">
                      {formatTimestamp(event.timestamp)}
                    </p>
                    <p className="text-sm">
                      {renderEventDetails(event)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-center text-muted-foreground">
            Nenhuma atividade registrada ainda.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

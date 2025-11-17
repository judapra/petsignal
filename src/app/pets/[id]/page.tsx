
"use client";

import {notFound, useSearchParams, useRouter, useParams} from "next/navigation";
import Image from "next/image";
import {Badge} from "@/components/ui/badge";
import {Card, CardContent, CardHeader, CardTitle, CardFooter} from "@/components/ui/card";
import {Tabs, TabsContent, TabsList, TabsTrigger} from "@/components/ui/tabs";
import {
  PawPrint,
  Syringe,
  Microscope,
  Scale,
  Banknote,
  MapPin,
  Sparkles,
  Edit,
  Camera,
  Loader2,
  Droplets,
  Share2,
  History,
} from "lucide-react";
import MedicalRecords from "./(components)/medical-records";
import ExaminationRecords from "./(components)/examination-records";
import WeightChart from "./(components)/weight-chart";
import ExpenseTracker from "./(components)/expense-tracker";
import CareLocations from "./(components)/care-locations";
import AICareTips from "@/app/(components)/ai-care-tips";
import ActivityLog from "./(components)/activity-log";
import {calculateAge} from "@/lib/utils";
import {format} from "date-fns";
import { ptBR } from "date-fns/locale";
import {Button} from "@/components/ui/button";
import React, {useEffect, useState} from "react";
import {EditPetProfileDialog} from "@/app/(components)/edit-pet-profile";
import {ScrollArea, ScrollBar} from "@/components/ui/scroll-area";
import {usePetContext} from "@/context/pet-context";
import SharingSettings from "./(components)/sharing-settings";
import type { Pet } from "@/lib/types";


export default function PetDetailPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const {pets, isLoading: isPetContextLoading} = usePetContext();

  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const currentTab = searchParams.get("tab") || "profile";

  const [pet, setPet] = useState<Pet | null | undefined>(undefined); // undefined: loading, null: not found

  useEffect(() => {
    if (!isPetContextLoading) {
      const foundPet = pets.find((p) => p.id === id) || null;
      setPet(foundPet);
    }
  }, [id, pets, isPetContextLoading]);

  const handleTabChange = (value: string) => {
    router.push(`/pets/${id}?tab=${value}`, {scroll: false});
  };

  // Render loading state while context is loading or pet is being determined
  if (pet === undefined || isPetContextLoading) {
    return <div className="flex h-64 items-center justify-center"><Loader2 className="h-12 w-12 animate-spin text-primary" /></div>;
  }

  // If pet is explicitly null after loading, then it's not found
  if (pet === null) {
    notFound();
  }

  // Now we are sure `pet` is a valid object.
  const age = calculateAge(pet.dateOfBirth);
  const birthDateFormatted = format(new Date(pet.dateOfBirth), "dd 'de' MMMM 'de' yyyy", {locale: ptBR});

  const profileInfo = [
    {label: "Espécie", value: pet.species},
    {label: "Raça", value: pet.breed},
    {label: "Idade", value: age},
    {label: "Nascimento", value: `${birthDateFormatted}${pet.isDateOfBirthApproximate ? " (Aproximada)" : ""}`},
    {label: "Peso", value: `${pet.weight?.toFixed(2).replace(".", ",") || "0,00"} kg`},
    {label: "Microchip", value: pet.microchipNumber || pet.microchipStatus},
    {label: "Castrado", value: pet.neuteringStatus},
    {label: "Plano de Saúde", value: pet.healthPlan},
  ];

  if (pet.speciesSpecific?.anilha) {
    profileInfo.push({label: "Número da Anilha", value: pet.speciesSpecific.anilha});
  }
  if (pet.speciesSpecific?.habitat) {
    profileInfo.push({label: "Habitat", value: pet.speciesSpecific.habitat});
  }
  if (pet.speciesSpecific?.tipoAgua) {
    profileInfo.push({label: "Tipo de Água", value: `Água ${pet.speciesSpecific.tipoAgua}`});
  }

  const photoSrc = pet.photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(pet.name)}&background=random`;

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row gap-8 items-start mb-8">
        <div className="relative group">
          <Image
            src={photoSrc}
            alt={pet.name}
            width={200}
            height={200}
            className="rounded-full border-4 border-card shadow-lg aspect-square object-cover"
            data-ai-hint="pet dog"
          />
          <EditPetProfileDialog pet={pet}>
            <Button
              variant="outline"
              size="icon"
              className="absolute bottom-2 right-2 h-10 w-10 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
              <Camera className="h-5 w-5" />
            </Button>
          </EditPetProfileDialog>
        </div>
        <div className="flex-grow">
          <h1 className="text-4xl font-bold font-headline">{pet.name}</h1>
          <p className="text-xl text-muted-foreground">{pet.species} - {pet.breed}</p>
          {pet.isDeceased && (
            <Badge variant="destructive" className="mt-2 text-md">Falecido</Badge>
          )}
        </div>
      </div>

      <Tabs value={currentTab} onValueChange={handleTabChange} className="w-full">
        <ScrollArea className="w-full whitespace-nowrap">
          <TabsList className="grid w-full max-w-full grid-flow-col auto-cols-max mb-4">
            <TabsTrigger value="profile"><PawPrint className="w-4 h-4 mr-2" />Perfil</TabsTrigger>
            <TabsTrigger value="medical"><Syringe className="w-4 h-4 mr-2" />Veterinário</TabsTrigger>
            <TabsTrigger value="exams"><Microscope className="w-4 h-4 mr-2" />Exames</TabsTrigger>
            <TabsTrigger value="weight"><Scale className="w-4 h-4 mr-2" />Peso</TabsTrigger>
            <TabsTrigger value="bath"><Droplets className="w-4 h-4 mr-2" />Banho e Tosa</TabsTrigger>
            <TabsTrigger value="expenses"><Banknote className="w-4 h-4 mr-2" />Despesas</TabsTrigger>
            <TabsTrigger value="activity"><History className="w-4 h-4 mr-2" />Atividade</TabsTrigger>
            <TabsTrigger value="locations"><MapPin className="w-4 h-4 mr-2" />Locais</TabsTrigger>
            <TabsTrigger value="sharing"><Share2 className="w-4 h-4 mr-2" />Compartilhar</TabsTrigger>
            <TabsTrigger
              value="ai-tips"
              className="text-accent-foreground bg-accent/20 data-[state=active]:bg-accent
                data-[state=active]:text-accent-foreground">
              <Sparkles className="w-4 h-4 mr-2" />Dicas de IA
            </TabsTrigger>
          </TabsList>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
        <TabsContent value="profile" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Perfil do Pet</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                {profileInfo.map((info) => (
                  <div key={info.label}>
                    <p className="font-semibold text-muted-foreground">{info.label}</p>
                    <p>{info.value || "-"}</p>
                  </div>
                ))}
              </div>
            </CardContent>
            <CardFooter className="justify-end">
              <EditPetProfileDialog pet={pet}>
                <Button variant="outline"><Edit className="mr-2 h-4 w-4" /> Editar Perfil</Button>
              </EditPetProfileDialog>
            </CardFooter>
          </Card>
        </TabsContent>
        <TabsContent value="medical" className="mt-4">
          <MedicalRecords pet={pet} />
        </TabsContent>
        <TabsContent value="exams" className="mt-4">
          <ExaminationRecords pet={pet} />
        </TabsContent>
        <TabsContent value="weight" className="mt-4">
          <WeightChart pet={pet} />
        </TabsContent>
        <TabsContent value="bath" className="mt-4">
          <MedicalRecords pet={pet} />
        </TabsContent>
        <TabsContent value="expenses" className="mt-4">
          <ExpenseTracker pet={pet} />
        </TabsContent>
         <TabsContent value="activity" className="mt-4">
          <ActivityLog pet={pet} />
        </TabsContent>
        <TabsContent value="locations" className="mt-4">
          <CareLocations />
        </TabsContent>
        <TabsContent value="sharing" className="mt-4">
          <SharingSettings pet={pet} />
        </TabsContent>
        <TabsContent value="ai-tips" className="mt-4">
          <AICareTips pet={pet} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

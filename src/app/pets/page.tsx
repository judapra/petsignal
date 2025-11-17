"use client";

import Link from "next/link";
import Image from "next/image";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  PlusCircle,
  Edit,
  Trash2,
  HeartCrack,
  PawPrint,
  Loader2,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { calculateAge } from "@/lib/utils";
import { EditPetProfileDialog } from "@/app/(components)/edit-pet-profile";
import { AddPetProfileDialog } from "@/app/(components)/add-pet-profile";
import React, { useState } from "react";
import { usePetContext } from "@/context/pet-context";
import { deletePet, updatePet } from "@/lib/data";
import { useToast } from "@/hooks/use-toast";

export default function PetProfilePage() {
  const { pets, isLoading } = usePetContext();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { fetchData } = usePetContext();

  const handleDeletePet = async (petId: string, petName: string) => {
    setIsSubmitting(true);
    try {
      await deletePet(petId);
      toast({
        title: "Pet Excluído!",
        description: `O perfil de ${petName} foi removido com sucesso.`,
      });
      await fetchData();
    } catch (e) {
      const error = e as Error;
      toast({
        variant: "destructive",
        title: "Erro ao Excluir",
        description: error.message || "Não foi possível remover o perfil. Tente novamente.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeceasedStatus = async (
    petId: string,
    petName: string,
    isDeceased: boolean
  ) => {
    setIsSubmitting(true);
    try {
      await updatePet(petId, { isDeceased: !isDeceased });
      toast({
        title: "Status Alterado!",
        description: `O status de ${petName} foi atualizado.`,
      });
      await fetchData();
    } catch (e) {
      const error = e as Error;
      toast({
        variant: "destructive",
        title: "Erro ao Alterar Status",
        description: error.message || "Não foi possível alterar o status. Tente novamente.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="container mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold font-headline">Meus Pets</h1>
        <AddPetProfileDialog>
          <Button>
            <PlusCircle className="mr-2 h-4 w-4" /> Adicionar Pet
          </Button>
        </AddPetProfileDialog>
      </div>
      {pets.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {pets.map((pet) => (
            <Card
              key={pet.id}
              className="flex flex-col overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300"
            >
              <CardHeader className="p-0 relative">
                <Image
                  src={
                    pet.photoUrl ||
                    `https://ui-avatars.com/api/?name=${encodeURIComponent(
                      pet.name
                    )}&background=random`
                  }
                  alt={pet.name}
                  width={400}
                  height={400}
                  className="w-full h-56 object-cover"
                  data-ai-hint="pet dog"
                />
                {pet.isDeceased && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <Badge variant="destructive" className="text-lg">
                      Falecido
                    </Badge>
                  </div>
                )}
              </CardHeader>
              <CardContent className="flex-grow p-4">
                <CardTitle className="text-2xl font-headline mb-2">
                  {pet.name}
                </CardTitle>
                <p className="text-muted-foreground">{pet.breed}</p>
                <div className="flex flex-wrap gap-2 mt-4">
                  <Badge variant="secondary">
                    {calculateAge(pet.dateOfBirth)}
                  </Badge>
                  <Badge variant="secondary">{pet.weight} kg</Badge>
                  <Badge variant="secondary">{pet.neuteringStatus}</Badge>
                </div>
              </CardContent>
              <CardFooter className="p-4 bg-secondary/50 flex justify-between">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/pets/${pet.id}`}>Ver Detalhes</Link>
                </Button>
                <div className="flex gap-2">
                  <EditPetProfileDialog pet={pet}>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-primary"
                      disabled={isSubmitting}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                  </EditPetProfileDialog>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        disabled={isSubmitting}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Esta ação não pode ser desfeita. Isso excluirá
                          permanentemente o perfil de {pet.name}.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleDeletePet(pet.id, pet.name)}
                          className="bg-destructive hover:bg-destructive/90"
                        >
                          {isSubmitting ? (
                            <Loader2 className="animate-spin" />
                          ) : (
                            "Excluir"
                          )}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>

                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-primary"
                        disabled={isSubmitting}
                      >
                        <HeartCrack className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          Marcar {pet.name} como{" "}
                          {pet.isDeceased ? "vivo(a)" : "falecido(a)"}?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          Isso irá{" "}
                          {pet.isDeceased ? "reativar" : "arquivar"} o perfil do
                          pet. Você poderá reverter esta ação a qualquer
                          momento.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() =>
                            handleDeceasedStatus(pet.id, pet.name, pet.isDeceased)
                          }
                        >
                          {isSubmitting ? (
                            <Loader2 className="animate-spin" />
                          ) : (
                            "Confirmar"
                          )}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="text-center py-12">
          <CardContent>
            <PawPrint className="h-12 w-12 mx-auto text-muted-foreground" />
            <h3 className="text-xl font-semibold mt-4">
              Nenhum pet cadastrado
            </h3>
            <p className="text-muted-foreground mt-2">
              Comece adicionando o seu primeiro pet para gerenciar a saúde e o
              bem-estar dele.
            </p>
            <AddPetProfileDialog>
              <Button className="mt-6">
                <PlusCircle className="mr-2 h-4 w-4" /> Adicionar Pet
              </Button>
            </AddPetProfileDialog>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

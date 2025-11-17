
"use client";

import type {CareLocation} from "@/lib/types";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card";
import {Button} from "@/components/ui/button";
import {MapPin, PlusCircle, Edit, Trash2, ExternalLink, Loader2} from "lucide-react";
import {Badge} from "@/components/ui/badge";
import {useMemo, useState} from "react";
import Link from "next/link";
import {AddEditCareLocationDialog} from "./add-edit-care-location";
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
import {useToast} from "@/hooks/use-toast";
import {usePetContext} from "@/context/pet-context";
import {deleteCareLocation} from "@/lib/data";

export default function CareLocations() {
  const [isDeleting, setIsDeleting] = useState(false);
  const {toast} = useToast();
  const {careLocations, fetchData} = usePetContext();

  const sortedCareLocations = useMemo(() => {
    if (!careLocations) return [];
    // Sort by name, but you could also sort by lastVisit date
    return [...careLocations].sort((a, b) => new Date(b.lastVisit).getTime() - new Date(a.lastVisit).getTime());
  }, [careLocations]);

  const generateMapsLink = (address: string) => {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  };

  const handleDelete = async (location: CareLocation) => {
    setIsDeleting(true);
    try {
      await deleteCareLocation(location.id);
      toast({title: "Local Excluído!", description: `${location.name} foi removido.`});
      await fetchData();
    } catch (e) {
      const error = e as Error;
      toast({
        variant: "destructive",
        title: "Erro ao Excluir",
        description: error.message || "Não foi possível remover o local.",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Locais de Cuidado</CardTitle>
        <CardDescription>
          Um registro de veterinários, tosadores e outros provedores de cuidados.
          Esta lista é a mesma para todos os seus pets.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex justify-end mb-4">
          <AddEditCareLocationDialog>
            <Button variant="outline"><PlusCircle className="mr-2 h-4 w-4" /> Adicionar Local</Button>
          </AddEditCareLocationDialog>
        </div>
        <div className="space-y-4">
          {sortedCareLocations.map((location) => (
            <Card key={location.id} className="flex items-start p-4 gap-4">
              <div className="bg-accent text-accent-foreground rounded-full p-3 mt-1">
                <MapPin className="h-6 w-6" />
              </div>
              <div className="flex-grow">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-semibold">{location.name}</h4>
                    <Link
                      href={generateMapsLink(location.address)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-muted-foreground hover:text-primary hover:underline flex items-center gap-1"
                    >
                      {location.address} <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                  <Badge
                    variant={location.type === "Vet" ? "destructive" :
                      location.type === "Groomer" ? "default" : "secondary"}
                    className="capitalize"
                  >
                    {location.type}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  Última Visita: {new Date(location.lastVisit).toLocaleDateString("pt-BR", {timeZone: "UTC"})}
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <AddEditCareLocationDialog location={location}>
                  <Button variant="ghost" size="icon" className="h-8 w-8"><Edit className="h-4 w-4" /></Button>
                </AddEditCareLocationDialog>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8" disabled={isDeleting}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                      <AlertDialogDescription>
                          Esta ação não pode ser desfeita. Isso excluirá permanentemente o local.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => handleDelete(location)}
                        className="bg-destructive hover:bg-destructive/90"
                        disabled={isDeleting}
                      >
                        {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Excluir
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </Card>
          ))}
          {sortedCareLocations.length === 0 && (
            <div className="text-center text-muted-foreground py-8">
              Nenhum local de cuidado salvo. Clique em "Adicionar Local" para começar.
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

    
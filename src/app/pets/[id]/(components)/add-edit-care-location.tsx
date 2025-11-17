
"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
  DialogTrigger,
} from "@/components/ui/dialog";
import {useState} from "react";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {useToast} from "@/hooks/use-toast";
import {addCareLocation, updateCareLocation} from "@/lib/data";
import {usePetContext} from "@/context/pet-context";
import {Loader2} from "lucide-react";
import type {CareLocation} from "@/lib/types";
import {useAuth} from "@/hooks/use-auth";

interface AddEditCareLocationProps {
  location?: CareLocation;
  children: React.ReactNode;
  onClose?: () => void;
}

export function AddEditCareLocationDialog({
  location,
  children,
  onClose,
}: AddEditCareLocationProps) {
  const [open, setOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const {toast} = useToast();
  const {user} = useAuth();
  const {fetchData} = usePetContext();

  const isEditMode = !!location;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) {
      toast({variant: "destructive", title: "Erro de autenticação"});
      return;
    }

    setIsSaving(true);
    const formData = new FormData(e.currentTarget);

    const locationData = {
      name: formData.get("name") as string,
      type: (formData.get("type") as CareLocation["type"]) || "Other",
      address: formData.get("address") as string,
      lastVisit: formData.get("lastVisit") as string,
    };

    if (!locationData.name || !locationData.address || !locationData.lastVisit) {
      toast({
        variant: "destructive",
        title: "Campos Obrigatórios",
        description: "Nome, endereço e data da última visita são obrigatórios.",
      });
      setIsSaving(false);
      return;
    }

    try {
      if (isEditMode && location.id) {
        await updateCareLocation(location.id, locationData);
        toast({
          title: "Local Atualizado!",
          description: `Os dados de ${locationData.name} foram atualizados.`,
        });
      } else {
        await addCareLocation(locationData, user.uid);
        toast({
          title: "Local Adicionado!",
          description: `${locationData.name} foi adicionado à sua lista global.`,
        });
      }

      await fetchData();
      setOpen(false);
      onClose?.();
    } catch (error) {
      console.error("Erro ao salvar local de cuidado:", error);
      toast({
        variant: "destructive",
        title: "Erro ao Salvar",
        description: "Não foi possível salvar o local. Detalhe: " +
          (error instanceof Error ? error.message : String(error)),
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditMode ? "Editar Local de Cuidado" : "Adicionar Novo Local de Cuidado"}</DialogTitle>
          <DialogDescription>
            {isEditMode ? "Atualize os dados do local." :
              "Preencha os dados do novo local, que ficará salvo para todos os seus pets."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome *</Label>
              <Input id="name" name="name" defaultValue={location?.name}
                placeholder="Ex: Clínica Vet Top" required disabled={isSaving}/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="type">Tipo *</Label>
              <Select name="type" defaultValue={location?.type || "Vet"} required disabled={isSaving}>
                <SelectTrigger id="type">
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Vet">Veterinário</SelectItem>
                  <SelectItem value="Groomer">Banho e Tosa</SelectItem>
                  <SelectItem value="Other">Outro</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Endereço *</Label>
              <Input id="address" name="address" defaultValue={location?.address}
                placeholder="Rua, Número, Bairro, Cidade" required disabled={isSaving}/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastVisit">Última Visita *</Label>
              <Input id="lastVisit" name="lastVisit" type="date"
                defaultValue={location?.lastVisit || new Date().toISOString().split("T")[0]} required disabled={isSaving}/>
            </div>
          </div>
          <DialogFooter className="pt-4">
            <DialogClose asChild>
              <Button type="button" variant="secondary" disabled={isSaving}>
                Cancelar
              </Button>
            </DialogClose>
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isSaving ? "Salvando..." : isEditMode ? "Salvar Alterações" : "Adicionar Local"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

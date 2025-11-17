
"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import type {Pet, Species} from "@/lib/types";
import {useState, useEffect} from "react";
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
import {Checkbox} from "@/components/ui/checkbox";
import {ScrollArea} from "@/components/ui/scroll-area";
import {species} from "@/lib/types";
import Image from "next/image";
import {useToast} from "@/hooks/use-toast";
import {updatePet, uploadPetPhoto} from "@/lib/data";
import {useAuth} from "@/hooks/use-auth";
import {usePetContext} from "@/context/pet-context";
import {Loader2, UploadCloud, PawPrint} from "lucide-react";
import {RadioGroup, RadioGroupItem} from "@/components/ui/radio-group";

export function EditPetProfileDialog({
  pet,
  children,
}: {
  pet: Pet;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hasMicrochip, setHasMicrochip] = useState(pet.microchipStatus === "Sim");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [selectedSpecies, setSelectedSpecies] = useState<Species>(pet.species);
  const {toast} = useToast();
  const {user} = useAuth();
  const {fetchData} = usePetContext();

  useEffect(() => {
    if (open) {
      setSelectedSpecies(pet.species);
      setHasMicrochip(pet.microchipStatus === "Sim");
    }
  }, [open, pet.species, pet.microchipStatus]);


  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setPhotoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) {
      toast({variant: "destructive", title: "Erro", description: "Você não está autenticado."});
      return;
    }
    setIsSaving(true);
    const formData = new FormData(e.currentTarget);

    try {
      let photoUrl = pet.photoUrl;
      if (photoFile) {
        toast({title: "Enviando nova foto...", description: "Aguarde um instante."});
        photoUrl = await uploadPetPhoto(photoFile, user.uid);
      }

      const petWeightStr = formData.get("weight") as string;
      const petWeight = parseFloat(petWeightStr);

      if (isNaN(petWeight)) {
        toast({
          variant: "destructive",
          title: "Peso Inválido",
          description: "Por favor, insira um número válido para o peso.",
        });
        setIsSaving(false);
        return;
      }

      const speciesSpecificData: Pet["speciesSpecific"] = {};
      if (selectedSpecies === "Pássaro") {
        speciesSpecificData.anilha = formData.get("anilha") as string || "";
      } else if (selectedSpecies === "Réptil") {
        speciesSpecificData.habitat = formData.get("habitat") as string || "";
      } else if (selectedSpecies === "Peixe") {
        speciesSpecificData.tipoAgua = formData.get("tipoAgua") as "Doce" | "Salgada" || undefined;
      }

      const updatedPetData: Partial<Pet> = {
        name: formData.get("name") as string,
        species: formData.get("species") as Species,
        breed: formData.get("breed") as string,
        dateOfBirth: formData.get("dob") as string,
        isDateOfBirthApproximate: formData.has("dob-approx"),
        weight: petWeight,
        microchipStatus: formData.get("microchip") as "Sim" | "Não",
        microchipNumber: formData.get("microchip-number") as string,
        neuteringStatus: formData.get("neutered") as "Castrado" | "Não Castrado",
        healthPlan: formData.get("health-plan") as string,
        photoUrl: photoUrl,
        speciesSpecific: speciesSpecificData,
      };

      await updatePet(pet.id, updatedPetData);

      toast({
        title: "Sucesso!",
        description: `Perfil de ${pet.name} atualizado.`,
      });

      await fetchData(); // Atualiza a lista de pets global
      setOpen(false); // Fecha o dialog
    } catch (error) {
      console.error("Erro ao atualizar o pet:", error);
      toast({
        variant: "destructive",
        title: "Erro ao Salvar",
        description: "Não foi possível atualizar o perfil do pet. Detalhe: " +
          (error instanceof Error ? error.message : String(error)),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const renderSpeciesSpecificFields = () => {
    switch (selectedSpecies) {
    case "Pássaro":
      return (
        <div className="space-y-2">
          <Label htmlFor="anilha">Número da Anilha</Label>
          <Input id="anilha" name="anilha" defaultValue={pet.speciesSpecific?.anilha}
            placeholder="Número de registro da anilha" disabled={isSaving}/>
        </div>
      );
    case "Réptil":
      return (
        <div className="space-y-2">
          <Label htmlFor="habitat">Tipo de Habitat</Label>
          <Input id="habitat" name="habitat" defaultValue={pet.speciesSpecific?.habitat}
            placeholder="Ex: Desértico, Tropical, Aquático" disabled={isSaving}/>
        </div>
      );
    case "Peixe":
      return (
        <div className="space-y-2">
          <Label>Tipo de Água</Label>
          <RadioGroup name="tipoAgua" defaultValue={pet.speciesSpecific?.tipoAgua}>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="Doce" id="edit-agua-doce" />
              <Label htmlFor="edit-agua-doce" className="font-normal">Água Doce</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="Salgada" id="edit-agua-salgada" />
              <Label htmlFor="edit-agua-salgada" className="font-normal">Água Salgada</Label>
            </div>
          </RadioGroup>
        </div>
      );
    default:
      return null;
    }
  };

  const currentPhoto = photoPreview || pet.photoUrl;

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      setOpen(isOpen);
      if (!isOpen) {
        setPhotoFile(null);
        setPhotoPreview(null);
      }
    }}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar Perfil de {pet.name}</DialogTitle>
          <DialogDescription>
            Faça alterações no perfil do seu pet aqui. Clique em salvar quando terminar.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <ScrollArea className="h-96 pr-6">
            <div className="grid gap-4 py-4 pr-1">
              <div className="space-y-2">
                <Label>Foto</Label>
                <div className="flex items-center gap-4">
                  <div className="w-24 h-24 rounded-full bg-secondary flex items-center justify-center overflow-hidden shrink-0">
                    {currentPhoto ? (
                      <Image src={currentPhoto} alt={pet.name} width={96} height={96}
                        className="w-full h-full object-cover" />
                    ) : (
                      <PawPrint className="h-10 w-10 text-muted-foreground" />
                    )}
                  </div>
                  <div className="w-full">
                    <Label htmlFor="picture-upload-edit" className="w-full flex flex-col items-center justify-center p-4 border-2
                      border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors">
                      <UploadCloud className="h-6 w-6 mb-2" />
                      <span className="text-sm text-center">Clique para alterar ou arraste a foto</span>
                      {photoFile && <span className="text-xs text-primary mt-1">{photoFile.name}</span>}
                    </Label>
                    <Input id="picture-upload-edit" name="picture" type="file" onChange={handlePhotoChange}
                      accept="image/*" className="sr-only" disabled={isSaving}/>
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="name">Nome</Label>
                <Input id="name" name="name" defaultValue={pet.name} disabled={isSaving} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="species">Espécie</Label>
                <Select name="species" defaultValue={pet.species} disabled={isSaving}
                  onValueChange={(value) => setSelectedSpecies(value as Species)}>
                  <SelectTrigger id="species">
                    <SelectValue placeholder="Selecione a espécie" />
                  </SelectTrigger>
                  <SelectContent>
                    {species.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {renderSpeciesSpecificFields()}

              <div className="space-y-2">
                <Label htmlFor="breed">Raça</Label>
                <Input id="breed" name="breed" defaultValue={pet.breed} disabled={isSaving}/>
              </div>
              <div className="space-y-2">
                <Label htmlFor="dob">Nascimento</Label>
                <Input id="dob" name="dob" type="date" defaultValue={pet.dateOfBirth} disabled={isSaving}/>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="dob-approx"
                  name="dob-approx"
                  defaultChecked={pet.isDateOfBirthApproximate}
                  disabled={isSaving}
                />
                <Label
                  htmlFor="dob-approx"
                  className="text-sm font-normal"
                >
                  Data de nascimento aproximada
                </Label>
              </div>
              <div className="space-y-2">
                <Label htmlFor="weight">Peso (kg)</Label>
                <Input id="weight" name="weight" type="number" step="0.1" defaultValue={pet.weight} disabled={isSaving}/>
              </div>
              <div className="space-y-2">
                <Label htmlFor="microchip">Microchip</Label>
                <Select
                  name="microchip"
                  defaultValue={pet.microchipStatus}
                  onValueChange={(value) => setHasMicrochip(value === "Sim")}
                  disabled={isSaving}
                >
                  <SelectTrigger id="microchip">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Sim">Sim</SelectItem>
                    <SelectItem value="Não">Não</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {hasMicrochip && (
                <div className="space-y-2">
                  <Label htmlFor="microchip-number">Número do Microchip</Label>
                  <Input
                    id="microchip-number"
                    name="microchip-number"
                    defaultValue={pet.microchipNumber}
                    placeholder="Insira o número do microchip"
                    disabled={isSaving}
                  />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="neutered">Castrado</Label>
                <Select name="neutered" defaultValue={pet.neuteringStatus} disabled={isSaving}>
                  <SelectTrigger id="neutered">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Castrado">Castrado</SelectItem>
                    <SelectItem value="Não Castrado">Não Castrado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="health-plan">Plano de Saúde</Label>
                <Input id="health-plan" name="health-plan" defaultValue={pet.healthPlan} disabled={isSaving}/>
              </div>
            </div>
          </ScrollArea>
          <DialogFooter className="pt-4">
            <DialogClose asChild>
              <Button type="button" variant="secondary" disabled={isSaving}>
                Cancelar
              </Button>
            </DialogClose>
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isSaving ? "Salvando..." : "Salvar alterações"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

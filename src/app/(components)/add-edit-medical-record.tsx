
"use client";

import type {MedicalRecord, Pet} from "@/lib/types";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
  DialogClose, DialogTrigger
} from "@/components/ui/dialog";
import {Label} from "@/components/ui/label";
import {Input} from "@/components/ui/input";
import {Textarea} from "@/components/ui/textarea";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import {addMedicalRecord, updateMedicalRecord, uploadConsultationAttachment, uploadVaccinationProof} from "@/lib/data";
import {ScrollArea} from "@/components/ui/scroll-area";
import {useAuth} from "@/hooks/use-auth";
import {useToast} from "@/hooks/use-toast";
import React, {useState, useEffect, useRef} from "react";
import {usePetContext} from "@/context/pet-context";
import {Popover, PopoverContent, PopoverTrigger} from "@/components/ui/popover";
import {Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList} from "@/components/ui/command";
import {cn} from "@/lib/utils";
import Link from "next/link";
import {Button} from "@/components/ui/button";
import {Loader2, MapPin, Search, Trash2} from "lucide-react";
import {Checkbox} from "@/components/ui/checkbox";


interface AddEditRecordDialogProps {
  pet?: Pet;
  pets?: Pet[];
  record?: MedicalRecord & { petId?: string };
  children: React.ReactNode;
  onClose?: () => void;
  type: "Vaccination" | "Medication" | "Consultation" | "BathAndGrooming";
}

// Helper functions to parse description strings
const extractVetInfo = (description = "") => {
  const loteMatch = description.match(/Lote: (.*?)\./);
  const vetMatch = description.match(/Veterinário: (.*)/);
  return {
    lote: loteMatch ? loteMatch[1].trim() : "",
    vetName: vetMatch ? vetMatch[1].trim() : "",
  };
};
const extractMedInfo = (description = "") => {
  const dosageMatch = description.match(/Dosagem: (.*?)(,|$|Frequência:)/);
  const frequencyMatch = description.match(/Frequência: (.*?)\./);
  const notesMatch = description.match(/Observações: (.*)/);
  return {
    dosage: dosageMatch ? dosageMatch[1].trim() : "",
    frequency: frequencyMatch ? frequencyMatch[1].trim() : "",
    notes: notesMatch ? notesMatch[1].trim() : "",
  };
};
const extractBathInfo = (description = "") => {
  const locationMatch = description.match(/Local: (.*?)(,|$)/);
  const timeMatch = description.match(/Horário: (.*?)\./);
  const notesMatch = description.match(/Observações: (.*)/);
  return {
    location: locationMatch ? locationMatch[1].trim() : "",
    time: timeMatch ? timeMatch[1].trim() : "",
    notes: notesMatch ? notesMatch[1].trim() : "",
  };
};
const extractConsultationVet = (description = "") => {
  const vetMatch = description.match(/Veterinário\(a\): (.*?)\./);
  const notesMatch = description.match(/Observações: (.*)/);
  return {
    vetName: vetMatch ? vetMatch[1].trim() : "",
    notes: notesMatch ? notesMatch[1].trim() : "",
  };
};


export function AddEditRecordDialog({pet, pets, record, children, type, onClose}: AddEditRecordDialogProps) {
  const {fetchData, careLocations} = usePetContext();
  const {user} = useAuth();
  const {toast} = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const initialPetId = pet?.id || record?.petId || (pets && pets.length > 0 ? pets[0].id : "");
  const [selectedPetId, setSelectedPetId] = useState(initialPetId);

  // States for specific forms
  const [currentCost, setCurrentCost] = useState<number | undefined>(undefined);
  const [attachmentFiles, setAttachmentFiles] = useState<File[]>([]);
  const [currentAttachmentUrls, setCurrentAttachmentUrls] = useState<string[]>([]);
  const [vaccineProofFile, setVaccineProofFile] = useState<File | null>(null);
  const [locationPopoverOpen, setLocationPopoverOpen] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState("");
  const [isContinuous, setIsContinuous] = useState(record?.isContinuous || false);

  const isEditMode = !!record;

  const dialogPet = pet || pets?.find((p) => p.id === selectedPetId);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === " ") {
      e.stopPropagation();
    }
  };

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === " ") {
      e.stopPropagation();
      e.preventDefault();

      const textarea = e.currentTarget;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;

      textarea.value = textarea.value.substring(0, start) + " " + textarea.value.substring(end);

      textarea.selectionStart = textarea.selectionEnd = start + 1;

      const event = new Event("input", {bubbles: true, cancelable: true});
      textarea.dispatchEvent(event);
    }
  };

  useEffect(() => {
    if (isOpen) {
      if (isEditMode && record) {
        // Find the associated expense. This logic has to check pets from context if in global view.
        const petForRecord = pets?.find((p) => p.id === record.petId) || pet;
        const expense = petForRecord?.expenses.find((e) => e.originatingRecordId === record.id);
        setCurrentCost(record.cost ?? expense?.cost);

        if (record.type === "Consultation" || record.type === "Vaccination") {
          setSelectedLocation(record.location || "");
          setCurrentAttachmentUrls(record.attachmentUrls || []);
        } else if (record.type === "BathAndGrooming") {
          const {location: bathLocation} = extractBathInfo(record.description);
          setSelectedLocation(bathLocation);
        } else if (record.type === "Medication") {
          setIsContinuous(record.isContinuous || false);
        }
        setSelectedPetId(record.petId || pet?.id || "");
      } else {
        // Reset state for "add" mode
        setCurrentCost(undefined);
        setSelectedLocation("");
        setAttachmentFiles([]);
        setCurrentAttachmentUrls([]);
        setVaccineProofFile(null);
        setIsContinuous(false);
        setSelectedPetId(initialPetId);
      }
    }
  }, [record, isEditMode, pets, isOpen, pet, initialPetId]);

  const handleRemoveAttachment = (urlToRemove: string) => {
    setCurrentAttachmentUrls((prev) => prev.filter((url) => url !== urlToRemove));
  };

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      onClose?.();
      setIsSubmitting(false); // Ensure submitting state is reset
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) {
      toast({variant: "destructive", title: "Erro", description: "Você não está autenticado."});
      return;
    }
    if (!selectedPetId) {
      toast({variant: "destructive", title: "Erro", description: "Por favor, selecione um pet."});
      return;
    }

    if (type === "Vaccination" && !isEditMode && !vaccineProofFile) {
      toast({
        variant: "destructive", title: "Comprovante Obrigatório",
        description: "É necessário anexar o comprovante para adicionar uma nova vacina."
      });
      return;
    }

    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());
    const costStr = (data.cost as string || "0").replace(",", ".");
    const cost = parseFloat(costStr);

    try {
      const recordName = (data.name || data["consult-reason"] || data["bath-name"] ||"Serviço") as string;
      const recordDate = (data.date || new Date().toISOString().split("T")[0]) as string;

      let finalAttachmentUrls = [...currentAttachmentUrls];
      if (attachmentFiles.length > 0 && type === "Consultation") {
        toast({title: `Enviando ${attachmentFiles.length} anexo(s)...`, description: "Aguarde um instante."});
        const uploadPromises = attachmentFiles.map((file) =>
          uploadConsultationAttachment(file, user.uid, selectedPetId));
        const newUrls = await Promise.all(uploadPromises);
        finalAttachmentUrls = [...finalAttachmentUrls, ...newUrls];
      }

      let vaccineProofUrl = record?.vaccinationProofUrl || "";
      if (vaccineProofFile && type === "Vaccination") {
        toast({title: "Enviando comprovante...", description: "Aguarde um instante."});
        vaccineProofUrl = await uploadVaccinationProof(vaccineProofFile, user.uid, selectedPetId);
      }

      let description = "";
      if (type === "Vaccination") {
        description = `Lote: ${data.lote || "N/A"}. Veterinário: ${data["vet-name"] || "N/A"}`;
      } else if (type === "Medication") {
        description = `Dosagem: ${data["med-dosage"] || "N/A"}, Frequência: ${data["med-frequency"] || "N/A"}. ` +
          `Observações: ${data["med-notes"] || ""}`;
      } else if (type === "BathAndGrooming") {
        description = `Local: ${selectedLocation || "N/A"}, Horário: ${data["bath-time"] || "N/A"}. ` +
          `Observações: ${data["bath-notes"] || ""}`;
      } else if (type === "Consultation") {
        const vetName = data["consult-vet-name"] ? `Veterinário(a): ${data["consult-vet-name"]}. ` : "";
        const notes = data.description ? `Observações: ${data.description}` : "";
        description = `${vetName}${notes}`;
      }


      const recordData: Partial<Omit<MedicalRecord, "id">> = {
        type,
        name: recordName,
        date: recordDate,
        description,
        cost: isNaN(cost) ? 0 : cost,
      };

      // Add type-specific fields
      if (type === "Vaccination") {
        recordData.vetCRMV = data["vaccine-crmv"] as string;
        if (vaccineProofUrl) recordData.vaccinationProofUrl = vaccineProofUrl;
        if (selectedLocation) recordData.location = selectedLocation;
        if (data["next-due-date"]) recordData.nextDueDate = data["next-due-date"] as string;
      } else if (type === "Consultation") {
        recordData.time = data["consult-time"] as string;
        recordData.isEmergency = formData.has("is-emergency");
        recordData.attachmentUrls = finalAttachmentUrls;
        if (selectedLocation) recordData.location = selectedLocation;
      } else if (type === "BathAndGrooming") {
        recordData.location = selectedLocation;
        recordData.time = data["bath-time"] as string;
        // Status will be handled by addMedicalRecord
      } else if (type === "Medication") {
        recordData.isContinuous = formData.has("is-continuous");
        if (data["end-date"] && !recordData.isContinuous) {
          recordData.endDate = data["end-date"] as string;
        } else {
          delete recordData.endDate;
        }
      }


      if (isEditMode && record?.id) {
        await updateMedicalRecord(selectedPetId, record.id, recordData, isNaN(cost) ? undefined : cost);
        toast({title: "Registro Atualizado!", description: "O registro foi atualizado com sucesso."});
      } else {
        await addMedicalRecord(selectedPetId, recordData as Omit<MedicalRecord, "id">);
        toast({title: "Registro Adicionado!", description: "O novo registro foi salvo."});
      }

      await fetchData();
      handleOpenChange(false);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao Salvar",
        description: "Falha ao salvar registro. Detalhes: " + (error instanceof Error ? error.message : "Tente novamente."),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderLocationSelector = (label: string, placeholder: string, className?: string) => (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor="location-selector">{label}</Label>
      <Popover open={locationPopoverOpen} onOpenChange={setLocationPopoverOpen} modal={true}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={locationPopoverOpen}
            className="w-full justify-between font-normal"
            disabled={isSubmitting}
          >
            <MapPin className="mr-2 h-4 w-4 shrink-0 opacity-50" />
            {selectedLocation ? selectedLocation : placeholder}
            <Search className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[--radix-popover-trigger-width] p-0"
          align="start"
        >
          <Command>
            <CommandInput
              ref={inputRef}
              placeholder="Buscar local..."
              onKeyDown={(e) => {
                if (e.key === " ") {
                  e.stopPropagation();
                }
              }}
            />
            <CommandList>
              <CommandEmpty>Nenhum local encontrado.</CommandEmpty>
              <CommandGroup>
                {careLocations.map((location) => (
                  <CommandItem
                    key={location.id}
                    value={location.name}
                    onSelect={(currentValue) => {
                      setSelectedLocation(currentValue === selectedLocation ? "" : location.name);
                      setLocationPopoverOpen(false);
                    }}
                  >
                    <MapPin
                      className={cn("mr-2 h-4 w-4",
                        location.name === selectedLocation ? "opacity-100" : "opacity-40")}
                    />
                    {location.name}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );

  const renderFormFields = () => {
    switch (type) {
    case "Vaccination": {
      const {lote, vetName} = extractVetInfo(record?.description);
      return (
        <>
          <div className="space-y-2">
            <Label htmlFor="name">Vacina *</Label>
            <Input id="name" name="name" defaultValue={record?.name} placeholder="ex: Raiva" required
              disabled={isSubmitting} onKeyDown={handleKeyDown}/>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date">Data de Aplicação *</Label>
              <Input id="date" name="date" type="date"
                defaultValue={record?.date || new Date().toISOString().split("T")[0]} required
                disabled={isSubmitting}/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="next-due-date">Próxima Aplicação</Label>
              <Input id="next-due-date" name="next-due-date"
                type="date" defaultValue={record?.nextDueDate} disabled={isSubmitting}/>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="cost">Custo (R$)</Label>
              <Input id="cost" name="cost" type="text"
                defaultValue={currentCost} placeholder="Opcional"
                disabled={isSubmitting} onKeyDown={handleKeyDown}/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="lote">Lote *</Label>
              <Input id="lote" name="lote" defaultValue={lote}
                placeholder="ex: Lote 123-ABC" required
                disabled={isSubmitting} onKeyDown={handleKeyDown}/>
            </div>
          </div>
          {renderLocationSelector("Local da Vacinação", "Selecione a clínica", "sm:col-span-2")}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="vet-name">Veterinário(a) *</Label>
              <Input id="vet-name" name="vet-name" defaultValue={vetName}
                placeholder="ex: Dr(a). Silva" required
                disabled={isSubmitting} onKeyDown={handleKeyDown}/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="vaccine-crmv">CRMV Vet. *</Label>
              <Input id="vaccine-crmv" name="vaccine-crmv"
                defaultValue={record?.vetCRMV} placeholder="ex: 12345" required
                disabled={isSubmitting} onKeyDown={handleKeyDown}/>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="vaccine-proof">Comprovante {isEditMode ? "(Opcional)" : "*"}</Label>
            <Input
              id="vaccine-proof"
              name="vaccine-proof"
              type="file"
              onChange={(e) => setVaccineProofFile(e.target.files?.[0] || null)}
              className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold
                file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
              disabled={isSubmitting}
            />
            {vaccineProofFile && <p className="text-xs text-muted-foreground mt-1">
              Novo arquivo: {vaccineProofFile.name}</p>}
            {isEditMode && record?.vaccinationProofUrl && !vaccineProofFile && (
              <p className="text-xs text-muted-foreground mt-1">
                <Link href={record.vaccinationProofUrl} target="_blank"
                  className="text-primary underline hover:text-accent">
                  Ver comprovante existente
                </Link>. Envie um novo para substituir.
              </p>
            )}
            {!isEditMode && <p className="text-xs text-muted-foreground mt-1">
                O comprovante é obrigatório para adicionar uma nova vacina.
            </p>}
          </div>
        </>
      );
    }
    case "Medication": {
      const {dosage, frequency, notes} = extractMedInfo(record?.description);
      return (
        <>
          <div className="space-y-2">
            <Label htmlFor="name">Nome do Medicamento *</Label>
            <Input id="name" name="name" defaultValue={record?.name} placeholder="ex: Anti-pulgas" required
              disabled={isSubmitting} onKeyDown={handleKeyDown}/>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="med-dosage">Dosagem</Label>
              <Input id="med-dosage" name="med-dosage" type="text"
                defaultValue={dosage} placeholder="ex: 50mg ou 1 comprimido"
                disabled={isSubmitting} onKeyDown={handleKeyDown}/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="med-frequency">Frequência/Horário</Label>
              <Input id="med-frequency" name="med-frequency" type="text" defaultValue={frequency}
                placeholder="ex: 2x ao dia ou 14:00" disabled={isSubmitting} onKeyDown={handleKeyDown}/>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date">Data de Início *</Label>
              <Input id="date" name="date" type="date"
                defaultValue={record?.date || new Date().toISOString().split("T")[0]}
                required disabled={isSubmitting}/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="end-date">Data Final</Label>
              <Input id="end-date" name="end-date" type="date"
                defaultValue={record?.endDate} disabled={isSubmitting || isContinuous} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div className="space-y-2">
              <Label htmlFor="cost">Custo (R$)</Label>
              <Input id="cost" name="cost" type="text"
                defaultValue={currentCost} placeholder="Opcional"
                disabled={isSubmitting} onKeyDown={handleKeyDown}/>
            </div>
            <div className="flex items-center space-x-2 pt-5">
              <Checkbox
                id="is-continuous"
                name="is-continuous"
                checked={isContinuous}
                onCheckedChange={(checked) => setIsContinuous(Boolean(checked))}
                disabled={isSubmitting}
              />
              <Label htmlFor="is-continuous" className="font-normal text-sm">Uso Contínuo</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="med-notes">Observações</Label>
            <Textarea id="med-notes" name="med-notes" defaultValue={notes}
              placeholder="Observações adicionais sobre o tratamento"
              disabled={isSubmitting} onKeyDown={handleTextareaKeyDown}/>
          </div>
        </>
      );
    }
    case "Consultation": {
      const {vetName, notes} = extractConsultationVet(record?.description);
      return (
        <>
          <div className="space-y-2">
            <Label htmlFor="consult-reason">Motivo da Consulta *</Label>
            <Input id="consult-reason" name="consult-reason" defaultValue={record?.name}
              placeholder="Consulta de rotina, vacina, etc." required disabled={isSubmitting}
              onKeyDown={handleKeyDown}/>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date">Data da Consulta *</Label>
              <Input id="date" name="date" type="date"
                defaultValue={record?.date || new Date().toISOString().split("T")[0]}
                required disabled={isSubmitting}/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="consult-time">Horário da Consulta</Label>
              <Input id="consult-time" name="consult-time"
                type="time" defaultValue={record?.time || ""} disabled={isSubmitting}/>
            </div>
          </div>
          {renderLocationSelector("Local da Consulta", "Selecione a clínica")}
          <div className="space-y-2">
            <Label htmlFor="consult-vet-name">Nome do Veterinário(a)</Label>
            <Input id="consult-vet-name" name="consult-vet-name" defaultValue={vetName}
              placeholder="ex: Dr(a). Silva (Opcional)" disabled={isSubmitting} onKeyDown={handleKeyDown}/>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Observações</Label>
            <Textarea id="description" name="description" defaultValue={notes}
              placeholder="Observações adicionais (opcional)"
              disabled={isSubmitting} onKeyDown={handleTextareaKeyDown}/>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="cost">Custo (R$)</Label>
              <Input id="cost" name="cost" type="text"
                defaultValue={currentCost} placeholder="Opcional"
                disabled={isSubmitting} onKeyDown={handleKeyDown}/>
            </div>
            <div className="flex items-center space-x-2 pt-5">
              <Checkbox id="is-emergency" name="is-emergency"
                defaultChecked={record?.isEmergency} disabled={isSubmitting}/>
              <Label htmlFor="is-emergency" className="font-normal text-sm">
                Marcar como Emergência/Pronto Atendimento
              </Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="consult-attachments">Anexos</Label>
            <Input
              id="consult-attachments"
              name="attachments"
              type="file"
              multiple
              onChange={(e) => setAttachmentFiles(Array.from(e.target.files || []))}
              className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold
                file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
              disabled={isSubmitting}
            />
            {attachmentFiles.length > 0 &&
              <div className="text-xs text-muted-foreground mt-1 space-y-1">
                <p>Novos arquivos:</p>
                <ul className="list-disc pl-4">
                  {attachmentFiles.map((file) => <li key={file.name}>{file.name}</li>)}
                </ul>
              </div>
            }
            {isEditMode && currentAttachmentUrls.length > 0 && (
              <div className="text-xs text-muted-foreground mt-2 space-y-1">
                <p>Anexos existentes:</p>
                <ul className="list-disc pl-4 space-y-1">
                  {currentAttachmentUrls.map((url, index) => (
                    <li key={index} className="flex items-center justify-between">
                      <Link href={url} target="_blank"
                        className="text-primary underline hover:text-accent truncate pr-2">
                        Anexo {index + 1}
                      </Link>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-destructive hover:bg-destructive/10"
                        onClick={() => handleRemoveAttachment(url)}
                        disabled={isSubmitting}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              Anexe receitas, exames ou outros. Você pode selecionar múltiplos arquivos.
            </p>
          </div>
        </>
      );
    }
    case "BathAndGrooming": {
      const {time: bathTime, notes: bathNotes} = extractBathInfo(record?.description);
      return (
        <>
          <div className="space-y-2">
            <Label htmlFor="bath-name">Serviço *</Label>
            <Input id="bath-name" name="name" defaultValue={record?.name || "Banho e Tosa"} required
              disabled={isSubmitting} onKeyDown={handleKeyDown}/>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date">Data *</Label>
              <Input id="date" name="date" type="date"
                defaultValue={record?.date || new Date().toISOString().split("T")[0]}
                required disabled={isSubmitting}/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="bath-time">Horário</Label>
              <Input id="bath-time" name="bath-time" type="time"
                defaultValue={record?.time || bathTime} disabled={isSubmitting}/>
            </div>
          </div>
          {renderLocationSelector("Local", "Nome do Pet Shop")}
          <div className="space-y-2">
            <Label htmlFor="cost">Custo (R$)</Label>
            <Input id="cost" name="cost" type="text"
              defaultValue={currentCost} placeholder="Opcional"
              disabled={isSubmitting} onKeyDown={handleKeyDown}/>
          </div>
          <div className="space-y-2">
            <Label htmlFor="bath-notes">Observações</Label>
            <Textarea id="bath-notes" name="bath-notes" defaultValue={bathNotes}
              placeholder="Observações adicionais"
              disabled={isSubmitting} onKeyDown={handleTextareaKeyDown}/>
          </div>
        </>
      );
    }
    default: return null;
    }
  };

  const dialogTitles = {
    Vaccination: "Vacina",
    Medication: "Medicamento",
    Consultation: "Consulta",
    BathAndGrooming: "Banho e Tosa",
  };
  const dialogTitle = `${isEditMode ? "Editar" : "Adicionar"} ${dialogTitles[type]}`;

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{dialogTitle}</DialogTitle>
            <DialogDescription>
              {isEditMode ?
                `Editando registro de ${record?.name || "..."} para ${dialogPet?.name}.` :
                `Registre um novo registro de ${dialogTitles[type].toLowerCase()}.`}
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            <ScrollArea className="h-[60vh] max-h-[calc(80vh-200px)]">
              <div className="space-y-4 pr-6">
                {/* Show pet selector only in "global add" mode */}
                {(pets && pets.length > 0 && !pet) && (
                  <div className="space-y-2">
                    <Label htmlFor="pet-select">Pet *</Label>
                    <Select onValueChange={setSelectedPetId} value={selectedPetId}
                      required disabled={isSubmitting || isEditMode}>
                      <SelectTrigger id="pet-select">
                        <SelectValue placeholder="Selecione um pet" />
                      </SelectTrigger>
                      <SelectContent>
                        {pets.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                {renderFormFields()}
              </div>
            </ScrollArea>
          </div>

          <DialogFooter className="pt-4 mt-4 border-t">
            <DialogClose asChild><Button type="button" variant="secondary"
              disabled={isSubmitting}>Cancelar</Button></DialogClose>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEditMode ? "Salvar Alterações" : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

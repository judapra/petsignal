
"use client";

import type {MedicalRecord, Pet} from "@/lib/types";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card";
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from "@/components/ui/table";
import {Button} from "@/components/ui/button";
import {
  PlusCircle,
  FileText,
  Paperclip,
  Edit,
  Trash2,
  Loader2,
  ExternalLink,
  AlertTriangle,
  CheckCircle
} from "lucide-react";
import {deleteMedicalRecord, completeBathAndGrooming} from "@/lib/data";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import {useToast} from "@/hooks/use-toast";
import React, {useState, useMemo} from "react";
import {usePetContext} from "@/context/pet-context";
import {useRouter, useSearchParams} from "next/navigation";
import {cn} from "@/lib/utils";
import Link from "next/link";
import {AddEditRecordDialog} from "@/app/(components)/add-edit-medical-record";
import {Tooltip, TooltipContent, TooltipProvider, TooltipTrigger} from "@/components/ui/tooltip";
import {Badge} from "@/components/ui/badge";


export default function MedicalRecords({pet}: { pet: Pet }) {
  const {toast} = useToast();
  const {careLocations, fetchData} = usePetContext();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [isDeleting, setIsDeleting] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);

  // Determine which tab is active to conditionally render content
  const activeTab = searchParams.get("tab");

  const handleDelete = async (recordId: string) => {
    setIsDeleting(true);
    try {
      await deleteMedicalRecord(pet.id, recordId);
      toast({
        title: "Registro Excluído",
        description: "O registro e qualquer despesa associada foram removidos.",
      });
      await fetchData();
      const currentTab = searchParams.get("tab") || "medical";
      router.push(`/pets/${pet.id}?tab=${currentTab}`, {scroll: false});
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao Excluir",
        description: "Não foi possível remover o registro. Tente novamente.",
      });
      console.error("Erro ao excluir registro:", error);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCompleteService = async (recordId: string) => {
    setIsCompleting(true);
    try {
      await completeBathAndGrooming(pet.id, recordId);
      toast({
        title: "Serviço Concluído!",
        description: "O registro foi marcado como concluído e a despesa foi gerada.",
      });
      await fetchData();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao Concluir",
        description: "Não foi possível marcar o serviço como concluído. Tente novamente.",
      });
      console.error("Erro ao concluir serviço:", error);
    } finally {
      setIsCompleting(false);
    }
  };

  const getMedicationStatus = (record: MedicalRecord): { status: "active" | "finished", label: string, color: string } => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (record.isContinuous) {
      return {status: "active", label: "Uso Contínuo", color: "bg-green-500"};
    }
    if (record.endDate) {
      const endDate = new Date(record.endDate);
      endDate.setHours(0, 0, 0, 0);
      if (today > endDate) {
        return {status: "finished", label: "Finalizado", color: "bg-gray-500"};
      }
    }
    return {status: "active", label: "Em uso", color: "bg-blue-500"};
  };

  const sortRecords = (records: MedicalRecord[]) => {
    if (!records) return [];
    return [...records].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  const vaccinations = useMemo(() =>
    sortRecords(pet.medicalHistory?.filter((r) => r.type === "Vaccination") || []), [pet.medicalHistory]);
  const medications = useMemo(() =>
    sortRecords(pet.medicalHistory?.filter((r) => r.type === "Medication") || []), [pet.medicalHistory]);
  const consultations = useMemo(() =>
    sortRecords(pet.medicalHistory?.filter((r) => r.type === "Consultation") || []), [pet.medicalHistory]);
  const bathAndGrooming = useMemo(() =>
    sortRecords(pet.medicalHistory?.filter((r) => r.type === "BathAndGrooming") || []), [pet.medicalHistory]);

  const generateMapsLink = (address: string) => {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  };

  const getAddressForLocation = (locationName: string) => {
    const location = careLocations.find((l) => l.name === locationName);
    return location ? location.address : null;
  };

  // Decide what to render based on the activeTab
  const renderContent = () => {
    switch (activeTab) {
    case "bath":
      return (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Banho e Tosa</h3>
            <AddEditRecordDialog pet={pet} type="BathAndGrooming">
              <Button variant="outline" size="sm"><PlusCircle className="mr-2 h-4 w-4" /> Adicionar Banho e Tosa</Button>
            </AddEditRecordDialog>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Serviço</TableHead>
                <TableHead>Data</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bathAndGrooming.map((record) => (
                <TableRow key={record.id}>
                  <TableCell className="font-medium">{record.name}</TableCell>
                  <TableCell>{new Date(record.date).toLocaleDateString("pt-BR", {timeZone: "UTC"})}</TableCell>
                  <TableCell>
                    {record.status === "completed" ? (
                      <Badge variant="secondary" className="bg-green-100 text-green-800">Concluído</Badge>
                    ) : (
                      <Badge variant="outline">Agendado</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {record.status !== "completed" && (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleCompleteService(record.id)}
                              disabled={isCompleting}
                            >
                              {isCompleting ?
                                <Loader2 className="h-4 w-4 animate-spin"/> :
                                <CheckCircle className="h-4 w-4 text-green-600"/>}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent><p>Marcar como Concluído</p></TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )}
                    <AddEditRecordDialog record={{...record, petId: pet.id}} pet={pet} type="BathAndGrooming">
                      <Button variant="ghost" size="icon"><Edit className="h-4 w-4" /></Button>
                    </AddEditRecordDialog>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" disabled={isDeleting}><Trash2 className="h-4 w-4" /></Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Esta ação não pode ser desfeita. Isso excluirá permanentemente este registro.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(record.id)}
                            className="bg-destructive hover:bg-destructive/90"
                            disabled={isDeleting}
                          >
                            {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Excluir
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))}
              {bathAndGrooming.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">
                Nenhum registro de banho e tosa.
              </TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      );
    default: // 'medical' or any other tab
      return (
        <div className="space-y-8">
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Vacinas</h3>
              <AddEditRecordDialog pet={pet} type="Vaccination">
                <Button variant="outline" size="sm"><PlusCircle className="mr-2 h-4 w-4" /> Adicionar Vacina</Button>
              </AddEditRecordDialog>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vacina</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Próxima Dose</TableHead>
                  <TableHead>CRMV Veterinário</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vaccinations.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell>{record.name}</TableCell>
                    <TableCell>{new Date(record.date).toLocaleDateString("pt-BR", {timeZone: "UTC"})}</TableCell>
                    <TableCell>
                      {record.nextDueDate ? new Date(record.nextDueDate).toLocaleDateString("pt-BR", {timeZone: "UTC"}) : "--"}
                    </TableCell>
                    <TableCell>{record.vetCRMV || "-"}</TableCell>
                    <TableCell className="text-right">
                      {record.vaccinationProofUrl && (
                        <a href={record.vaccinationProofUrl} target="_blank" rel="noopener noreferrer">
                          <Button variant="ghost" size="icon"><FileText className="h-4 w-4" /></Button>
                        </a>
                      )}
                      <AddEditRecordDialog record={{...record, petId: pet.id}} pet={pet} type="Vaccination">
                        <Button variant="ghost" size="icon"><Edit className="h-4 w-4" /></Button>
                      </AddEditRecordDialog>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon" disabled={isDeleting}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Esta ação não pode ser desfeita. Isso excluirá permanentemente este registro de
                               vacina e qualquer despesa associada.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(record.id)}
                              className="bg-destructive hover:bg-destructive/90"
                              disabled={isDeleting}
                            >
                              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                              Excluir
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  </TableRow>
                ))}
                {vaccinations.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">
                  Nenhuma vacina registrada.
                </TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>

          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Medicamentos</h3>
              <AddEditRecordDialog pet={pet} type="Medication">
                <Button variant="outline" size="sm"><PlusCircle className="mr-2 h-4 w-4" /> Adicionar Medicamento</Button>
              </AddEditRecordDialog>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Medicamento</TableHead>
                  <TableHead>Data Início</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {medications.map((record) => {
                  const medStatus = getMedicationStatus(record);
                  return (
                    <TableRow key={record.id}>
                      <TableCell className="font-medium">{record.name}</TableCell>
                      <TableCell>{new Date(record.date).toLocaleDateString("pt-BR", {timeZone: "UTC"})}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={cn("text-white", medStatus.color)}>
                          {medStatus.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-xs truncate">{record.description}</TableCell>
                      <TableCell className="text-right">
                        <AddEditRecordDialog record={{...record, petId: pet.id}} pet={pet} type="Medication">
                          <Button variant="ghost" size="icon"><Edit className="h-4 w-4" /></Button>
                        </AddEditRecordDialog>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" disabled={isDeleting}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Esta ação não pode ser desfeita. Isso excluirá permanentemente este registro
                                de medicamento e qualquer despesa associada.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(record.id)}
                                className="bg-destructive hover:bg-destructive/90"
                                disabled={isDeleting}
                              >
                                {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Excluir
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {medications.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">
                  Nenhum medicamento registrado.
                </TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>

          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Consultas</h3>
              <AddEditRecordDialog pet={pet} type="Consultation">
                <Button variant="outline" size="sm"><PlusCircle className="mr-2 h-4 w-4" /> Adicionar Consulta</Button>
              </AddEditRecordDialog>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Motivo</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Local</TableHead>
                  <TableHead>Anotações</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {consultations.map((record) => {
                  const address = record.location ? getAddressForLocation(record.location) : null;
                  return (
                    <TableRow key={record.id}>
                      <TableCell className="flex items-center gap-2">
                        {record.isEmergency && (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <AlertTriangle className="h-4 w-4 text-destructive" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Emergência / Pronto Atendimento</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}
                        {record.name}
                      </TableCell>
                      <TableCell>{new Date(record.date).toLocaleDateString("pt-BR", {timeZone: "UTC"})}</TableCell>
                      <TableCell>
                        {address ? (
                          <Link
                            href={generateMapsLink(address)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-primary hover:underline flex items-center gap-1"
                          >
                            {record.location} <ExternalLink className="h-3 w-3" />
                          </Link>
                        ) : (
                          record.location || "--"
                        )}
                      </TableCell>
                      <TableCell>{record.description}</TableCell>
                      <TableCell className="text-right">
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className="relative inline-flex">
                                {(record.attachmentUrls && record.attachmentUrls.length > 0) ? (
                                  <>
                                    <Paperclip className="h-4 w-4" />
                                    <span className="absolute -top-1 -right-1 flex h-3 w-3">
                                      <span className="relative inline-flex rounded-full h-3 w-3 bg-primary
                                        text-primary-foreground text-[8px] justify-center items-center">
                                        {record.attachmentUrls.length}
                                      </span>
                                    </span>
                                  </>
                                ) : <div className="w-4 h-4 inline-block"></div>}
                              </div>
                            </TooltipTrigger>
                            {record.attachmentUrls && record.attachmentUrls.length > 0 && (
                              <TooltipContent>
                                <div className="flex flex-col gap-2">
                                  {record.attachmentUrls.map((url, index) => (
                                    <Link key={index} href={url} target="_blank"
                                      className="text-primary underline hover:text-accent">
                                      Ver anexo {index + 1}
                                    </Link>
                                  ))}
                                </div>
                              </TooltipContent>
                            )}
                          </Tooltip>
                        </TooltipProvider>
                        <AddEditRecordDialog record={{...record, petId: pet.id}} pet={pet} type="Consultation">
                          <Button variant="ghost" size="icon"><Edit className="h-4 w-4" /></Button>
                        </AddEditRecordDialog>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" disabled={isDeleting}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Esta ação não pode ser desfeita. Isso excluirá permanentemente este
                                registro de consulta e qualquer despesa associada.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(record.id)}
                                className="bg-destructive hover:bg-destructive/90"
                                disabled={isDeleting}>
                                {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Excluir
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {consultations.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">
                  Nenhuma consulta registrada.
                </TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </div>
      );
    }
  };


  return (
    <Card>
      <CardHeader>
        <CardTitle>Registros Veterinários e de Cuidados</CardTitle>
        <CardDescription>
          Um registro de vacinas, medicamentos, consultas e outros cuidados de {pet.name}.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {renderContent()}
      </CardContent>
    </Card>
  );
}

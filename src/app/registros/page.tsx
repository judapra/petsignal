
"use client";

import React, { useMemo, useState, useEffect } from "react";
import { usePetContext } from "@/context/pet-context";
import {
  Loader2,
  Stethoscope,
  Syringe,
  Banknote,
  Microscope,
  Download,
  ExternalLink,
  Pill,
  PlusCircle,
  Droplets,
  Edit,
  Trash2,
  FileText,
  AlertTriangle,
  Paperclip,
  Repeat,
  CheckCircle,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { AddEditRecordDialog } from "@/app/(components)/add-edit-medical-record";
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
import {
  deleteMedicalRecord,
  deleteExamination,
  deleteExpense,
  completeBathAndGrooming,
} from "@/lib/data";
import { AddEditExpenseDialog } from "@/app/(components)/add-edit-expense";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { generateRecurringExpenses, cn } from "@/lib/utils";
import type { MedicalRecord, Pet } from "@/lib/types";


function AllConsultationsTable() {
  const { pets, careLocations, fetchData } = usePetContext();
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);

  const generateMapsLink = (address: string) =>
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      address
    )}`;
  const getAddressForLocation = (locationName: string) =>
    careLocations.find((l) => l.name === locationName)?.address || null;

  const allConsultations = useMemo(() => {
    return pets
      .flatMap((pet) =>
        (pet.medicalHistory || [])
          .filter((record) => record.type === "Consultation")
          .map((record) => ({ ...record, petName: pet.name, petId: pet.id }))
      )
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [pets]);

  const handleDelete = async (petId: string, recordId: string) => {
    setIsDeleting(true);
    try {
      await deleteMedicalRecord(petId, recordId);
      toast({ title: "Registro Excluído" });
      await fetchData();
    } catch (e: unknown) {
      const error = e as Error;
      toast({
        variant: "destructive",
        title: "Erro ao Excluir",
        description: error.message || "Ocorreu um erro.",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Todas as Consultas</CardTitle>
        <CardDescription>
          Registro de todas as consultas, ordenadas da mais recente para a mais
          antiga.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data</TableHead>
              <TableHead>Pet</TableHead>
              <TableHead>Motivo</TableHead>
              <TableHead>Local</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {allConsultations.length > 0 ? (
              allConsultations.map((record) => {
                const address = record.location ?
                  getAddressForLocation(record.location) :
                  null;
                return (
                  <TableRow key={record.id}>
                    <TableCell>
                      {new Date(record.date).toLocaleDateString("pt-BR", {
                        timeZone: "UTC",
                      })}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{record.petName}</Badge>
                    </TableCell>
                    <TableCell className="font-medium flex items-center gap-2">
                      {record.isEmergency && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <AlertTriangle className="h-4 w-4 text-destructive" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Emergência</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                      {record.name}
                    </TableCell>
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
                    <TableCell className="text-right">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="relative inline-flex mr-2">
                              {record.attachmentUrls &&
                              record.attachmentUrls.length > 0 ? (
                                <>
                                  <Paperclip className="h-4 w-4" />
                                  <span className="absolute -top-1 -right-1 flex h-3 w-3">
                                    <span
                                      className="relative inline-flex rounded-full h-3 w-3 bg-primary
                                      text-primary-foreground text-[8px] justify-center items-center"
                                    >
                                      {record.attachmentUrls.length}
                                    </span>
                                  </span>
                                </>
                              ) : (
                                <div className="w-4 h-4 inline-block"></div>
                              )}
                            </div>
                          </TooltipTrigger>
                          {record.attachmentUrls &&
                            record.attachmentUrls.length > 0 && (
                              <TooltipContent>
                                <div className="flex flex-col gap-2 p-1">
                                  <p className="font-semibold mb-1">Anexos:</p>
                                  {record.attachmentUrls.map((url, index) => (
                                    <Link
                                      key={index}
                                      href={url}
                                      target="_blank"
                                      className="text-primary underline hover:text-accent text-sm"
                                    >
                                      Ver anexo {index + 1}
                                    </Link>
                                  ))}
                                </div>
                              </TooltipContent>
                            )}
                        </Tooltip>
                      </TooltipProvider>
                      <AddEditRecordDialog
                        record={record}
                        pets={pets}
                        type="Consultation"
                      >
                        <Button variant="ghost" size="icon">
                          <Edit className="h-4 w-4" />
                        </Button>
                      </AddEditRecordDialog>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={isDeleting}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>
                              Você tem certeza?
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              Esta ação não pode ser desfeita e excluirá o
                              registro.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() =>
                                handleDelete(record.petId, record.id)
                              }
                              className="bg-destructive hover:bg-destructive/90"
                              disabled={isDeleting}
                            >
                              {isDeleting && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              )}
                              Excluir
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="text-center text-muted-foreground"
                >
                  Nenhuma consulta registrada.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function AllVaccinesTable() {
  const { pets, careLocations, fetchData } = usePetContext();
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);

  const generateMapsLink = (address: string) =>
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      address
    )}`;
  const getAddressForLocation = (locationName: string) =>
    careLocations.find((l) => l.name === locationName)?.address || null;

  const allVaccines = useMemo(() => {
    return pets
      .flatMap((pet) =>
        (pet.medicalHistory || [])
          .filter((record) => record.type === "Vaccination")
          .map((record) => ({ ...record, petName: pet.name, petId: pet.id }))
      )
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [pets]);

  const handleDelete = async (petId: string, recordId: string) => {
    setIsDeleting(true);
    try {
      await deleteMedicalRecord(petId, recordId);
      toast({ title: "Registro Excluído" });
      await fetchData();
    } catch (e: unknown) {
      const error = e as Error;
      toast({
        variant: "destructive",
        title: "Erro ao Excluir",
        description: error.message || "Ocorreu um erro.",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Todas as Vacinas</CardTitle>
        <CardDescription>
          Registro de todas as vacinas, ordenadas da mais recente para a mais
          antiga.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data</TableHead>
              <TableHead>Pet</TableHead>
              <TableHead>Vacina</TableHead>
              <TableHead>Local</TableHead>
              <TableHead>Próxima Dose</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {allVaccines.length > 0 ? (
              allVaccines.map((record) => {
                const address = record.location ?
                  getAddressForLocation(record.location) :
                  null;
                return (
                  <TableRow key={record.id}>
                    <TableCell>
                      {new Date(record.date).toLocaleDateString("pt-BR", {
                        timeZone: "UTC",
                      })}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{record.petName}</Badge>
                    </TableCell>
                    <TableCell className="font-medium">{record.name}</TableCell>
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
                    <TableCell>
                      {record.nextDueDate ?
                        new Date(record.nextDueDate).toLocaleDateString(
                          "pt-BR",
                          { timeZone: "UTC" }
                        ) :
                        "--"}
                    </TableCell>
                    <TableCell className="text-right">
                      {record.vaccinationProofUrl && (
                        <a
                          href={record.vaccinationProofUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button variant="ghost" size="icon">
                            <FileText className="h-4 w-4" />
                          </Button>
                        </a>
                      )}
                      <AddEditRecordDialog
                        record={record}
                        pets={pets}
                        type="Vaccination"
                      >
                        <Button variant="ghost" size="icon">
                          <Edit className="h-4 w-4" />
                        </Button>
                      </AddEditRecordDialog>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={isDeleting}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>
                              Você tem certeza?
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              Esta ação não pode ser desfeita e excluirá o
                              registro.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() =>
                                handleDelete(record.petId, record.id)
                              }
                              className="bg-destructive hover:bg-destructive/90"
                              disabled={isDeleting}
                            >
                              {isDeleting && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              )}
                              Excluir
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center text-muted-foreground"
                >
                  Nenhuma vacina registrada.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function AllMedicationsTable() {
  const { pets, fetchData } = usePetContext();
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);

  const getMedicationStatus = (
    record: MedicalRecord
  ): { status: "active" | "finished"; label: string; color: string } => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (record.isContinuous) {
      return { status: "active", label: "Uso Contínuo", color: "bg-green-500" };
    }
    if (record.endDate) {
      const endDate = new Date(record.endDate);
      endDate.setHours(0, 0, 0, 0);
      if (today > endDate) {
        return { status: "finished", label: "Finalizado", color: "bg-gray-500" };
      }
    }
    return { status: "active", label: "Em uso", color: "bg-blue-500" };
  };

  const allMedications = useMemo(() => {
    return pets
      .flatMap((pet) =>
        (pet.medicalHistory || [])
          .filter((record) => record.type === "Medication")
          .map((record) => ({ ...record, petName: pet.name, petId: pet.id }))
      )
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [pets]);

  const handleDelete = async (petId: string, recordId: string) => {
    setIsDeleting(true);
    try {
      await deleteMedicalRecord(petId, recordId);
      toast({ title: "Registro Excluído" });
      await fetchData();
    } catch (e: unknown) {
      const error = e as Error;
      toast({
        variant: "destructive",
        title: "Erro ao Excluir",
        description: error.message || "Ocorreu um erro.",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Todos os Medicamentos</CardTitle>
        <CardDescription>
          Registro de todos os medicamentos, ordenados do mais recente para o
          mais antigo.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data Início</TableHead>
              <TableHead>Pet</TableHead>
              <TableHead>Medicamento</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Descrição</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {allMedications.length > 0 ? (
              allMedications.map((record) => {
                const medStatus = getMedicationStatus(record);
                return (
                  <TableRow key={record.id}>
                    <TableCell>
                      {new Date(record.date).toLocaleDateString("pt-BR", {
                        timeZone: "UTC",
                      })}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{record.petName}</Badge>
                    </TableCell>
                    <TableCell className="font-medium">{record.name}</TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={cn("text-white", medStatus.color)}
                      >
                        {medStatus.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-[300px] truncate">
                      {record.description || "-"}
                    </TableCell>
                    <TableCell className="text-right">
                      <AddEditRecordDialog
                        record={record}
                        pets={pets}
                        type="Medication"
                      >
                        <Button variant="ghost" size="icon">
                          <Edit className="h-4 w-4" />
                        </Button>
                      </AddEditRecordDialog>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={isDeleting}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>
                              Você tem certeza?
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              Esta ação não pode ser desfeita e excluirá o
                              registro.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() =>
                                handleDelete(record.petId, record.id)
                              }
                              className="bg-destructive hover:bg-destructive/90"
                              disabled={isDeleting}
                            >
                              {isDeleting && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              )}
                              Excluir
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center text-muted-foreground"
                >
                  Nenhum medicamento registrado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function AllBathAndGroomingTable() {
  const { pets, careLocations, fetchData } = usePetContext();
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);

  const generateMapsLink = (address: string) =>
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      address
    )}`;
  const getAddressForLocation = (locationName: string) =>
    careLocations.find((l) => l.name === locationName)?.address || null;

  const allRecords = useMemo(() => {
    return pets
      .flatMap((pet) =>
        (pet.medicalHistory || [])
          .filter((record) => record.type === "BathAndGrooming")
          .map((record) => {
            const locationName =
              record.description?.match(/Local: (.*?)(,|$)/)?.[1].trim() || "N/A";
            return { ...record, petName: pet.name, petId: pet.id, locationName };
          })
      )
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [pets]);

  const handleDelete = async (petId: string, recordId: string) => {
    setIsDeleting(true);
    try {
      await deleteMedicalRecord(petId, recordId);
      toast({ title: "Registro Excluído" });
      await fetchData();
    } catch (e: unknown) {
      const error = e as Error;
      toast({
        variant: "destructive",
        title: "Erro ao Excluir",
        description: error.message || "Ocorreu um erro.",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCompleteService = async (petId: string, recordId: string) => {
    setIsCompleting(true);
    try {
      await completeBathAndGrooming(petId, recordId);
      toast({
        title: "Serviço Concluído!",
        description:
          "O registro foi marcado como concluído e a despesa foi gerada.",
      });
      await fetchData();
    } catch (e: unknown) {
      const error = e as Error;
      toast({
        variant: "destructive",
        title: "Erro ao Concluir",
        description: error.message || "Não foi possível marcar o serviço como concluído.",
      });
    } finally {
      setIsCompleting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Todos os Banhos e Tosas</CardTitle>
        <CardDescription>
          Um registro de todos os banhos e tosas para todos os seus pets.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data</TableHead>
              <TableHead>Pet</TableHead>
              <TableHead>Serviço</TableHead>
              <TableHead>Local</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {allRecords.length > 0 ? (
              allRecords.map((record) => {
                const address = getAddressForLocation(record.locationName);
                return (
                  <TableRow key={record.id}>
                    <TableCell>
                      {new Date(record.date).toLocaleDateString("pt-BR", {
                        timeZone: "UTC",
                      })}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{record.petName}</Badge>
                    </TableCell>
                    <TableCell className="font-medium">{record.name}</TableCell>
                    <TableCell>
                      {address ? (
                        <Link
                          href={generateMapsLink(address)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-primary hover:underline flex items-center gap-1"
                        >
                          {record.locationName}{" "}
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      ) : (
                        record.locationName
                      )}
                    </TableCell>
                    <TableCell>
                      {record.status === "completed" ? (
                        <Badge
                          variant="secondary"
                          className="bg-green-100 text-green-800"
                        >
                          Concluído
                        </Badge>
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
                                onClick={() =>
                                  handleCompleteService(record.petId, record.id)
                                }
                                disabled={isCompleting}
                              >
                                {isCompleting ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <CheckCircle className="h-4 w-4 text-green-600" />
                                )}
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Marcar como Concluído</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                      <AddEditRecordDialog
                        record={record}
                        pets={pets}
                        type="BathAndGrooming"
                      >
                        <Button variant="ghost" size="icon">
                          <Edit className="h-4 w-4" />
                        </Button>
                      </AddEditRecordDialog>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={isDeleting}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>
                              Você tem certeza?
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                              Esta ação não pode ser desfeita e excluirá o
                              registro.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() =>
                                handleDelete(record.petId, record.id)
                              }
                              className="bg-destructive hover:bg-destructive/90"
                              disabled={isDeleting}
                            >
                              {isDeleting && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              )}
                              Excluir
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center text-muted-foreground"
                >
                  Nenhum registro de banho e tosa.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function AllExamsTable() {
  const { pets, fetchData } = usePetContext();
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);

  const allExams = useMemo(() => {
    return pets
      .flatMap((pet) =>
        (pet.examinations || []).map((exam) => ({
          ...exam,
          petName: pet.name,
          petId: pet.id,
        }))
      )
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [pets]);

  const handleDelete = async (petId: string, examId: string) => {
    setIsDeleting(true);
    try {
      await deleteExamination(petId, examId);
      toast({ title: "Exame Excluído" });
      await fetchData();
    } catch (e: unknown) {
      const error = e as Error;
      toast({
        variant: "destructive",
        title: "Erro ao Excluir",
        description: error.message || "Ocorreu um erro.",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Todos os Exames</CardTitle>
        <CardDescription>
          Registro de todos os exames, ordenados do mais recente para o mais
          antigo.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data</TableHead>
              <TableHead>Pet</TableHead>
              <TableHead>Nome do Exame</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {allExams.length > 0 ? (
              allExams.map((exam) => (
                <TableRow key={exam.id}>
                  <TableCell>
                    {new Date(exam.date).toLocaleDateString("pt-BR", {
                      timeZone: "UTC",
                    })}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{exam.petName}</Badge>
                  </TableCell>
                  <TableCell className="font-medium">{exam.name}</TableCell>
                  <TableCell className="text-right">
                    {exam.fileUrl && (
                      <a
                        href={exam.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button variant="ghost" size="icon">
                          <Download className="h-4 w-4" />
                        </Button>
                      </a>
                    )}
                    {/* O AddEdit para exames é específico, não usa o global. Redirecionar por enquanto. */}
                    <Button asChild variant="ghost" size="icon">
                      <Link href={`/pets/${exam.petId}?tab=exams`}>
                        <Edit className="h-4 w-4" />
                      </Link>
                    </Button>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={isDeleting}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Esta ação não pode ser desfeita e excluirá o exame.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(exam.petId, exam.id)}
                            className="bg-destructive hover:bg-destructive/90"
                            disabled={isDeleting}
                          >
                            {isDeleting && (
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            Excluir
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="text-center text-muted-foreground"
                >
                  Nenhum exame registrado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function AllExpensesTable() {
  const { pets: originalPets, fetchData } = usePetContext();
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedPetId, setSelectedPetId] = useState("all");
  const [processedPets, setProcessedPets] = useState<Pet[]>(originalPets);

  useEffect(() => {
    setProcessedPets(generateRecurringExpenses(originalPets));
  }, [originalPets]);

  const filteredExpenses = useMemo(() => {
    const allExpenses = processedPets
      .flatMap((pet) =>
        (pet.expenses || []).map((expense) => ({
          ...expense,
          petName: pet.name,
          petId: pet.id,
        }))
      )
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    if (selectedPetId === "all") {
      return allExpenses;
    }
    return allExpenses.filter((expense) => expense.petId === selectedPetId);
  }, [processedPets, selectedPetId]);

  const totalFiltered = filteredExpenses.reduce(
    (sum, expense) => sum + expense.cost,
    0
  );

  const handleDelete = async (petId: string, expenseId: string) => {
    setIsDeleting(true);
    try {
      await deleteExpense(petId, expenseId);
      toast({ title: "Despesa Excluída" });
      await fetchData();
    } catch (e: unknown) {
      const error = e as Error;
      toast({
        variant: "destructive",
        title: "Erro ao Excluir",
        description: error.message || "Ocorreu um erro.",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <CardTitle>Todas as Despesas</CardTitle>
          <CardDescription>
            Registro de todas as despesas. Total filtrado: R${" "}
            {totalFiltered.toFixed(2).replace(".", ",")}
          </CardDescription>
        </div>
        <div className="w-full max-w-[200px] space-y-2">
          <Label htmlFor="pet-filter">Filtrar por pet</Label>
          <Select value={selectedPetId} onValueChange={setSelectedPetId}>
            <SelectTrigger id="pet-filter">
              <SelectValue placeholder="Selecione um pet" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os pets</SelectItem>
              {processedPets.map((pet) => (
                <SelectItem key={pet.id} value={pet.id}>
                  {pet.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data</TableHead>
              <TableHead>Pet</TableHead>
              <TableHead>Item/Serviço</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead className="text-right">Custo</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredExpenses.length > 0 ? (
              filteredExpenses.map((expense) => (
                <TableRow key={expense.id}>
                  <TableCell>
                    {new Date(expense.date).toLocaleDateString("pt-BR", {
                      timeZone: "UTC",
                    })}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{expense.petName}</Badge>
                  </TableCell>
                  <TableCell className="font-medium flex items-center gap-2">
                    {expense.isRecurring && (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            <Repeat className="h-4 w-4 text-muted-foreground" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Despesa Recorrente</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )}
                    {expense.item}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{expense.category}</Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    R$ {expense.cost.toFixed(2).replace(".", ",")}
                  </TableCell>
                  <TableCell className="text-right">
                    <AddEditExpenseDialog
                      pets={processedPets}
                      expense={{ ...expense, petId: expense.petId }}
                    >
                      <Button variant="ghost" size="icon">
                        <Edit className="h-4 w-4" />
                      </Button>
                    </AddEditExpenseDialog>
                    <AlertDialog>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span
                              tabIndex={expense.originatingRecordId ? 0 : -1}
                            >
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  disabled={
                                    isDeleting || !!expense.originatingRecordId
                                  }
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                            </span>
                          </TooltipTrigger>
                          {!!expense.originatingRecordId && (
                            <TooltipContent>
                              <p>
                                Despesa de registro médico, só pode ser
                                excluída com ele.
                              </p>
                            </TooltipContent>
                          )}
                        </Tooltip>
                      </TooltipProvider>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Esta ação não pode ser desfeita.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() =>
                              handleDelete(expense.petId, expense.id)
                            }
                            className="bg-destructive hover:bg-destructive/90"
                            disabled={isDeleting}
                          >
                            {isDeleting && (
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            Excluir
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="text-center text-muted-foreground"
                >
                  Nenhuma despesa registrada para a seleção atual.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

export default function RegistrosPage() {
    const { pets, isLoading } = usePetContext();
    const router = useRouter();
    const searchParams = useSearchParams();
    const currentTab = searchParams.get("tab") || "consultations";

    const handleTabChange = (value: string) => {
        router.push(`/registros?tab=${value}`, { scroll: false });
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
                <h1 className="text-3xl font-bold font-headline">Registros Gerais</h1>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button disabled={pets.length === 0}>
                            <PlusCircle className="mr-2 h-4 w-4" /> Adicionar Registro
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                        <AddEditRecordDialog pets={pets} type="Consultation">
                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                <Stethoscope className="mr-2 h-4 w-4" />Nova Consulta
                            </DropdownMenuItem>
                        </AddEditRecordDialog>
                        <AddEditRecordDialog pets={pets} type="Vaccination">
                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                <Syringe className="mr-2 h-4 w-4" /> Nova Vacina
                            </DropdownMenuItem>
                        </AddEditRecordDialog>
                        <AddEditRecordDialog pets={pets} type="Medication">
                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                <Pill className="mr-2 h-4 w-4" />Novo Medicamento
                            </DropdownMenuItem>
                        </AddEditRecordDialog>
                        <AddEditRecordDialog pets={pets} type="BathAndGrooming">
                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                <Droplets className="mr-2 h-4 w-4" />Novo Banho e Tosa
                            </DropdownMenuItem>
                        </AddEditRecordDialog>
                        <DropdownMenuSeparator />
                        <AddEditExpenseDialog pets={pets}>
                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                <Banknote className="mr-2 h-4 w-4" />Nova Despesa
                            </DropdownMenuItem>
                        </AddEditExpenseDialog>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
            <Tabs value={currentTab} onValueChange={handleTabChange} className="w-full">
                <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 md:grid-cols-6 mb-4">
                    <TabsTrigger value="consultations"><Stethoscope className="w-4 h-4 mr-2" />Consultas</TabsTrigger>
                    <TabsTrigger value="vaccines"><Syringe className="w-4 h-4 mr-2" />Vacinas</TabsTrigger>
                    <TabsTrigger value="medications"><Pill className="w-4 h-4 mr-2" />Medicamentos</TabsTrigger>
                    <TabsTrigger value="bath"><Droplets className="w-4 h-4 mr-2" />Banho e Tosa</TabsTrigger>
                    <TabsTrigger value="exams"><Microscope className="w-4 h-4 mr-2" />Exames</TabsTrigger>
                    <TabsTrigger value="expenses"><Banknote className="w-4 h-4 mr-2" />Despesas</TabsTrigger>
                </TabsList>

                <TabsContent value="consultations">
                    <AllConsultationsTable />
                </TabsContent>
                <TabsContent value="vaccines">
                    <AllVaccinesTable />
                </TabsContent>
                <TabsContent value="medications">
                    <AllMedicationsTable />
                </TabsContent>
                <TabsContent value="bath">
                    <AllBathAndGroomingTable />
                </TabsContent>
                <TabsContent value="exams">
                    <AllExamsTable />
                </TabsContent>
                <TabsContent value="expenses">
                    <AllExpensesTable />
                </TabsContent>
            </Tabs>
        </div>
    );
}

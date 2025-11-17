
"use client";

import type {Pet, Examination} from "@/lib/types";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card";
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from "@/components/ui/table";
import {Button} from "@/components/ui/button";
import {PlusCircle, Download, Edit, Trash2, Loader2, FileText} from "lucide-react";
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
import {Label} from "@/components/ui/label";
import {Input} from "@/components/ui/input";
import {Textarea} from "@/components/ui/textarea";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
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
import {useState, useMemo} from "react";
import {useAuth} from "@/hooks/use-auth";
import {useToast} from "@/hooks/use-toast";
import {usePetContext} from "@/context/pet-context";
import {addExamination, deleteExamination, updateExamination, uploadExamFile} from "@/lib/data";
import {ScrollArea} from "@/components/ui/scroll-area";
import Link from "next/link";


function AddEditExaminationDialog({pet, examination, children}: { pet: Pet, examination?: Examination, children: React.ReactNode }) {
  const {user} = useAuth();
  const {toast} = useToast();
  const {fetchData} = usePetContext();

  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  const isEditMode = !!examination;

  const consultations = useMemo(() => {
    if (!pet.medicalHistory) return [];
    return [...pet.medicalHistory]
      .filter((record) => record.type === "Consultation")
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [pet.medicalHistory]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    } else {
      setFile(null);
    }
  };

  const resetForm = () => {
    setFile(null);
    setOpen(false);
    setIsSubmitting(false);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) {
      toast({variant: "destructive", title: "Erro de autenticação"});
      return;
    }

    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    const examName = formData.get("exam-name") as string;
    const examDate = formData.get("exam-date") as string;

    if (!examName || !examDate) {
      toast({
        variant: "destructive",
        title: "Campos obrigatórios",
        description: "Por favor, preencha o nome e a data do exame.",
      });
      setIsSubmitting(false);
      return;
    }

    try {
      let fileUrl: string | undefined = examination?.fileUrl;
      if (file) {
        toast({title: "Enviando arquivo...", description: "Aguarde um instante."});
        fileUrl = await uploadExamFile(file, user.uid, pet.id) || undefined;
      }

      const examConsultationId = formData.get("exam-consultation") as string | undefined;
      const costStr = (formData.get("exam-cost") as string || "0").replace(",", ".");
      const cost = parseFloat(costStr);

      const examData: Partial<Examination> = {
        name: examName,
        date: examDate,
        time: formData.get("exam-time") as string || undefined,
        cost: (cost && cost > 0) ? cost : undefined,
        consultationId: (examConsultationId && examConsultationId !== "none") ? examConsultationId : undefined,
        results: formData.get("exam-results") as string || "",
        fileUrl: fileUrl,
        fileName: file ? file.name : examination?.fileName,
      };

      if (isEditMode && examination.id) {
        await updateExamination(pet.id, examination.id, examData);
        toast({
          title: "Exame Atualizado!",
          description: "O exame foi atualizado com sucesso.",
        });
      } else {
        await addExamination(pet.id, examData as Omit<Examination, "id">);
        toast({
          title: "Exame adicionado!",
          description: "O novo exame foi salvo no perfil do seu pet.",
        });
      }

      await fetchData();
      resetForm();
    } catch (error) {
      console.error("Erro ao salvar exame:", error);
      toast({
        variant: "destructive",
        title: "Erro ao Salvar",
        description: "Não foi possível salvar o exame. Tente novamente.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      setOpen(isOpen);
      if (!isOpen) resetForm();
    }}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{isEditMode ? "Editar Exame" : "Enviar Novo Exame"}</DialogTitle>
            <DialogDescription>
              {isEditMode ?
                `Editando o exame "${examination?.name}"` :
                `Faça o upload de um novo resultado de exame para ${pet.name}.`}
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[60vh] max-h-[calc(80vh-200px)]">
            <div className="grid gap-4 py-4 pr-6">
              <div className="space-y-2">
                <Label htmlFor="exam-name">Nome do Exame *</Label>
                <Input
                  id="exam-name"
                  name="exam-name"
                  defaultValue={examination?.name}
                  placeholder="ex: Hemograma Completo"
                  required
                  disabled={isSubmitting}/>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="exam-date">Data *</Label>
                  <Input
                    id="exam-date"
                    name="exam-date"
                    type="date"
                    defaultValue={examination?.date || new Date().toISOString().split("T")[0]}
                    required
                    disabled={isSubmitting}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="exam-time">Horário</Label>
                  <Input id="exam-time" name="exam-time" type="time"
                    defaultValue={examination?.time} disabled={isSubmitting}/>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="exam-cost">Custo (R$)</Label>
                  <Input
                    id="exam-cost"
                    name="exam-cost"
                    type="number"
                    step="0.01"
                    defaultValue={examination?.cost}
                    placeholder="Opcional"
                    disabled={isSubmitting}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="exam-consultation">Consulta Relacionada</Label>
                  <Select name="exam-consultation" defaultValue={examination?.consultationId || "none"} disabled={isSubmitting}>
                    <SelectTrigger id="exam-consultation">
                      <SelectValue placeholder="Selecione a consulta" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Nenhuma</SelectItem>
                      {consultations.length > 0 ? (
                        consultations.map((consult) => (
                          <SelectItem key={consult.id} value={consult.id}>
                            {new Date(consult.date).toLocaleDateString("pt-BR", {timeZone: "UTC"})} - {consult.name}
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="none" disabled>Nenhuma consulta encontrada</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="exam-results">Resultados</Label>
                <Textarea
                  id="exam-results"
                  name="exam-results"
                  defaultValue={examination?.results}
                  placeholder="Insira os resultados do exame manualmente (opcional)..."
                  className="col-span-3"
                  disabled={isSubmitting}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="exam-file">Arquivo do Exame</Label>
                <Input
                  id="exam-file"
                  name="exam-file"
                  type="file"
                  onChange={handleFileChange}
                  className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold
                    file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
                  disabled={isSubmitting}
                />
                {file && <p className="text-xs text-muted-foreground mt-1">Novo arquivo: {file.name}</p>}
                {isEditMode && examination?.fileUrl && !file && (
                  <p className="text-xs text-muted-foreground mt-1">
                    <Link href={examination.fileUrl} target="_blank" className="text-primary underline hover:text-accent">
                      Ver arquivo existente
                    </Link>. Envie um novo para substituir.
                  </p>
                )}
              </div>
            </div>
          </ScrollArea>
          <DialogFooter className="pt-4 mt-4 border-t">
            <DialogClose asChild>
              <Button type="button" variant="secondary" disabled={isSubmitting}>Cancelar</Button>
            </DialogClose>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isSubmitting ? "Salvando..." : isEditMode ? "Salvar Alterações" : "Salvar Exame"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}


export default function ExaminationRecords({pet}: { pet: Pet }) {
  const [isDeleting, setIsDeleting] = useState(false);

  const {toast} = useToast();
  const {fetchData} = usePetContext();

  const sortedExaminations = useMemo(() => {
    if (!pet.examinations) return [];
    return [...pet.examinations].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [pet.examinations]);

  const handleDelete = async (examId: string) => {
    setIsDeleting(true);
    try {
      await deleteExamination(pet.id, examId);
      toast({
        title: "Exame Excluído",
        description: "O registro do exame foi removido com sucesso.",
      });
      await fetchData();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao Excluir",
        description: "Não foi possível remover o exame. Tente novamente.",
      });
      console.error("Erro ao excluir exame:", error);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Resultados de Exames</CardTitle>
        <CardDescription>
          Armazene e visualize os resultados dos exames de {pet.name}.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex justify-end mb-4">
          <AddEditExaminationDialog pet={pet}>
            <Button variant="outline"><PlusCircle className="mr-2 h-4 w-4" /> Enviar Arquivo de Exame</Button>
          </AddEditExaminationDialog>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome do Exame</TableHead>
              <TableHead>Data</TableHead>
              <TableHead>Horário</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedExaminations.map((exam) => (
              <TableRow key={exam.id}>
                <TableCell className="font-medium">{exam.name}</TableCell>
                <TableCell>{new Date(exam.date).toLocaleDateString("pt-BR", {timeZone: "UTC"})}</TableCell>
                <TableCell>{exam.time || "--"}</TableCell>
                <TableCell className="text-right">
                  {exam.fileUrl ? (
                    <a href={exam.fileUrl} target="_blank" rel="noopener noreferrer">
                      <Button variant="ghost" size="icon"><Download className="h-4 w-4" /></Button>
                    </a>
                  ) : (
                    <Button variant="ghost" size="icon" disabled>
                      <FileText className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  )}
                  <AddEditExaminationDialog pet={pet} examination={exam}>
                    <Button variant="ghost" size="icon"><Edit className="h-4 w-4" /></Button>
                  </AddEditExaminationDialog>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon" disabled={isDeleting}><Trash2 className="h-4 w-4" /></Button>
                    </AlertDialogTrigger>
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
                          onClick={() => handleDelete(exam.id)}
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
            {sortedExaminations.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground">
                  Nenhum resultado de exame enviado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}


"use client";

import type {Pet, WeightLog} from "@/lib/types";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card";
import {ChartContainer, ChartConfig, ChartTooltip, ChartTooltipContent} from "@/components/ui/chart";
import {Area, AreaChart, CartesianGrid, XAxis, YAxis} from "recharts";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {PlusCircle, Edit, Trash2, Loader2} from "lucide-react";
import React, {useMemo, useState} from "react";
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from "@/components/ui/table";
import {useToast} from "@/hooks/use-toast";
import {usePetContext} from "@/context/pet-context";
import {addWeightLog, deleteWeightLog, updateWeightLog} from "@/lib/data";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";


function AddEditWeightDialog({pet, log, children}: { pet: Pet; log?: WeightLog; children: React.ReactNode }) {
  const {toast} = useToast();
  const {fetchData} = usePetContext();
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditMode = !!log;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    const date = formData.get("weight-date") as string;
    const weightStr = (formData.get("weight-value") as string || "0").replace(",", ".");
    const weight = parseFloat(weightStr);

    if (!date || isNaN(weight) || weight <= 0) {
      toast({variant: "destructive", title: "Dados inválidos"});
      setIsSubmitting(false);
      return;
    }

    const newLog: Omit<WeightLog, "createdAt" | "createdBy" | "createdByName"> = {date, weight};

    try {
      if (isEditMode && log) {
        await updateWeightLog(pet.id, log, newLog);
        toast({title: "Registro de peso atualizado!"});
      } else {
        await addWeightLog(pet.id, newLog);
        toast({title: "Peso registrado!"});
        (e.target as HTMLFormElement).reset();
      }
      await fetchData();
      setIsOpen(false);
    } catch (error) {
      toast({variant: "destructive", title: "Erro ao Salvar", description: error instanceof Error ? error.message : "Ocorreu um erro."});
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditMode ? "Editar Registro de Peso" : "Registrar Novo Peso"}</DialogTitle>
          <DialogDescription>
            {isEditMode ? `Editando registro de ${pet.name}.` : `Adicione um novo registro de peso para ${pet.name}.`}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="weight-date">Data</Label>
              <Input
                id="weight-date"
                name="weight-date"
                type="date"
                defaultValue={log?.date || new Date().toISOString().split("T")[0]}
                required
                disabled={isSubmitting} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="weight-value">Peso (kg)</Label>
              <Input
                id="weight-value"
                name="weight-value"
                type="number"
                step="0.01"
                defaultValue={log?.weight}
                placeholder="ex: 30,55"
                required
                disabled={isSubmitting} />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild><Button type="button" variant="secondary" disabled={isSubmitting}>Cancelar</Button></DialogClose>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEditMode ? "Salvar Alterações" : "Adicionar Registro"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}


export default function WeightChart({pet}: { pet: Pet }) {
  const {toast} = useToast();
  const {fetchData} = usePetContext();
  const [isDeleting, setIsDeleting] = useState(false);

  const sortedWeightHistory = useMemo(() => {
    if (!pet.weightHistory) return [];
    return [...pet.weightHistory].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [pet.weightHistory]);

  const chartData = useMemo(() => {
    // Chart needs data sorted from oldest to newest
    const sortedForChart = [...(pet.weightHistory || [])].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    return sortedForChart.map((entry) => ({
      date: new Date(entry.date).toLocaleDateString("pt-BR", {month: "short", year: "numeric", timeZone: "UTC"}),
      weight: entry.weight,
    }));
  }, [pet.weightHistory]);


  const chartConfig = {
    weight: {
      label: "Peso (kg)",
      color: "hsl(var(--primary))",
    },
  } satisfies ChartConfig;


  const handleDelete = async (weightLog: WeightLog) => {
    setIsDeleting(true);
    try {
      await deleteWeightLog(pet.id, weightLog);
      toast({
        title: "Registro de Peso Excluído",
        description: "O registro foi removido com sucesso.",
      });
      await fetchData();
    } catch (error) {
      console.error("Erro ao excluir peso:", error);
      toast({
        variant: "destructive",
        title: "Erro ao Excluir",
        description: "Não foi possível remover o registro de peso.",
      });
    } finally {
      setIsDeleting(false);
    }
  };


  return (
    <Card>
      <CardHeader>
        <CardTitle>Controle de Peso</CardTitle>
        <CardDescription>
          Monitore o peso de {pet.name} ao longo do tempo. Peso atual: {pet.weight.toFixed(2).replace(".", ",")} kg.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <div>
          <h3 className="text-lg font-semibold mb-4">Gráfico de Peso</h3>
          {chartData.length > 1 ? (
            <ChartContainer config={chartConfig} className="h-[250px] w-full">
              <AreaChart
                accessibilityLayer
                data={chartData}
                margin={{
                  left: 12,
                  right: 12,
                }}
              >
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  tickFormatter={(value) => value}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  domain={["dataMin - 2", "dataMax + 2"]}
                />
                <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                <Area
                  dataKey="weight"
                  type="natural"
                  fill="var(--color-weight)"
                  fillOpacity={0.4}
                  stroke="var(--color-weight)"
                  stackId="a"
                />
              </AreaChart>
            </ChartContainer>
          ) : (
            <div className="text-center text-muted-foreground py-8">
                    Adicione pelo menos dois registros de peso para ver o gráfico.
            </div>
          )}
        </div>

        <div>
          <h3 className="text-lg font-semibold mb-4">Histórico de Registros</h3>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Peso (kg)</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedWeightHistory.map((entry, index) => (
                <TableRow key={index}>
                  <TableCell>{new Date(entry.date).toLocaleDateString("pt-BR", {timeZone: "UTC"})}</TableCell>
                  <TableCell>{entry.weight.toFixed(2).replace(".", ",")}</TableCell>
                  <TableCell className="text-right">
                    <AddEditWeightDialog pet={pet} log={entry}>
                      <Button variant="ghost" size="icon"><Edit className="h-4 w-4" /></Button>
                    </AddEditWeightDialog>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" disabled={isDeleting}><Trash2 className="h-4 w-4" /></Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Esta ação não pode ser desfeita.
                            Isso excluirá permanentemente este registro de peso.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(entry)}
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
              ))}
              {sortedWeightHistory.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground">
                    Nenhum peso registrado.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>


        <Card className="bg-secondary/50">
          <CardHeader>
            <AddEditWeightDialog pet={pet}>
              <Button>
                <PlusCircle className="mr-2 h-4 w-4" /> Adicionar Registro de Peso
              </Button>
            </AddEditWeightDialog>
          </CardHeader>
        </Card>
      </CardContent>
    </Card>
  );
}

    
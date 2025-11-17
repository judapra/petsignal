
"use client";

import type {Pet} from "@/lib/types";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card";
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from "@/components/ui/table";
import {Button} from "@/components/ui/button";
import {PlusCircle, Edit, Trash2, Loader2, Repeat} from "lucide-react";
import {Badge} from "@/components/ui/badge";
import {usePetContext} from "@/context/pet-context";
import {useToast} from "@/hooks/use-toast";
import {deleteExpense} from "@/lib/data";
import React, {useState, useMemo, useEffect} from "react";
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
import {Tooltip, TooltipContent, TooltipProvider, TooltipTrigger} from "@/components/ui/tooltip";
import {AddEditExpenseDialog} from "@/app/(components)/add-edit-expense";
import {generateRecurringExpenses} from "@/lib/utils";


export default function ExpenseTracker({pet}: { pet: Pet }) {
  const {fetchData, pets} = usePetContext();
  const {toast} = useToast();
  const [isDeleting, setIsDeleting] = useState(false);
  const [processedPet, setProcessedPet] = useState(pet);

  useEffect(() => {
    if (pet) {
      setProcessedPet(generateRecurringExpenses([pet])[0]);
    }
  }, [pet]);


  const sortedExpenses = useMemo(() => {
    if (!processedPet?.expenses) return [];
    return [...processedPet.expenses].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [processedPet?.expenses]);

  const totalExpenses = processedPet?.expenses?.reduce((sum, expense) => sum + expense.cost, 0) || 0;

  const handleDelete = async (expenseId: string) => {
    setIsDeleting(true);
    try {
      await deleteExpense(pet.id, expenseId);
      toast({
        title: "Despesa Excluída",
        description: "O registro da despesa foi removido.",
      });
      await fetchData();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao Excluir",
        description: error instanceof Error ? error.message : "Não foi possível remover a despesa. Tente novamente.",
      });
      console.error("Erro ao excluir despesa:", error);
    } finally {
      setIsDeleting(false);
    }
  };


  return (
    <Card>
      <CardHeader>
        <CardTitle>Controle de Despesas</CardTitle>
        <CardDescription>
          Gerencie todas as despesas relacionadas a {pet.name}.
          Gasto total: R$ {totalExpenses.toFixed(2).replace(".", ",")}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <div className="flex justify-end">
          <AddEditExpenseDialog petId={pet.id}>
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" />
                    Adicionar Despesa
            </Button>
          </AddEditExpenseDialog>
        </div>
        <div>
          <h3 className="text-lg font-semibold mb-4">Histórico de Despesas</h3>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item/Serviço</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Data</TableHead>
                <TableHead>Custo</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedExpenses.map((expense) => (
                <TableRow key={expense.id}>
                  <TableCell className="flex items-center gap-2">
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
                  <TableCell><Badge variant="secondary">{expense.category}</Badge></TableCell>
                  <TableCell>{new Date(expense.date).toLocaleDateString("pt-BR", {timeZone: "UTC"})}</TableCell>
                  <TableCell>R$ {expense.cost.toFixed(2).replace(".", ",")}</TableCell>
                  <TableCell className="text-right">
                    <AddEditExpenseDialog petId={pet.id} expense={{...expense, petId: pet.id}} pets={pets}>
                      <Button variant="ghost" size="icon"><Edit className="h-4 w-4" /></Button>
                    </AddEditExpenseDialog>

                    <AlertDialog>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span tabIndex={expense.originatingRecordId ? 0 : -1}>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  disabled={isDeleting || !!expense.originatingRecordId}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                            </span>
                          </TooltipTrigger>
                          {!!expense.originatingRecordId && (
                            <TooltipContent>
                              <p>
                                Despesa de registro médico, só pode ser excluída com ele.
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
                              Isso excluirá permanentemente o registro desta despesa.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(expense.id)}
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
              {sortedExpenses.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    Nenhuma despesa registrada.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

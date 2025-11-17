
"use client";

import React, {useState} from "react";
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
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {useToast} from "@/hooks/use-toast";
import {addExpense, updateExpense} from "@/lib/data";
import {usePetContext} from "@/context/pet-context";
import {Loader2} from "lucide-react";
import type {Expense, ExpenseCategory, Pet} from "@/lib/types";
import {expenseCategories} from "@/lib/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {Checkbox} from "@/components/ui/checkbox";
import { useAuth } from "@/hooks/use-auth";


interface AddEditExpenseProps {
  petId?: string; // Made optional for global add
  pets?: Pet[]; // Pass full pet list for global add
  expense?: Expense & { petId?: string };
  children: React.ReactNode;
  onClose?: () => void;
}

export function AddEditExpenseDialog({
  petId: initialPetId,
  pets,
  expense,
  children,
  onClose,
}: AddEditExpenseProps) {
  const [open, setOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const {toast} = useToast();
  const {fetchData} = usePetContext();
  const {user} = useAuth(); // Get current user for audit
  const [selectedPetId, setSelectedPetId] = useState(initialPetId || expense?.petId || "");

  const isEditMode = !!expense;
  const isGlobalAdd = !initialPetId && !!pets && pets.length > 0;

  // On open, set the correct pet ID
  React.useEffect(() => {
    if (open) {
      if (isEditMode && expense) {
        setSelectedPetId(expense.petId || "");
      } else if (isGlobalAdd) {
        setSelectedPetId(pets?.[0].id || "");
      } else {
        setSelectedPetId(initialPetId || "");
      }
    }
  }, [open, isEditMode, expense, isGlobalAdd, pets, initialPetId]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!selectedPetId) {
      toast({variant: "destructive", title: "Erro", description: "Por favor, selecione um pet."});
      return;
    }
    if (!user) {
        toast({variant: "destructive", title: "Erro", description: "Você precisa estar logado para salvar."});
        return;
    }

    setIsSaving(true);
    const formData = new FormData(e.currentTarget);

    const item = formData.get("item") as string;
    const category = formData.get("category") as ExpenseCategory;
    const date = formData.get("date") as string;
    const costStr = (formData.get("cost") as string || "0").replace(",", ".");
    const cost = parseFloat(costStr);
    const isRecurring = formData.has("is-recurring");


    if (!item || !category || !date || isNaN(cost)) {
      toast({
        variant: "destructive",
        title: "Campos Inválidos",
        description: "Por favor, preencha todos os campos da despesa corretamente.",
      });
      setIsSaving(false);
      return;
    }

    const expenseData: Partial<Omit<Expense, "id" | "originatingRecordId">> = {
      item,
      category,
      date,
      cost,
      isRecurring,
    };

    try {
      if (isEditMode && expense?.id) {
        if (expense.originatingRecordId) {
          toast({
            variant: "destructive",
            title: "Não é possível editar",
            description: "Despesas criadas a partir de registros médicos não podem ser editadas diretamente.",
          });
          setIsSaving(false);
          return;
        }
        await updateExpense(selectedPetId, expense.id, expenseData);
        toast({
          title: "Despesa Atualizada!",
          description: `Os dados de ${item} foram atualizados.`,
        });
      } else {
        await addExpense(selectedPetId, expenseData as Omit<Expense, "id">, user);
        toast({
          title: "Despesa Adicionada!",
          description: `${item} foi adicionado ao controle de despesas.`,
        });
      }

      await fetchData();
      setOpen(false);
      onClose?.();
    } catch (error) {
      console.error("Erro ao salvar despesa:", error);
      toast({
        variant: "destructive",
        title: "Erro ao Salvar",
        description: "Não foi possível salvar a despesa. Detalhe: " +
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
          <DialogTitle>{isEditMode ? "Editar Despesa" : "Adicionar Nova Despesa"}</DialogTitle>
          <DialogDescription>
            {isEditMode ? "Atualize os dados da despesa." : "Preencha os dados da nova despesa."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            {isGlobalAdd && (
              <div className="space-y-2">
                <Label htmlFor="pet-select">Pet *</Label>
                <Select onValueChange={setSelectedPetId} value={selectedPetId} required disabled={isSaving || isEditMode}>
                  <SelectTrigger id="pet-select">
                    <SelectValue placeholder="Selecione um pet" />
                  </SelectTrigger>
                  <SelectContent>
                    {pets?.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="item">Item/Serviço *</Label>
              <Input id="item" name="item" defaultValue={expense?.item} placeholder="ex: Ração Premium" required
                disabled={isSaving || !!expense?.originatingRecordId}/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="category">Categoria *</Label>
              <Select name="category" defaultValue={expense?.category || "Alimentação"} required
                disabled={isSaving || !!expense?.originatingRecordId}>
                <SelectTrigger id="category">
                  <SelectValue placeholder="Selecione a categoria" />
                </SelectTrigger>
                <SelectContent>
                  {expenseCategories.map((cat) => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Data *</Label>
              <Input id="date" name="date" type="date" defaultValue={expense?.date || new Date().toISOString().split("T")[0]}
                required disabled={isSaving || !!expense?.originatingRecordId}/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="cost">Custo (R$) *</Label>
              <Input id="cost" name="cost" type="text" defaultValue={expense?.cost} placeholder="ex: 75,00" required
                disabled={isSaving || !!expense?.originatingRecordId}/>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="is-recurring"
                name="is-recurring"
                defaultChecked={expense?.isRecurring}
                disabled={isSaving || !!expense?.originatingRecordId}
              />
              <Label
                htmlFor="is-recurring"
                className="text-sm font-normal"
              >
                  Marcar como despesa recorrente (ex: plano de saúde)
              </Label>
            </div>
            {expense?.originatingRecordId && (
              <p className="text-sm text-destructive-foreground bg-destructive/80 p-3 rounded-md">
                Esta despesa foi criada a partir de um registro médico e não pode ser editada diretamente.
                Para alterá-la, edite o registro correspondente.
              </p>
            )}
          </div>
          <DialogFooter className="pt-4">
            <DialogClose asChild>
              <Button type="button" variant="secondary" disabled={isSaving}>
                Cancelar
              </Button>
            </DialogClose>
            <Button type="submit" disabled={isSaving || !!expense?.originatingRecordId}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isSaving ? "Salvando..." : isEditMode ? "Salvar Alterações" : "Adicionar Despesa"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

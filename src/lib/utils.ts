import {clsx, type ClassValue} from "clsx";
import {twMerge} from "tailwind-merge";
import {Timestamp} from "firebase/firestore";
import type {Pet, Expense} from "./types";
import {format, startOfMonth, isSameMonth, eachMonthOfInterval, endOfMonth, isAfter} from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function calculateAge(dateOfBirth: string): string {
  if (!dateOfBirth || isNaN(new Date(dateOfBirth).getTime())) {
    return "Idade desconhecida";
  }
  const birthDate = new Date(dateOfBirth);
  const today = new Date();

  let years = today.getFullYear() - birthDate.getFullYear();
  let months = today.getMonth() - birthDate.getMonth();

  if (today.getDate() < birthDate.getDate()) {
    months--;
  }

  if (months < 0) {
    years--;
    months += 12;
  }

  if (years === 0) {
    return months === 1 ? `${months} mês` : `${months} meses`;
  }

  if (months === 0) {
    return years === 1 ? `${years} ano` : `${years} anos`;
  }

  const yearText = years === 1 ? "ano" : "anos";
  const monthText = months === 1 ? "mês" : "meses";

  return `${years} ${yearText} e ${months} ${monthText}`;
}

// Função para converter Timestamps em strings ISO, agora com tipagem preservada
export function serializeData<T>(data: T): T {
  if (data instanceof Timestamp) {
    return data.toDate().toISOString() as unknown as T;
  }
  if (Array.isArray(data)) {
    return data.map(serializeData) as unknown as T;
  }
  if (data !== null && typeof data === "object" && !Array.isArray(data) && Object.prototype.toString.call(data) === "[object Object]") {
    const acc: Record<string, unknown> = {};
    for (const key in data) {
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        acc[key] = serializeData((data as Record<string, unknown>)[key]);
      }
    }
    return acc as T;
  }
  return data;
}

export function generateRecurringExpenses(pets: Pet[]): Pet[] {
    if (!Array.isArray(pets)) {
      return [];
    }
  
    return pets.map((pet) => {
      if (!pet || !Array.isArray(pet.expenses)) {
        return pet; 
      }
  
      const recurringExpenses = pet.expenses.filter((e) => e.isRecurring);
      const generatedVirtualExpenses: Expense[] = [];
  
      recurringExpenses.forEach((recurringExpense) => {
        const originalDate = new Date(recurringExpense.date);
  
        const interval = {
          start: startOfMonth(originalDate),
          end: new Date(),
        };
  
        if (isAfter(interval.start, interval.end)) return;
  
        const monthsToGenerate = eachMonthOfInterval(interval);
  
        monthsToGenerate.forEach((monthDate) => {
          const realExpenseExists = pet.expenses.some((e) =>
            !e.isRecurring &&
            e.item === recurringExpense.item &&
            isSameMonth(new Date(e.date), monthDate)
          );
  
          const isOriginalMonth = isSameMonth(originalDate, monthDate);
  
          if (realExpenseExists || isOriginalMonth) {
            return;
          }
  
          let newDate = new Date(monthDate);
          newDate.setDate(originalDate.getDate());
  
          if (newDate.getMonth() !== monthDate.getMonth()) {
            newDate = endOfMonth(monthDate);
          }
  
          generatedVirtualExpenses.push({
            ...recurringExpense,
            id: `${recurringExpense.id}-${format(monthDate, "yyyy-MM")}`,
            date: format(newDate, "yyyy-MM-dd"),
            isRecurring: true,
          });
        });
      });
  
      const allExpenses = [...pet.expenses, ...generatedVirtualExpenses];
      const uniqueExpenses = allExpenses.filter((expense, index, self) =>
        index === self.findIndex((e) => (
          e.id === expense.id && e.date === expense.date
        ))
      );
  
      return {
        ...pet,
        expenses: uniqueExpenses,
      };
    });
  }
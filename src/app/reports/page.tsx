
"use client";

import React, { useMemo, useState, useEffect } from "react";
import { usePetContext } from "@/context/pet-context";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Legend,
  AreaChart,
  Area,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from "recharts";
import { Loader2 } from "lucide-react";
import { expenseCategories } from "@/lib/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { generateRecurringExpenses } from "@/lib/utils";
import type { Pet } from "@/lib/types";

const COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(210, 40%, 70%)",
  "hsl(30, 90%, 60%)",
];

const monthNames = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
 "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const generateChartConfig = (pets: Pet[]): ChartConfig => {
  const config: ChartConfig = {
    "despesas": { label: "Despesas (R$)", color: "hsl(var(--chart-3))" },
    "peso": { label: "Peso (kg)", color: "hsl(var(--chart-2))" },
    "vacinas": { label: "Vacinas", color: "hsl(var(--chart-2))" },
    "consultas": { label: "Consultas", color: "hsl(var(--chart-1))" },
    "Convênio Médico": {
      label: "Convênio Médico",
      color: "hsl(260, 50%, 60%)",
    },
    "Outros": { label: "Outros", color: "hsl(220 13% 60%)" },
  };

  pets.forEach((pet, index) => {
    config[pet.name] = {
      label: pet.name,
      color: COLORS[index % COLORS.length],
    };
  });

  expenseCategories.forEach((category, index) => {
    if (!config[category]) {
      config[category] = {
        label: category,
        color: COLORS[index % COLORS.length],
      };
    }
  });
  return config;
};

export default function ReportsPage() {
  const { pets: originalPets, isLoading } = usePetContext();
  const [selectedYear, setSelectedYear] = React.useState(
    new Date().getFullYear().toString()
  );
  const [selectedMonth, setSelectedMonth] = React.useState("all");
  const [selectedPetId, setSelectedPetId] = React.useState("");
  const [processedPets, setProcessedPets] = useState<Pet[]>(originalPets);

  useEffect(() => {
    setProcessedPets(generateRecurringExpenses(originalPets));
  }, [originalPets]);

  const chartConfig = useMemo(() => generateChartConfig(processedPets), [processedPets]);

  React.useEffect(() => {
    if (processedPets.length > 0 && !selectedPetId) {
      setSelectedPetId(processedPets[0].id);
    }
  }, [processedPets, selectedPetId]);

  const allExpenses = useMemo(() => {
    return processedPets.flatMap((pet) =>
      (pet.expenses || []).map((expense) => ({
        ...expense,
        petId: pet.id,
        petName: pet.name,
      }))
    );
  }, [processedPets]);

  const allActivities = useMemo(() => {
    return processedPets.flatMap((pet) =>
      (pet.medicalHistory || []).map((activity) => ({
        ...activity,
        petId: pet.id,
        petName: pet.name,
      }))
    );
  }, [processedPets]);

  const availableYears = useMemo(() => {
    const expenseYears = allExpenses.map((expense) =>
      new Date(expense.date).getFullYear()
    );
    const activityYears = allActivities.map((activity) =>
      new Date(activity.date).getFullYear()
    );
    const years = new Set([...expenseYears, ...activityYears]);

    if (!years.has(new Date().getFullYear())) {
      years.add(new Date().getFullYear());
    }
    return Array.from(years)
      .sort((a, b) => b - a)
      .map(String);
  }, [allExpenses, allActivities]);

  const monthlyExpenseData = useMemo(() => {
    const expensesForYear = allExpenses.filter(
      (expense) =>
        new Date(expense.date).getFullYear().toString() === selectedYear
    );
    const monthlyTotals = Array.from({ length: 12 }, (_, i) => ({
      month: new Date(0, i)
        .toLocaleString("pt-BR", { month: "short" })
        .replace(".", ""),
      total: 0,
    }));
    for (const expense of expensesForYear) {
      const month = new Date(expense.date).getMonth();
      monthlyTotals[month].total += expense.cost;
    }
    return monthlyTotals.map((m) => ({
      ...m,
      total: parseFloat(m.total.toFixed(2)),
    }));
  }, [allExpenses, selectedYear]);

  const categoryExpenseData = useMemo(() => {
    const expensesForPeriod = allExpenses.filter((expense) => {
      const expenseDate = new Date(expense.date);
      const yearMatch = expenseDate.getFullYear().toString() === selectedYear;
      const monthMatch =
        selectedMonth === "all" ||
        expenseDate.getMonth() === parseInt(selectedMonth);
      return yearMatch && monthMatch;
    });

    const dataMap: {
      [petName: string]: { name: string; [category: string]: number | string };
    } = {};

    processedPets.forEach((pet) => {
      dataMap[pet.name] = { name: pet.name };
      expenseCategories.forEach((category) => {
        dataMap[pet.name][category] = 0;
      });
    });

    expensesForPeriod.forEach((expense) => {
      const { petName, category, cost } = expense;
      if (dataMap[petName]) {
        (dataMap[petName][category] as number) += cost;
      }
    });

    const finalData = Object.values(dataMap).filter((petData) =>
      expenseCategories.some((category) => (petData[category] as number) > 0)
    );

    return finalData.map((petData) => {
      const formattedPetData = { ...petData };
      expenseCategories.forEach((category) => {
        if (typeof formattedPetData[category] === "number") {
          formattedPetData[category] = parseFloat(
            (formattedPetData[category] as number).toFixed(2)
          );
        }
      });
      return formattedPetData;
    });
  }, [allExpenses, processedPets, selectedYear, selectedMonth]);

  const activitiesByPetData = useMemo(() => {
    const activitiesForPeriod = allActivities.filter((activity) => {
      const activityDate = new Date(activity.date);
      const yearMatch = activityDate.getFullYear().toString() === selectedYear;
      const monthMatch =
        selectedMonth === "all" ||
        activityDate.getMonth() === parseInt(selectedMonth);
      return yearMatch && monthMatch;
    });

    const expensesForPeriod = allExpenses.filter((e) => {
      const expenseDate = new Date(e.date);
      const yearMatch = expenseDate.getFullYear().toString() === selectedYear;
      const monthMatch =
        selectedMonth === "all" ||
        expenseDate.getMonth() === parseInt(selectedMonth);
      return yearMatch && monthMatch;
    });

    return processedPets.map((pet) => {
      const consultations = activitiesForPeriod.filter(
        (r) => r.petId === pet.id && r.type === "Consultation"
      ).length;
      const vaccinations = activitiesForPeriod.filter(
        (r) => r.petId === pet.id && r.type === "Vaccination"
      ).length;
      const totalExpenses = expensesForPeriod
        .filter((e) => e.petId === pet.id)
        .reduce((sum, e) => sum + e.cost, 0);

      return {
        name: pet.name,
        consultas: consultations,
        vacinas: vaccinations,
        despesas: parseFloat(totalExpenses.toFixed(2)),
      };
    });
  }, [processedPets, allActivities, allExpenses, selectedYear, selectedMonth]);

  const selectedPet = useMemo(
    () => processedPets.find((p) => p.id === selectedPetId),
    [processedPets, selectedPetId]
  );
  const weightChartData = useMemo(() => {
    if (!selectedPet || !selectedPet.weightHistory) return [];
    return [...selectedPet.weightHistory]
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map((entry) => ({
        date: new Date(entry.date).toLocaleDateString("pt-BR", {
          month: "short",
          day: "numeric",
          timeZone: "UTC",
        }),
        peso: entry.weight,
      }));
  }, [selectedPet]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-headline">Relatórios</h1>
        <p className="text-muted-foreground">
          Analise os dados de saúde e despesas dos seus pets.
        </p>
      </div>

      <Card>
        <CardHeader className="flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <CardTitle>Filtros Gerais</CardTitle>
            <CardDescription>
              Selecione o período para análise dos relatórios.
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <div className="w-full sm:w-auto space-y-2">
              <Label htmlFor="month-filter-global">Mês</Label>
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger id="month-filter-global" className="w-full sm:w-[150px]">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os meses</SelectItem>
                  {monthNames.map((month, index) => (
                    <SelectItem key={index} value={index.toString()}>
                      {month}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-full sm:w-auto space-y-2">
              <Label htmlFor="year-filter-global">Ano</Label>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger id="year-filter-global" className="w-full sm:w-[120px]">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  {availableYears.map((year) => (
                    <SelectItem key={year} value={year}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Despesas Mensais ({selectedYear})</CardTitle>
            <CardDescription>
              Total de gastos com todos os pets ao longo do ano.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[350px] w-full">
              <BarChart accessibilityLayer data={monthlyExpenseData}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  tickMargin={10}
                  axisLine={false}
                  tickFormatter={(value) => value}
                />
                <YAxis tickFormatter={(value) => `R$ ${value}`} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar
                  dataKey="total"
                  name="Total Gasto"
                  fill="var(--color-despesas)"
                  radius={4}
                />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader>
            <div>
              <CardTitle>Despesas por Pet</CardTitle>
              <CardDescription>
                Gastos de cada pet em{" "}
                {selectedMonth === "all" ?
                  selectedYear :
                  `${monthNames[parseInt(selectedMonth)]} de ${selectedYear}`}
                .
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {categoryExpenseData.length > 0 ? (
              <ResponsiveContainer width="100%" height={350}>
                <BarChart
                  data={categoryExpenseData}
                  margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis tickFormatter={(value) => `R$ ${value}`} />
                  <RechartsTooltip />
                  <Legend />
                  {expenseCategories.map((category) => {
                    return (
                      <Bar
                        key={category}
                        dataKey={category}
                        stackId="a"
                        fill={chartConfig[category]?.color}
                        name={category}
                      />
                    );
                  })}
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-[350px] items-center justify-center text-muted-foreground">
                <p>Nenhuma despesa para o período selecionado.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Evolução do Peso</CardTitle>
            <CardDescription>
              Acompanhe a variação de peso do seu pet ao longo do tempo.
            </CardDescription>
          </div>
          <div className="w-full max-w-[200px] space-y-2">
            <Label htmlFor="pet-weight-filter">Filtrar por pet</Label>
            <Select
              value={selectedPetId}
              onValueChange={setSelectedPetId}
              disabled={processedPets.length === 0}
            >
              <SelectTrigger id="pet-weight-filter" className="w-full">
                <SelectValue placeholder="Selecione um pet" />
              </SelectTrigger>
              <SelectContent>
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
          {weightChartData.length > 1 ? (
            <ChartContainer config={chartConfig} className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  accessibilityLayer
                  data={weightChartData}
                  margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                  />
                  <YAxis
                    tickFormatter={(value) => `${value} kg`}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    domain={["dataMin - 1", "dataMax + 1"]}
                  />
                  <RechartsTooltip
                    content={<ChartTooltipContent indicator="dot" />}
                  />
                  <Area
                    dataKey="peso"
                    type="natural"
                    fill="var(--color-peso)"
                    fillOpacity={0.4}
                    stroke="var(--color-peso)"
                    dot={{
                      fill: "var(--color-peso)",
                      r: 4,
                    }}
                    activeDot={{
                      r: 6,
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </ChartContainer>
          ) : (
            <div className="flex h-[300px] items-center justify-center text-muted-foreground">
              <p>
                {selectedPet ?
                  `Adicione mais registros de peso para ${selectedPet.name} para ver o gráfico.` :
                  "Selecione um pet para ver o gráfico."}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Atividades por Pet</CardTitle>
            <CardDescription>
              Compare o volume de atividades e despesas entre seus pets para{" "}
              {selectedMonth === "all" ?
                selectedYear :
                `${monthNames[parseInt(selectedMonth)]} de ${selectedYear}`}
              .
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <ChartContainer config={chartConfig} className="h-[300px] w-full">
            <BarChart
              accessibilityLayer
              data={activitiesByPetData}
              margin={{ top: 20, right: 20, left: 0, bottom: 5 }}
            >
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="name"
                tickLine={false}
                tickMargin={10}
                axisLine={false}
              />
              <YAxis
                yAxisId="left"
                orientation="left"
                stroke="hsl(var(--foreground))"
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                stroke="hsl(var(--chart-3))"
                tickFormatter={(value) => `R$ ${value}`}
              />
              <RechartsTooltip
                content={<ChartTooltipContent indicator="dot" />}
              />
              <Legend />
              <Bar
                yAxisId="left"
                dataKey="consultas"
                fill="var(--color-consultas)"
                radius={[4, 4, 0, 0]}
                name="Consultas"
              />
              <Bar
                yAxisId="left"
                dataKey="vacinas"
                fill="var(--color-vacinas)"
                radius={[4, 4, 0, 0]}
                name="Vacinas"
              />
              <Bar
                yAxisId="right"
                dataKey="despesas"
                fill="var(--color-despesas)"
                name="Despesas (R$)"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  );
}

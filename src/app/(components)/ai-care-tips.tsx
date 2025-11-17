
"use client";

import {useState} from "react";
import {Button} from "@/components/ui/button";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card";
import {getAiCareTips} from "@/ai/flows/ai-care-tips";
import type {Pet, MedicalRecord, WeightLog} from "@/lib/types";
import {Sparkles, Loader2, AlertTriangle} from "lucide-react";
import {Alert, AlertDescription, AlertTitle} from "@/components/ui/alert";
import {calculateAge, serializeData} from "@/lib/utils";

export default function AICareTips({pet}: { pet: Pet }) {
  const [tips, setTips] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateTips = async () => {
    setIsLoading(true);
    setError(null);
    setTips("");

    try {
      const petProfile = {
        name: pet.name,
        breed: pet.breed,
        age: calculateAge(pet.dateOfBirth),
        weight: pet.weight,
        neuteringStatus: pet.neuteringStatus,
      };

      // Serializa os dados antes de enviar para o fluxo de IA
      const serializedMedicalHistory = serializeData<MedicalRecord[]>(pet.medicalHistory || []);
      const serializedWeightHistory = serializeData<WeightLog[]>(pet.weightHistory || []);

      const response = await getAiCareTips({
        petProfile: petProfile,
        medicalHistory: serializedMedicalHistory,
        weightHistory: serializedWeightHistory,
      });

      setTips(response.careTips);
    } catch (e) {
      console.error(e);
      setError("Falha ao gerar dicas de cuidados da IA. Por favor, tente novamente mais tarde.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="text-accent" />
          Dicas de Cuidado com IA
        </CardTitle>
        <CardDescription>
          Obtenha recomendações personalizadas para {pet.name} com base em seu
          perfil, histórico veterinário e tendências da raça.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert>
          <AlertTriangle className="h-4 w-4 text-accent" />
          <AlertTitle className="font-bold">Aviso Importante</AlertTitle>
          <AlertDescription>
            As dicas fornecidas pela IA são apenas sugestões e <strong>não substituem</strong> a avaliação
            e o diagnóstico de um médico veterinário profissional. Sempre consulte um veterinário para
            questões de saúde do seu pet.
          </AlertDescription>
        </Alert>

        <Button onClick={handleGenerateTips} disabled={isLoading}>
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Gerando...
            </>
          ) : (
            "Gerar Dicas de Cuidado"
          )}
        </Button>

        {error && (
          <Alert variant="destructive">
            <AlertTitle>Erro</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {tips && (
          <Card className="bg-secondary/50">
            <CardContent className="p-6">
              <div className="prose prose-sm max-w-none text-foreground">
                {tips.split("\n").map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </CardContent>
    </Card>
  );
}

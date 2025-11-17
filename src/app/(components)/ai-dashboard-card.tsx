
"use client";

import {useState} from "react";
import {Button} from "@/components/ui/button";
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "@/components/ui/card";
import {getAiCareTips} from "@/ai/flows/ai-care-tips";
import type {Pet, MedicalRecord, WeightLog} from "@/lib/types";
import {Sparkles, Loader2, AlertTriangle} from "lucide-react";
import {Alert, AlertDescription, AlertTitle} from "@/components/ui/alert";
import {calculateAge, serializeData} from "@/lib/utils";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select";
import {usePetContext} from "@/context/pet-context";
import {Label} from "@/components/ui/label";

export default function AiDashboardCard({pets}: { pets: Pet[] }) {
  const [tips, setTips] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedPetId, setSelectedPetId] = useState<string>(pets[0]?.id || "");

  const {pets: allPets} = usePetContext(); // Get full pet objects

  const selectedPet = allPets.find((p) => p.id === selectedPetId);

  const handleGenerateTips = async () => {
    if (!selectedPet) {
      setError("Por favor, selecione um pet.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setTips("");

    try {
      const petProfile = {
        name: selectedPet.name,
        breed: selectedPet.breed,
        age: calculateAge(selectedPet.dateOfBirth),
        weight: selectedPet.weight,
        neuteringStatus: selectedPet.neuteringStatus,
      };

      // Serializa os dados antes de enviar para o fluxo de IA
      const serializedMedicalHistory = serializeData<MedicalRecord[]>(selectedPet.medicalHistory || []);
      const serializedWeightHistory = serializeData<WeightLog[]>(selectedPet.weightHistory || []);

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
          Obtenha recomendações personalizadas com base no perfil e histórico do seu pet.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="pet-selector-ai">Selecione um Pet</Label>
          <Select value={selectedPetId} onValueChange={setSelectedPetId} disabled={isLoading}>
            <SelectTrigger id="pet-selector-ai">
              <SelectValue placeholder="Selecione um pet" />
            </SelectTrigger>
            <SelectContent>
              {pets.map((pet) => (
                <SelectItem key={pet.id} value={pet.id}>{pet.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>


        <Alert>
          <AlertTriangle className="h-4 w-4 text-accent" />
          <AlertTitle className="font-bold">Aviso Importante</AlertTitle>
          <AlertDescription>
                As dicas são sugestões e <strong>não substituem</strong> a avaliação de um médico veterinário.
          </AlertDescription>
        </Alert>

        <Button onClick={handleGenerateTips} disabled={isLoading || !selectedPetId}>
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
          <Card className="bg-secondary/50 max-h-48 overflow-y-auto">
            <CardContent className="p-4">
              <div className="prose prose-sm max-w-none text-foreground">
                <p>{tips}</p>
              </div>
            </CardContent>
          </Card>
        )}
      </CardContent>
    </Card>
  );
}

"use server";

/**
 * @fileOverview Fornece dicas de cuidados com IA para animais de estimação com base em seu perfil, histórico veterinário e tendências da raça.
 *
 * - getAiCareTips - Uma função que gera dicas de cuidados para um animal de estimação.
 * - AiCareTipsInput - O tipo de entrada para a função getAiCareTips.
 * - AiCareTipsOutput - O tipo de retorno para a função getAiCareTips.
 */

import {ai} from "@/ai/genkit";
import {z} from "genkit";
import {getBreedTendencies} from "./breed-tendencies-flow";

// Schemas dos dados estruturados
const WeightLogSchema = z.object({
  date: z.string(),
  weight: z.number(),
});

// Este schema precisa ser abrangente para aceitar todos os campos possíveis
const MedicalRecordSchema = z.object({
  id: z.string(),
  type: z.enum(["Vaccination", "Medication", "Consultation", "BathAndGrooming"]),
  name: z.string(),
  date: z.string(),
  time: z.string().optional(),
  isEmergency: z.boolean().optional(),
  vetCRMV: z.string().optional(),
  vaccinationProofUrl: z.string().optional(),
  attachmentUrls: z.array(z.string()).optional(),
  description: z.string().optional(),
  location: z.string().optional(),
  nextDueDate: z.string().optional(),
  endDate: z.string().optional(),
  isContinuous: z.boolean().optional(),
});


const AiCareTipsInputSchema = z.object({
  petProfile: z.object({
    name: z.string(),
    breed: z.string(),
    age: z.string(),
    weight: z.number(),
    neuteringStatus: z.string(),
  }),
  medicalHistory: z.array(MedicalRecordSchema).describe("Histórico veterinário, incluindo consultas, vacinas e medicamentos."),
  weightHistory: z.array(WeightLogSchema).describe("Histórico de peso do pet."),
});
export type AiCareTipsInput = z.infer<typeof AiCareTipsInputSchema>;

const AiCareTipsOutputSchema = z.object({
  careTips: z
    .string()
    .describe(
      "Dicas de cuidados geradas por IA, personalizadas para o perfil do animal de estimação, histórico veterinário e tendências da raça. As dicas devem ser proativas e baseadas em análises de tendências nos dados fornecidos (ex: variação de peso, frequência de consultas)."
    ),
});
export type AiCareTipsOutput = z.infer<typeof AiCareTipsOutputSchema>;

export async function getAiCareTips(input: AiCareTipsInput): Promise<AiCareTipsOutput> {
  return aiCareTipsFlow(input);
}

const PromptInputSchema = AiCareTipsInputSchema.extend({
  breedTendencies: z.string().describe("Tendências de saúde e comportamento conhecidas da raça do animal de estimação."),
});

const prompt = ai.definePrompt({
  name: "aiCareTipsPrompt",
  input: {schema: PromptInputSchema},
  output: {schema: AiCareTipsOutputSchema},
  prompt: `Você é um assistente de IA especialista em veterinária e bem-estar animal. Sua missão é fornecer dicas de cuidados proativas e personalizadas.

  Analise os dados estruturados do pet a seguir. Identifique tendências, padrões ou pontos de atenção.

  **Perfil do Pet:**
  - Nome: {{{petProfile.name}}}
  - Raça: {{{petProfile.breed}}}
  - Idade: {{{petProfile.age}}}
  - Peso Atual: {{{petProfile.weight}}} kg
  - Castrado: {{{petProfile.neuteringStatus}}}

  **Histórico de Peso:**
  {{#if weightHistory}}
    {{#each weightHistory}}
    - Em {{date}}: {{weight}} kg
    {{/each}}
  {{else}}
  - Nenhum histórico de peso registrado.
  {{/if}}
  
  **Histórico Veterinário:**
  {{#if medicalHistory}}
    {{#each medicalHistory}}
    - Em {{date}}: ({{type}}) - {{name}}{{#if description}} - {{description}}{{/if}}
    {{/each}}
  {{else}}
  - Nenhum histórico veterinário registrado.
  {{/if}}
  
  **Tendências Gerais da Raça ({{petProfile.breed}}):**
  {{{breedTendencies}}}

  **Sua Tarefa:**
  Com base em **toda** a informação acima, gere um texto com "Dicas de Cuidado". Suas dicas devem ser:
  1.  **Proativas:** Antecipe problemas com base nas tendências da raça e no histórico do pet.
  2.  **Personalizadas:** Use os dados para fazer sugestões específicas. Por exemplo, se notar uma variação de peso, comente sobre isso. Se houver muitas consultas por um motivo específico, sugira uma investigação. Se vacinas importantes estiverem próximas do vencimento (com base no nextDueDate), mencione.
  3.  **Práticas:** Sugira ações claras que o tutor pode tomar, como "Converse com seu veterinário sobre um check-up renal" ou "Considere um alimento menos calórico devido ao ganho de peso".
  4.  **Formato:** Forneça a resposta em um texto coeso, separando os diferentes tópicos ou pontos de atenção com uma quebra de linha (\\n) para criar parágrafos distintos. Não use listas ou marcadores.`,
});

const aiCareTipsFlow = ai.defineFlow(
  {
    name: "aiCareTipsFlow",
    inputSchema: AiCareTipsInputSchema,
    outputSchema: AiCareTipsOutputSchema,
  },
  async (input) => {
    // 1. Get breed tendencies dynamically
    const breedTendenciesResponse = await getBreedTendencies({breed: input.petProfile.breed});

    // 2. Call the prompt with all the required data
    const {output} = await prompt({
      ...input,
      breedTendencies: breedTendenciesResponse.tendencies,
    });
    return output!;
  }
);

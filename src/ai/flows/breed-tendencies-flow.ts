
"use server";
/**
 * @fileOverview Fornece tendências de saúde e comportamento para uma raça de pet específica.
 *
 * - getBreedTendencies - Uma função que busca informações sobre uma raça.
 * - BreedTendenciesInput - O tipo de entrada para a função.
 * - BreedTendenciesOutput - O tipo de retorno para a função.
 */

import {ai} from "@/ai/genkit";
import {z} from "genkit";

const BreedTendenciesInputSchema = z.object({
  breed: z.string().describe("A raça do animal de estimação (ex: Golden Retriever, Gato Siamês)."),
});
export type BreedTendenciesInput = z.infer<typeof BreedTendenciesInputSchema>;

const BreedTendenciesOutputSchema = z.object({
  tendencies: z.string().describe("Um resumo das tendências de saúde e comportamento conhecidas para a raça especificada."),
});
export type BreedTendenciesOutput = z.infer<typeof BreedTendenciesOutputSchema>;


export async function getBreedTendencies(input: BreedTendenciesInput): Promise<BreedTendenciesOutput> {
  return breedTendenciesFlow(input);
}


const prompt = ai.definePrompt({
  name: "breedTendenciesPrompt",
  input: {schema: BreedTendenciesInputSchema},
  output: {schema: BreedTendenciesOutputSchema},
  prompt: `Você é um especialista em raças de animais de estimação.
    
    Forneça um resumo conciso (em um único parágrafo) sobre as principais tendências de saúde e comportamento para a raça: {{{breed}}}.
    
    Concentre-se em pontos como:
    - Propensões a doenças comuns (ex: displasia, problemas cardíacos, alergias).
    - Nível de energia típico.
    - Traços de personalidade gerais (ex: social, independente, protetor).
    
    Não adicione nenhuma introdução ou conclusão, apenas o texto sobre as tendências.`,
});


const breedTendenciesFlow = ai.defineFlow(
  {
    name: "breedTendenciesFlow",
    inputSchema: BreedTendenciesInputSchema,
    outputSchema: BreedTendenciesOutputSchema,
  },
  async (input) => {
    const {output} = await prompt(input);
    return output!;
  }
);

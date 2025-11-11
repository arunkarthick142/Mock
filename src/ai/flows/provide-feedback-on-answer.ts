'use server';

/**
 * @fileOverview This file defines a Genkit flow for providing feedback on a user's answer to an interview question using the Gemini API.
 *
 * - provideFeedbackOnAnswer - A function that takes the interview question and the user's answer, sends them to Gemini, and returns the feedback.
 * - ProvideFeedbackOnAnswerInput - The input type for the provideFeedbackOnAnswer function.
 * - ProvideFeedbackOnAnswerOutput - The return type for the provideFeedbackOnAnswer function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ProvideFeedbackOnAnswerInputSchema = z.object({
  question: z.string().describe('The interview question.'),
  answer: z.string().describe('The user\'s answer to the interview question.'),
});
export type ProvideFeedbackOnAnswerInput = z.infer<typeof ProvideFeedbackOnAnswerInputSchema>;

const ProvideFeedbackOnAnswerOutputSchema = z.object({
  feedback: z.string().describe('Constructive feedback on the user\'s answer, focusing on clarity, conciseness, and completeness.'),
});
export type ProvideFeedbackOnAnswerOutput = z.infer<typeof ProvideFeedbackOnAnswerOutputSchema>;

export async function provideFeedbackOnAnswer(input: ProvideFeedbackOnAnswerInput): Promise<ProvideFeedbackOnAnswerOutput> {
  return provideFeedbackOnAnswerFlow(input);
}

const provideFeedbackOnAnswerPrompt = ai.definePrompt({
  name: 'provideFeedbackOnAnswerPrompt',
  input: {schema: ProvideFeedbackOnAnswerInputSchema},
  output: {schema: ProvideFeedbackOnAnswerOutputSchema},
  prompt: `You are providing constructive feedback on a candidate's answer to an interview question.
      The goal is to help them improve their clarity, conciseness, and completeness.
      Provide specific suggestions for improvement.

      Question: {{{question}}}
      Answer: {{{answer}}}

      Feedback: `,
});

const provideFeedbackOnAnswerFlow = ai.defineFlow(
  {
    name: 'provideFeedbackOnAnswerFlow',
    inputSchema: ProvideFeedbackOnAnswerInputSchema,
    outputSchema: ProvideFeedbackOnAnswerOutputSchema,
  },
  async input => {
    const {output} = await provideFeedbackOnAnswerPrompt(input);
    return output!;
  }
);

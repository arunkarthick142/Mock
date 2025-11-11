// SummarizeInterviewPerformance.ts
'use server';

/**
 * @fileOverview This file defines a Genkit flow for summarizing interview performance.
 *
 * - summarizeInterviewPerformance - A function that takes interview questions, user answers, and feedback,
 *   and generates a summary of the candidate's strengths and areas for improvement.
 * - SummarizeInterviewPerformanceInput - The input type for the summarizeInterviewPerformance function.
 * - SummarizeInterviewPerformanceOutput - The return type for the summarizeInterviewPerformance function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SummarizeInterviewPerformanceInputSchema = z.object({
  questions: z.array(z.string()).describe('List of interview questions.'),
  answers: z.array(z.string()).describe('List of user answers to the interview questions.'),
  feedback: z.array(z.string()).describe('List of feedback for each answer.'),
});
export type SummarizeInterviewPerformanceInput = z.infer<typeof SummarizeInterviewPerformanceInputSchema>;

const SummarizeInterviewPerformanceOutputSchema = z.object({
  summary: z.string().describe('A summary of the interview performance, including strengths and areas for improvement.'),
  metrics: z.array(
    z.object({
      name: z.enum(['Clarity', 'Conciseness', 'Confidence']),
      score: z.number().min(1).max(10).describe('The score for the metric, on a scale of 1 to 10.'),
    })
  ).describe('A list of performance metrics and their scores.'),
});
export type SummarizeInterviewPerformanceOutput = z.infer<typeof SummarizeInterviewPerformanceOutputSchema>;

export async function summarizeInterviewPerformance(
  input: SummarizeInterviewPerformanceInput
): Promise<SummarizeInterviewPerformanceOutput> {
  return summarizeInterviewPerformanceFlow(input);
}

const prompt = ai.definePrompt({
  name: 'summarizeInterviewPerformancePrompt',
  input: {schema: SummarizeInterviewPerformanceInputSchema},
  output: {schema: SummarizeInterviewPerformanceOutputSchema},
  prompt: `You are an expert interview coach. Based on the interview questions, the candidate's answers, and the feedback provided after each answer, generate a concise summary of the candidate's key strengths and areas for improvement.

Here are the interview questions:
{{#each questions}}- {{{this}}}{{/each}}

Here are the candidate's answers:
{{#each answers}}- {{{this}}}{{/each}}

Here is the feedback provided for each answer:
{{#each feedback}}- {{{this}}}{{/each}}

Provide a summary that is no more than 200 words. Focus on specific examples from the interview when highlighting strengths and areas for improvement.`,
});

const summarizeInterviewPerformanceFlow = ai.defineFlow(
  {
    name: 'summarizeInterviewPerformanceFlow',
    inputSchema: SummarizeInterviewPerformanceInputSchema,
    outputSchema: SummarizeInterviewPerformanceOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

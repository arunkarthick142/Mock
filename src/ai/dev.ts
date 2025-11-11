import { config } from 'dotenv';
config();

import '@/ai/flows/generate-interview-questions.ts';
import '@/ai/flows/provide-feedback-on-answer.ts';
import '@/ai/flows/summarize-interview-performance.ts';
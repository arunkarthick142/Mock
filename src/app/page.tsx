import InterviewClient from '@/components/interview/interview-client';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: "AI-InterviewPrep",
  description: "AI-powered mock interviews to help you ace your next job application.",
};

export default function Home() {
  return (
    <main>
      <InterviewClient />
    </main>
  );
}

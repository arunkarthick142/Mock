
"use client";

import { useState, useCallback, useRef, ChangeEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Loader2,
  RefreshCcw,
  Sparkles,
  UploadCloud,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { parseResume } from "@/lib/resume-parser";
import { generateInterviewQuestions } from "@/ai/flows/generate-interview-questions";
import { provideFeedbackOnAnswer } from "@/ai/flows/provide-feedback-on-answer";
import { summarizeInterviewPerformance } from "@/ai/flows/summarize-interview-performance";
import { Logo } from "@/components/icons/logo";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import VoiceInput from "../ui/voice-input";
import VoiceOutput from "../ui/voice-output";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type InterviewState =
  | "upload"
  | "parsing"
  | "generating_questions"
  | "interview"
  | "generating_feedback"
  | "generating_summary"
  | "summary";

type Difficulty = "Easy" | "Medium" | "Hard";

export default function InterviewClient() {
  const [interviewState, setInterviewState] = useState<InterviewState>("upload");
  const [resumeText, setResumeText] = useState<string>("");
  const [fileName, setFileName] = useState<string>("");
  const [questions, setQuestions] = useState<string[]>([]);
  const [answers, setAnswers] = useState<{ [key: number]: string }>({});
  const [feedbacks, setFeedbacks] = useState<{ [key: number]: string }>({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [summary, setSummary] = useState("");
  const [metrics, setMetrics] = useState<{ name: string; score: number }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>("Medium");

  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setInterviewState("parsing");
    setError(null);
    setFileName(file.name);

    try {
      const text = await parseResume(file);
      setResumeText(text);
      handleGenerateQuestions(text, difficulty);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "An unknown error occurred.";
      setError(errorMessage);
      setInterviewState("upload");
      toast({
        variant: "destructive",
        title: "Error Parsing Resume",
        description: errorMessage,
      });
    }
  };
  const renderSummaryView = () => (
    <Card className="w-full max-w-3xl mx-auto animate-fade-in-up">
      <CardHeader>
        <div className="flex justify-between items-start">
          <CardTitle className="text-3xl text-primary flex items-center gap-3">
            <Sparkles />
            Interview Performance Summary
          </CardTitle>
          <VoiceOutput text={summary} />
        </div>
        <CardDescription>
          Here's a summary of your performance based on your answers.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <h3 className="text-xl font-semibold mb-2">Summary</h3>
          <p className="whitespace-pre-wrap">{summary}</p>
        </div>
        <div>
          <h3 className="text-xl font-semibold mb-4">Performance Metrics</h3>
          <div className="space-y-4">
            {metrics.map((metric, index) => (
              <div key={index} className="flex items-center gap-4">
                <p className="w-32 font-medium">{metric.name}</p>
                <div className="flex-grow bg-muted rounded-full h-4">
                  <motion.div 
                    className="bg-primary h-4 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${metric.score * 10}%` }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                  />
                </div>
                <p className="font-semibold text-primary">{metric.score}/10</p>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex justify-end gap-2">
        <Button variant="outline" onClick={handleStartOver}>Start Over</Button>
        <Button onClick={handleRetry}>
          <RefreshCcw className="mr-2"/>
          Retry with Same Resume
        </Button>
      </CardFooter>
    </Card>
  )

  const handleGenerateQuestions = useCallback(async (text: string, difficulty: Difficulty) => {
    setInterviewState("generating_questions");
    try {
      const result = await generateInterviewQuestions({ resumeText: text, difficulty });
      if (result.questions && result.questions.length > 0) {
        setQuestions(result.questions);
        setAnswers({});
        setFeedbacks({});
        setCurrentQuestionIndex(0);
        setSummary("");
        setMetrics([]);
        setInterviewState("interview");
      } else {
        throw new Error("The AI could not generate questions from your resume.");
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to generate questions.";
      setError(errorMessage);
      setInterviewState("upload");
      toast({
        variant: "destructive",
        title: "Error Generating Questions",
        description: errorMessage,
      });
    }
  }, [toast]);

  const handleAnswerChange = useCallback((value: string) => {
    setAnswers((prev) => ({ ...prev, [currentQuestionIndex]: value }));
  }, [currentQuestionIndex]);

  const handleGetFeedback = async () => {
    const question = questions[currentQuestionIndex];
    const answer = answers[currentQuestionIndex];

    if (!answer) {
      toast({
        variant: "destructive",
        title: "No Answer Provided",
        description: "Please provide an answer before getting feedback.",
      });
      return;
    }

    setInterviewState("generating_feedback");
    try {
      const result = await provideFeedbackOnAnswer({ question, answer });
      setFeedbacks((prev) => ({
        ...prev,
        [currentQuestionIndex]: result.feedback,
      }));
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Feedback Error",
        description: "Could not get feedback from the AI.",
      });
    } finally {
      setInterviewState("interview");
    }
  };
  
  const handleGetSummary = async () => {
    setInterviewState("generating_summary");
    try {
      const orderedAnswers = questions.map((_, index) => answers[index] || "No answer provided.");
      const orderedFeedbacks = questions.map((_, index) => feedbacks[index] || "No feedback generated.");
      
      const result = await summarizeInterviewPerformance({ 
        questions, 
        answers: orderedAnswers,
        feedback: orderedFeedbacks
      });
      setSummary(result.summary);
      setMetrics(result.metrics);
      setInterviewState("summary");
    } catch (err) {
       toast({
        variant: "destructive",
        title: "Summary Error",
        description: "Could not generate interview summary.",
      });
      setInterviewState("interview");
    }
  };

  const handleRetry = () => {
    handleGenerateQuestions(resumeText, difficulty);
  };

  const handleStartOver = () => {
    setInterviewState("upload");
    setResumeText("");
    setFileName("");
    setQuestions([]);
    setAnswers({});
    setFeedbacks({});
    setCurrentQuestionIndex(0);
    setSummary("");
    setMetrics([]);
    setError(null);
  };
  
  const renderHeader = () => (
    <header className="text-center p-8 space-y-2">
      <div className="flex items-center justify-center gap-4">
        <Logo className="w-12 h-12 text-primary" />
        <h1 className="text-4xl font-bold tracking-tight text-primary">AI-InterviewPrep</h1>
      </div>
      <p className="text-xl text-muted-foreground">
        AI-powered mock interviews to help you land your dream job.
      </p>
    </header>
  );

  const renderUploadView = () => (
    <Card className="w-full max-w-lg mx-auto animate-fade-in-up">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UploadCloud className="text-primary" />
          Upload Your Resume
        </CardTitle>
        <CardDescription>
          Upload your resume and select a difficulty to get started.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          className="flex flex-col items-center justify-center p-10 border-2 border-dashed rounded-lg cursor-pointer hover:border-primary transition-colors"
          onClick={() => fileInputRef.current?.click()}
        >
          <UploadCloud className="w-12 h-12 text-muted-foreground" />
          <p className="mt-2 text-sm text-muted-foreground">
            Click to browse or drag and drop your file
          </p>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept=".pdf,.docx"
            onChange={handleFileChange}
          />
        </div>
        <Select onValueChange={(value: Difficulty) => setDifficulty(value)} defaultValue={difficulty}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select Difficulty" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Easy">Easy</SelectItem>
            <SelectItem value="Medium">Medium</SelectItem>
            <SelectItem value="Hard">Hard</SelectItem>
          </SelectContent>
        </Select>
        {error && (
            <Alert variant="destructive" className="mt-4">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Upload Failed</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
      </CardContent>
    </Card>
  );

  const renderLoadingView = (text: string) => (
    <div className="flex flex-col items-center justify-center gap-4 text-primary">
      <Loader2 className="w-16 h-16 animate-spin" />
      <p className="text-lg font-medium">{text}</p>
    </div>
  );

  const renderInterviewView = () => (
    <div className="w-full max-w-3xl mx-auto space-y-6">
       <div className="space-y-2">
          <p className="text-center text-sm font-medium text-muted-foreground">Question {currentQuestionIndex + 1} of {questions.length}</p>
          <Progress value={((currentQuestionIndex + 1) / questions.length) * 100} className="w-full" />
       </div>

       <AnimatePresence mode="wait">
        <motion.div
          key={currentQuestionIndex}
          initial={{ opacity: 0, y: 50, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -50, scale: 0.98 }}
          transition={{ duration: 0.5, type: 'spring' }}
        >
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle>Question {currentQuestionIndex + 1}</CardTitle>
                  <CardDescription className="text-lg text-foreground pt-2">{questions[currentQuestionIndex]}</CardDescription>
                </div>
                <VoiceOutput text={questions[currentQuestionIndex]} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2 mb-2">
                <VoiceInput onTranscriptChange={handleAnswerChange} />
              </div>
              <Textarea
                placeholder="Type your answer here or use the voice input..."
                className="min-h-[150px] text-base"
                value={answers[currentQuestionIndex] || ""}
                onChange={(e) => handleAnswerChange(e.target.value)}
              />
            </CardContent>
            <CardFooter className="flex justify-end">
              <Button onClick={handleGetFeedback} disabled={interviewState === 'generating_feedback' || !answers[currentQuestionIndex]}>
                {interviewState === 'generating_feedback' && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Get Feedback
              </Button>
            </CardFooter>
          </Card>
        </motion.div>
       </AnimatePresence>
       
       <AnimatePresence>
       {feedbacks[currentQuestionIndex] && (
         <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.3 }}
         >
          <Card className="bg-primary/5 border-primary/20">
            <CardHeader>
              <div className="flex justify-between items-start">
                <CardTitle className="flex items-center gap-2 text-primary">
                  <Sparkles className="w-5 h-5"/>
                  AI Feedback
                </CardTitle>
                <VoiceOutput text={feedbacks[currentQuestionIndex]} />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-foreground">{feedbacks[currentQuestionIndex]}</p>
            </CardContent>
          </Card>
         </motion.div>
       )}
       </AnimatePresence>
       
       <div className="flex justify-between items-center">
        <Button variant="outline" onClick={() => setCurrentQuestionIndex(p => p - 1)} disabled={currentQuestionIndex === 0}>
          <ArrowLeft className="mr-2"/>
          Previous Question
        </Button>
        {currentQuestionIndex < questions.length - 1 ? (
           <Button onClick={() => setCurrentQuestionIndex(p => p + 1)}>
            Next Question
            <ArrowRight className="ml-2"/>
          </Button>
        ) : (
          <Button onClick={handleGetSummary} variant="default" className="bg-accent hover:bg-accent/90">
            Finish & View Summary
            <CheckCircle className="ml-2"/>
          </Button>
        )}
       </div>
    </div>
  );

  // const renderSummaryView = () => (
  //   <Card className="w-full max-w-3xl mx-auto animate-fade-in-up">
  //     <CardHeader>
  //       <div className="flex justify-between items-start">
  //         <CardTitle className="text-3xl text-primary flex items-center gap-3">
  //           <Sparkles />
  //           Interview Performance Summary
  //         </CardTitle>
  //         <VoiceOutput text={summary} />
  //       </div>
  //       <CardDescription>
  //         Here's a summary of your performance based on your answers.
  //       </CardDescription>
  //     </CardHeader>
  //     <CardContent>
  //       <p className="whitespace-pre-wrap">{summary}</p>
  //     </CardContent>
  //     <CardFooter className="flex justify-end gap-2">
  //       <Button variant="outline" onClick={handleStartOver}>Start Over</Button>
  //       <Button onClick={handleRetry}>
  //         <RefreshCcw className="mr-2"/>
  //         Retry with Same Resume
  //       </Button>
  //     </CardFooter>
  //   </Card>
  // )

  const renderContent = () => {
    switch (interviewState) {
      case "upload":
        return renderUploadView();
      case "parsing":
        return renderLoadingView(`Parsing ${fileName}...`);
      case "generating_questions":
        return renderLoadingView("Generating tailored interview questions...");
      case "interview":
      case "generating_feedback":
        return renderInterviewView();
      case "generating_summary":
        return renderLoadingView("Analyzing your performance and generating summary...");
      case "summary":
        return renderSummaryView();
      default:
        return renderUploadView();
    }
  };

  return (
    <div className="min-h-screen flex flex-col container mx-auto px-4 py-8">
      {renderHeader()}
      <main className="flex-grow flex items-center justify-center">
        {renderContent()}
      </main>
    </div>
  );
}

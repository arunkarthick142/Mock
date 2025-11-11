
"use client";

import { Button } from "./button";
import { Volume2 } from "lucide-react";

interface VoiceOutputProps {
    text: string;
}

const VoiceOutput: React.FC<VoiceOutputProps> = ({ text }) => {
    const speak = () => {
        if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(text);
            window.speechSynthesis.speak(utterance);
        }
    };

    return (
        <Button onClick={speak} variant="outline" size="icon">
            <Volume2 className="h-4 w-4" />
        </Button>
    );
};

export default VoiceOutput;


"use client";
import React, { useEffect } from 'react';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import { Button } from './button';
import { Mic, MicOff } from 'lucide-react';

interface VoiceInputProps {
    onTranscriptChange: (transcript: string) => void;
}

const VoiceInput: React.FC<VoiceInputProps> = ({ onTranscriptChange }) => {
    const {
        transcript,
        listening,
        resetTranscript,
        browserSupportsSpeechRecognition
    } = useSpeechRecognition();

    useEffect(() => {
        onTranscriptChange(transcript);
    }, [transcript, onTranscriptChange]);

    const startListening = () => SpeechRecognition.startListening({ continuous: true });
    const stopListening = () => SpeechRecognition.stopListening();

    if (!browserSupportsSpeechRecognition) {
        return <span>Browser doesn't support speech recognition.</span>;
    }

    return (
        <div className="flex items-center gap-2">
            <Button onClick={startListening} disabled={listening} variant="outline" size="icon">
                <Mic className="h-4 w-4" />
            </Button>
            <Button onClick={stopListening} disabled={!listening} variant="outline" size="icon">
                <MicOff className="h-4 w-4" />
            </Button>
        </div>
    );
};

export default VoiceInput;

"use client";

import { useState, useRef, useCallback, useEffect } from 'react';
import { logger } from '@/lib/client-logger';


declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recognitionRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Limpiar recursos al desmontar
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
        mediaRecorderRef.current.stop();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const resetTranscript = useCallback(() => {
    setTranscript('');
    setError(null);
  }, []);

  const startRecording = useCallback(async () => {
    setError(null);
    setTranscript('');

    // 1. Verificar soporte de Speech Recognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Tu navegador no soporta reconocimiento de voz");
      return;
    }

    try {
      // 2. Acceder al micrófono
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // 3. Configurar Grabación de Audio (MediaRecorder)
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();

      // 4. Configurar Reconocimiento de Voz
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.lang = 'es-AR';
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onstart = () => {
        setIsRecording(true);
        setIsTranscribing(true);
      };

      recognition.onresult = (event: any) => {
        let interimText = '';
        let finalizedText = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) {
            finalizedText += result[0].transcript;
          } else {
            interimText += result[0].transcript;
          }
        }

        // Acumulamos el texto final y mostramos el interim al final
        if (finalizedText) {
          setTranscript(prev => prev + ' ' + finalizedText);
        }
        
        // El estado del transcript puede manejar tanto el final acumulado como el parcial actual si se desea
        // Para esta implementación simple, actualizamos el transcript con el total hablado
      };

      recognition.onerror = (event: any) => {
        logger.error("Speech Recognition Error:", event.error);
        if (event.error === 'no-speech') return;
        setError(`Error de reconocimiento: ${event.error}`);
        stopRecording();
      };

      recognition.onend = () => {
        setIsTranscribing(false);
        setIsRecording(false);
      };

      recognition.start();

    } catch (err: any) {
      logger.error("Audio Access Error:", err);
      setError("No se pudo acceder al micrófono");
      setIsRecording(false);
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    setIsRecording(false);
    setIsTranscribing(false);
  }, []);

  return {
    isRecording,
    isTranscribing,
    transcript,
    error,
    startRecording,
    stopRecording,
    resetTranscript,
  };
}


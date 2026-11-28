import { useState, useCallback, useRef, useEffect } from 'react';
import { VoiceConversationController } from '../voice/voiceConversationController';
import type {
  ComplaintCategory,
  ComplaintConversationData,
  ConversationStepId,
  Language,
  VoiceMessage,
} from '../voice/voiceTypes';

export function useVoiceConversation(options: {
  language: Language;
  onAssistantMessage?: (text: string) => void;
  onReadyToSubmit: (data: ComplaintConversationData) => Promise<void>;
}) {
  const [step, setStep] = useState<ConversationStepId>('problem_description');
  const [messages, setMessages] = useState<VoiceMessage[]>([]);
  const [conversationData, setConversationData] = useState<ComplaintConversationData>({
    preferredLanguage: options.language || 'en',
    confirmed: false,
  });

  const onAssistantRef = useRef(options.onAssistantMessage);
  const onSubmitRef = useRef(options.onReadyToSubmit);

  useEffect(() => {
    onAssistantRef.current = options.onAssistantMessage;
  }, [options.onAssistantMessage]);

  useEffect(() => {
    onSubmitRef.current = options.onReadyToSubmit;
  }, [options.onReadyToSubmit]);

  const controllerRef = useRef<VoiceConversationController | null>(null);

  const getController = useCallback(() => {
    if (!controllerRef.current) {
      controllerRef.current = new VoiceConversationController({
        onUpdate: (nextStep, nextMessages, nextData, latestAssistantText) => {
          setStep(nextStep);
          setMessages(nextMessages);
          setConversationData(nextData);
          if (latestAssistantText) {
            onAssistantRef.current?.(latestAssistantText);
          }
        },
        onReadyToSubmit: (data) => {
          void onSubmitRef.current(data);
        },
      });
    }
    return controllerRef.current;
  }, []);

  const startConversation = useCallback(
    (lang: Language, userName?: string) => {
      getController().start(lang, userName);
    },
    [getController]
  );

  const setLanguage = useCallback(
    (lang: Language) => {
      getController().setLanguage(lang);
      setConversationData((prev) => ({ ...prev, preferredLanguage: lang }));
    },
    [getController]
  );

  const sendInput = useCallback(
    (
      text: string,
      aiOverride?: {
        detectedLanguage?: Language;
        category?: ComplaintCategory | null;
        locationHint?: string | null;
        reply?: string;
      }
    ) => {
      return getController().processInput(text, aiOverride);
    },
    [getController]
  );

  const selectCategory = useCallback(
    (category: ComplaintCategory) => {
      getController().setCategoryExplicit(category);
    },
    [getController]
  );

  const attachGPSLocation = useCallback(
    (locationText: string, lat: number, lng: number) => {
      getController().setLocationFromGPS(locationText, lat, lng);
    },
    [getController]
  );

  const attachPhoto = useCallback(
    (file: File, previewUrl: string) => {
      getController().attachPhoto(file, previewUrl);
    },
    [getController]
  );

  const skipPhoto = useCallback(() => {
    getController().skipPhoto();
  }, [getController]);

  const editDetails = useCallback(() => {
    getController().editDetails();
  }, [getController]);

  const confirmSummary = useCallback(() => {
    getController().confirmSummary();
  }, [getController]);

  const cancelConversation = useCallback(() => {
    getController().cancel();
  }, [getController]);

  const completeWithComplaintId = useCallback(
    (complaintId: string) => {
      getController().completeWithComplaintId(complaintId);
    },
    [getController]
  );

  const recordCustomTurn = useCallback(
    (userText: string, assistantText: string) => {
      getController().recordCustomTurn(userText, assistantText);
    },
    [getController]
  );

  return {
    step,
    messages,
    conversationData,
    startConversation,
    setLanguage,
    sendInput,
    selectCategory,
    attachGPSLocation,
    attachPhoto,
    skipPhoto,
    editDetails,
    confirmSummary,
    cancelConversation,
    completeWithComplaintId,
    recordCustomTurn,
  };
}

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:uuid/uuid.dart';

import '../../../../core/constants/app_constants.dart';
import '../../../../core/utils/logger.dart';
import '../../models/conversation_session.dart';
import '../../models/complaint_draft.dart';
import '../../services/ai_conversation_service.dart';

final voiceAssistantProvider =
    StateNotifierProvider<VoiceAssistantNotifier, VoiceAssistantState>((ref) {
  return VoiceAssistantNotifier();
});

class VoiceAssistantState {
  final ComplaintDraft? currentDraft;
  final ConversationSession? currentSession;
  final bool isProcessing;
  final String? error;

  const VoiceAssistantState({
    this.currentDraft,
    this.currentSession,
    this.isProcessing = false,
    this.error,
  });

  VoiceAssistantState copyWith({
    ComplaintDraft? currentDraft,
    ConversationSession? currentSession,
    bool? isProcessing,
    String? error,
  }) {
    return VoiceAssistantState(
      currentDraft: currentDraft ?? this.currentDraft,
      currentSession: currentSession ?? this.currentSession,
      isProcessing: isProcessing ?? this.isProcessing,
      error: error ?? this.error,
    );
  }
}

class VoiceAssistantNotifier extends StateNotifier<VoiceAssistantState> {
  final AIConversationService _aiService = AIConversationService();
  final Uuid _uuid = Uuid();

  VoiceAssistantNotifier() : super(const VoiceAssistantState());

  Future<AIResponse> processInput(
    String userInput,
    String languageCode,
    List<ConversationMessage> history,
  ) async {
    state = state.copyWith(isProcessing: true, error: null);

    try {
      // Get or create conversation session
      var session = state.currentSession;
      if (session == null) {
        session = ConversationSession(
          sessionId: _uuid.v4(),
          userId: 'demo_user',
          language: languageCode,
          messages: [],
          createdAt: DateTime.now(),
        );
      }

      // Add user message to session
      session = session.copyWith(
        messages: [
          ...session.messages,
          ConversationMessage(
            messageId: _uuid.v4(),
            role: 'user',
            content: userInput,
            timestamp: DateTime.now(),
          ),
        ],
      );

      // Process with AI
      final response = await _aiService.processMessage(
        userInput,
        languageCode,
        session,
        state.currentDraft,
      );

      // Add AI response to session
      session = session.copyWith(
        messages: [
          ...session.messages,
          ConversationMessage(
            messageId: _uuid.v4(),
            role: 'assistant',
            content: response.text,
            timestamp: DateTime.now(),
            metadata: {
              'action': response.action,
              'actionData': response.actionData,
            },
          ),
        ],
      );

      // Update draft if needed
      ComplaintDraft? updatedDraft = state.currentDraft;
      if (response.actionData != null && response.actionData!['draft'] != null) {
        updatedDraft = response.actionData!['draft'] as ComplaintDraft;
      }

      state = state.copyWith(
        currentSession: session,
        currentDraft: updatedDraft,
        isProcessing: false,
      );

      return response;
    } catch (e, stackTrace) {
      Logger.error('AI processing failed', e, stackTrace);
      state = state.copyWith(
        isProcessing: false,
        error: 'प्रोसेसिंग में त्रुटि। पुनः प्रयास करें।',
      );
      return AIResponse(
        text: _getErrorMessage(languageCode),
        shouldListen: true,
      );
    }
  }

  void resetConversation() {
    state = const VoiceAssistantState();
  }

  void updateDraft(ComplaintDraft draft) {
    state = state.copyWith(currentDraft: draft);
  }

  String _getErrorMessage(String languageCode) {
    const messages = {
      'hi': 'कुछ गलत हो गया। कृपया फिर से बोलें।',
      'en': 'Something went wrong. Please try again.',
      'bho': 'कुछ गड़बड़ भइल। कृपया दुहराईं।',
      'mai': 'किछु गड़बड़ भएल। कृपया दुहरैत।',
      'hinglish': 'Kuch galat ho gaya. Please boliye phir se.',
    };
    return messages[languageCode] ?? messages['hi']!;
  }
}

class AIResponse {
  final String text;
  final bool shouldListen;
  final String? action;
  final Map<String, dynamic>? actionData;

  AIResponse({
    required this.text,
    this.shouldListen = true,
    this.action,
    this.actionData,
  });
}

class ConversationMessage {
  final String messageId;
  final String role; // 'user' or 'assistant'
  final String content;
  final DateTime timestamp;
  final Map<String, dynamic>? metadata;

  ConversationMessage({
    required this.messageId,
    required this.role,
    required this.content,
    required this.timestamp,
    this.metadata,
  });
}
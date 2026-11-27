import 'package:freezed_annotation/freezed_annotation.dart';

part 'conversation_session.freezed.dart';
part 'conversation_session.g.dart';

@freezed
class ConversationSession with _$ConversationSession {
  const factory ConversationSession({
    required String sessionId,
    required String userId,
    required String language,
    required List<ConversationMessage> messages,
    required DateTime createdAt,
    DateTime? updatedAt,
  }) = _ConversationSession;

  factory ConversationSession.fromJson(Map<String, dynamic> json) =>
      _$ConversationSessionFromJson(json);
}

@freezed
class ConversationMessage with _$ConversationMessage {
  const factory ConversationMessage({
    required String messageId,
    required String role,
    required String content,
    required DateTime timestamp,
    Map<String, dynamic>? metadata,
  }) = _ConversationMessage;

  factory ConversationMessage.fromJson(Map<String, dynamic> json) =>
      _$ConversationMessageFromJson(json);
}
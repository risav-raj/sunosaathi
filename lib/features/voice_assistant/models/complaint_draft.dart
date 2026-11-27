import 'package:freezed_annotation/freezed_annotation.dart';
import 'package:cloud_firestore/cloud_firestore.dart';

part 'complaint_draft.freezed.dart';
part 'complaint_draft.g.dart';

@freezed
class ComplaintDraft with _$ComplaintDraft {
  const factory ComplaintDraft({
    required String categoryId,
    String? description,
    String? locationName,
    double? latitude,
    double? longitude,
    String? imageUrl,
    String? imagePath,
    @Default(ConversationStep.category) ConversationStep currentStep,
    Map<String, dynamic>? metadata,
  }) = _ComplaintDraft;

  factory ComplaintDraft.fromJson(Map<String, dynamic> json) =>
      _$ComplaintDraftFromJson(json);
}

enum ConversationStep {
  category,
  location,
  details,
  photo,
  review,
  confirmation,
}

extension ConversationStepExtension on ConversationStep {
  String get name {
    switch (this) {
      case ConversationStep.category:
        return 'category';
      case ConversationStep.location:
        return 'location';
      case ConversationStep.details:
        return 'details';
      case ConversationStep.photo:
        return 'photo';
      case ConversationStep.review:
        return 'review';
      case ConversationStep.confirmation:
        return 'confirmation';
    }
  }
}
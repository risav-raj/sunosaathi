import { describe, it, expect, vi } from 'vitest';
import {
  VoiceConversationController,
  detectCategoryFromText,
  isAffirmative,
  isNegative,
} from '../src/voice/voiceConversationController';

describe('Rules-based category detection', () => {
  it('detects Hindi, Hinglish, and English road damage phrases', () => {
    expect(detectCategoryFromText('हमारे गांव की सड़क टूट गई है')).toBe('road_damage');
    expect(
      detectCategoryFromText(
        'मेरे इलाके में सड़क पर बहुत बड़ा गड्ढा है। बारिश में पानी भर जाता है और लोगों को परेशानी होती है।'
      )
    ).toBe('road_damage');
    expect(detectCategoryFromText('Hamare gaon ki sadak mein bade gaddhe hain')).toBe('road_damage');
    expect(detectCategoryFromText('Huge potholes on main road')).toBe('road_damage');
  });

  it('detects streetlight issues', () => {
    expect(detectCategoryFromText('गली की स्ट्रीट लाइट बंद है')).toBe('streetlight');
    expect(detectCategoryFromText('Streetlight kharab hai, andhera hai')).toBe('streetlight');
  });

  it('detects water supply issues', () => {
    expect(detectCategoryFromText('सुबह से पानी नहीं आ रहा है')).toBe('water_supply');
    expect(detectCategoryFromText('Dirty water supply and pipe leakage')).toBe('water_supply');
  });

  it('detects garbage and sanitation issues', () => {
    expect(detectCategoryFromText('कई दिन से कचरा नहीं उठा और नाली बंद है')).toBe('garbage');
    expect(detectCategoryFromText('Garbage pile near market dustbin')).toBe('garbage');
  });

  it('returns undefined when input is unclear', () => {
    expect(detectCategoryFromText('Hello, please help me')).toBeUndefined();
  });

  it('recognizes affirmative and negative responses', () => {
    expect(isAffirmative('Haan')).toBe(true);
    expect(isAffirmative('हाँ')).toBe(true);
    expect(isAffirmative('Yes')).toBe(true);
    expect(isNegative('Nahi')).toBe(true);
    expect(isNegative('No')).toBe(true);
  });
});

describe('VoiceConversationController flow', () => {
  it('guides a citizen through greeting -> followup -> location -> photo -> summary -> confirmation', () => {
    const steps: string[] = [];
    const submittedPayloads: unknown[] = [];

    const controller = new VoiceConversationController({
      onUpdate: (step) => {
        steps.push(step);
      },
      onReadyToSubmit: (data) => {
        submittedPayloads.push(data);
      },
    });

    controller.start('hinglish');
    expect(steps[steps.length - 1]).toBe('problem_description');

    controller.processInput('Hamare gaon ki sadak toot gayi hai');
    expect(steps[steps.length - 1]).toBe('category_followup');

    controller.processInput('Bade bade gaddhe hain');
    expect(steps[steps.length - 1]).toBe('location');

    controller.processInput('Harmu Road Ranchi');
    expect(steps[steps.length - 1]).toBe('photo');

    controller.skipPhoto();
    expect(steps[steps.length - 1]).toBe('summary');

    controller.confirmSummary();
    expect(submittedPayloads).toHaveLength(1);
    expect(submittedPayloads[0]).toMatchObject({
      category: 'road_damage',
      locationText: 'Harmu Road Ranchi',
      preferredLanguage: 'hinglish',
      confirmed: true,
    });

    controller.completeWithComplaintId('SS-2026-123456');
    expect(steps[steps.length - 1]).toBe('completed');
  });

  it('asks for clarification when initial description has no clear category', () => {
    const updates: string[] = [];
    const onSubmit = vi.fn();

    const controller = new VoiceConversationController({
      onUpdate: (step) => updates.push(step),
      onReadyToSubmit: onSubmit,
    });

    controller.start('en');
    controller.processInput('Something is broken in my area');
    expect(updates[updates.length - 1]).toBe('category_clarification');

    controller.setCategoryExplicit('streetlight');
    expect(updates[updates.length - 1]).toBe('category_followup');
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

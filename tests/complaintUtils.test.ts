import { describe, it, expect } from 'vitest';
import {
  generateComplaintId,
  sanitizeLocationForPublic,
  getCategories,
} from '../src/services/complaintService';
import { validateImageFile } from '../src/services/storageService';

describe('Complaint ID, categories, sanitization, and image validation', () => {
  it('generates unique SS-YYYY-NNNNNN complaint IDs', () => {
    const year = new Date().getFullYear();
    const id1 = generateComplaintId();
    const id2 = generateComplaintId();
    expect(id1).toMatch(new RegExp(`^SS-${year}-\\d{6}$`));
    expect(id2).toMatch(new RegExp(`^SS-${year}-\\d{6}$`));
    expect(id1).not.toBe(id2);
  });

  it('provides all 4 primary civic categories', () => {
    const categories = getCategories();
    expect(categories).toHaveLength(4);
    expect(categories.map((c) => c.id)).toEqual([
      'road_damage',
      'streetlight',
      'water_supply',
      'garbage',
    ]);
  });

  it('computes accurate complaint stats across lifecycle statuses', async () => {
    const { computeComplaintStats } = await import('../src/services/complaintService');
    const now = new Date();
    const stats = computeComplaintStats([
      {
        complaintId: 'SS-2026-000001',
        userId: 'u1',
        category: 'road_damage',
        description: 'Test pothole',
        locationText: 'Main Rd',
        status: 'submitted',
        preferredLanguage: 'en',
        createdAt: now,
        updatedAt: now,
      },
      {
        complaintId: 'SS-2026-000002',
        userId: 'u1',
        category: 'water_supply',
        description: 'Leak',
        locationText: 'Park St',
        status: 'resolved',
        preferredLanguage: 'en',
        createdAt: now,
        updatedAt: now,
      },
    ]);
    expect(stats.total).toBe(2);
    expect(stats.pending).toBe(1);
    expect(stats.resolved).toBe(1);
  });

  it('truncates long addresses cleanly for sanitized public tracking', () => {
    const shortAddr = 'Harmu Road, Ranchi';
    expect(sanitizeLocationForPublic(shortAddr)).toBe(shortAddr);

    const longAddr =
      'House 42, Lane 3, Near Old Panchayat Bhavan, Behind Market Complex, Sector 4, District Ranchi, Jharkhand 834002';
    const sanitized = sanitizeLocationForPublic(longAddr);
    expect(sanitized.length).toBeLessThanOrEqual(60);
    expect(sanitized.endsWith('...')).toBe(true);
  });

  it('validates allowed image types and 5MB size limit', () => {
    const validPng = new File(['abc'], 'photo.png', { type: 'image/png' });
    expect(validateImageFile(validPng).valid).toBe(true);

    const invalidPdf = new File(['abc'], 'doc.pdf', { type: 'application/pdf' });
    expect(validateImageFile(invalidPdf).valid).toBe(false);

    const largeBytes = new Uint8Array(6 * 1024 * 1024);
    const oversized = new File([largeBytes], 'big.jpg', { type: 'image/jpeg' });
    expect(validateImageFile(oversized).valid).toBe(false);
  });
});

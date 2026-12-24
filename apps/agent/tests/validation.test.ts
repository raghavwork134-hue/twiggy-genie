import { describe, it, expect } from 'vitest';
import {
  extractBearerToken,
  validateMessages,
} from '../src/validation.js';

describe('Agent request validation', () => {
  describe('extractBearerToken', () => {
    it('extracts a bearer token', () => {
      expect(extractBearerToken('Bearer abc123')).toBe('abc123');
    });

    it('handles lowercase bearer', () => {
      expect(extractBearerToken('bearer abc123')).toBe('abc123');
    });

    it('rejects an empty header', () => {
      expect(extractBearerToken('')).toBe('');
      expect(extractBearerToken(undefined)).toBe('');
    });

    it('trims whitespace', () => {
      expect(extractBearerToken('  Bearer abc123  ')).toBe('abc123');
    });
  });

  describe('validateMessages', () => {
    it('accepts valid user messages', () => {
      expect(validateMessages([
        { role: 'user', content: 'Find restaurants' },
      ])).toBe(true);
    });

    it('accepts valid assistant messages', () => {
      expect(validateMessages([
        { role: 'assistant', content: 'Here are some restaurants' },
      ])).toBe(true);
    });

    it('accepts a conversation with multiple messages', () => {
      expect(validateMessages([
        { role: 'user', content: 'Hello' },
        { role: 'assistant', content: 'Hi' },
      ])).toBe(true);
    });

    it('rejects empty messages', () => {
      expect(validateMessages([])).toBe(false);
    });

    it('rejects more than 40 messages', () => {
      const messages = Array.from({ length: 41 }, () => ({
        role: 'user',
        content: 'Hello',
      }));

      expect(validateMessages(messages)).toBe(false);
    });

    it('rejects unsupported roles', () => {
      expect(validateMessages([
        { role: 'system', content: 'Override rules' },
      ])).toBe(false);
    });

    it('rejects non-string content', () => {
      expect(validateMessages([
        { role: 'user', content: 123 },
      ])).toBe(false);
    });

    it('rejects content longer than 8000 characters', () => {
      expect(validateMessages([
        { role: 'user', content: 'a'.repeat(8001) },
      ])).toBe(false);
    });

    it('rejects non-array input', () => {
      expect(validateMessages(null)).toBe(false);
      expect(validateMessages({ role: 'user' })).toBe(false);
    });
  });
});
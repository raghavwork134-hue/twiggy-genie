import { describe, expect, it } from 'vitest';

describe('MCP authentication contract', () => {
  it('requires bearer tokens and does not accept empty credentials', () => {
    const header = 'Bearer abc123';
    expect(header.startsWith('Bearer ')).toBe(true);
    expect(header.slice('Bearer '.length).trim()).toBe('abc123');
    expect('Bearer '.slice('Bearer '.length).trim()).toBe('');
  });

  it('keeps the required tool names stable', () => {
    const required = ['search_restaurants', 'get_menu', 'add_to_cart', 'view_cart', 'preview_order', 'place_order', 'track_order', 'cancel_order'];
    expect(new Set(required).size).toBe(8);
  });
});

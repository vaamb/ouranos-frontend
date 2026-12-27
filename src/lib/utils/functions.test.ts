import { describe, it, expect } from 'vitest';

import { cleanList, isSameValue } from '$lib/utils/functions.ts';

describe('cleanList', () => {
	it('trims the texts, then drops blanks and duplicates', () => {
		expect(cleanList([' heater ', '', '  ', 'fan', 'heater'])).toEqual(['heater', 'fan']);
	});
});

describe('isSameValue', () => {
	it('compares arrays by content', () => {
		expect(isSameValue(['heater', 'fan'], ['heater', 'fan'])).toBe(true);
		expect(isSameValue([], [])).toBe(true);
		expect(isSameValue(['heater'], ['fan'])).toBe(false);
		expect(isSameValue(['heater'], ['heater', 'fan'])).toBe(false);
	});

	it('is strict for anything else', () => {
		expect(isSameValue(1, 1)).toBe(true);
		expect(isSameValue('', null)).toBe(false);
		expect(isSameValue('', [])).toBe(false);
	});
});

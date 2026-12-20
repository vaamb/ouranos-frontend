import { describe, it, expect } from 'vitest';

import type { FieldSpec } from '$lib/types.ts';
import { formRows } from '$lib/utils/fields.ts';

const valueOrEmpty = (value: unknown) => value ?? '';
const emptyToNull = (value: unknown) => (value === '' ? null : value);

// A small hardware-like entity covering every kind of field
const fields: Array<FieldSpec> = [
	// In both forms, read-only once created
	{ label: 'Name', key: 'name', update: { disabled: true } },
	// Only exists once created, so not in the create form
	{ label: 'UID', key: 'uid', create: false, update: { disabled: true } },
	// Shared keys, plus a hint per form
	{
		label: 'Alarm',
		key: 'alarm',
		type: 'number',
		required: false,
		serializer: valueOrEmpty,
		deserializer: emptyToNull,
		create: { hint: 'Empty: no alarm' },
		update: { hint: 'Empty: removes the alarm' }
	},
	// Can only be set on creation
	{ label: 'Model', key: 'model', update: false }
];

const record = { name: 'Fan', uid: 'abc', alarm: 30, model: 'gpioSwitch' };

describe('formRows', () => {
	it('builds the create form without values', () => {
		const rows = formRows(fields);
		expect(rows.map((row) => row['key'])).toEqual(['name', 'alarm', 'model']);
		expect(rows.every((row) => !('value' in row))).toBe(true);
	});

	it('builds the update form prefilled from the record', () => {
		const rows = formRows(fields, record);
		expect(rows.map((row) => [row['key'], row['value']])).toEqual([
			['name', 'Fan'],
			['uid', 'abc'],
			['alarm', 30]
		]);
	});

	it('applies only the overrides of its own form', () => {
		expect(formRows(fields)[0]).not.toHaveProperty('disabled');
		expect(formRows(fields, record)[0]).toHaveProperty('disabled', true);
		expect(formRows(fields)[1]['hint']).toBe('Empty: no alarm');
		expect(formRows(fields, record)[2]['hint']).toBe('Empty: removes the alarm');
	});

	it('keeps the shared keys and drops `create` / `update`', () => {
		expect(formRows(fields, record)[2]).toEqual({
			label: 'Alarm',
			key: 'alarm',
			type: 'number',
			required: false,
			serializer: valueOrEmpty,
			deserializer: emptyToNull,
			hint: 'Empty: removes the alarm',
			value: 30
		});
	});

	it('lets an update override replace the prefilled value', () => {
		const rows = formRows([{ label: 'Name', key: 'name', update: { value: 'Other' } }], record);
		expect(rows[0]['value']).toBe('Other');
	});
});

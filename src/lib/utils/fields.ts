import type { FieldSpec, FormRow, TableRow } from '$lib/types.ts';

// Without `record`, the rows of the create `Form`. With it, the rows of the update
// `Form`, each prefilled with `record[key]`. The form's overrides are applied last,
// so they can replace any shared key, `value` included
export const formRows = function (
	fields: Array<FieldSpec>,
	record: TableRow | undefined = undefined
): Array<FormRow> {
	const mode = record === undefined ? 'create' : 'update';
	return fields
		.filter((field) => field[mode] !== false)
		.map(({ create, update, ...row }) => {
			const value = record !== undefined ? { value: record[row['key']] } : {};
			const overrides = (mode === 'create' ? create : update) || {};
			return { ...row, ...value, ...overrides };
		});
};

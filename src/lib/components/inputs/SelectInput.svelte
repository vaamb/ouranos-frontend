<script lang="ts">
	import './input.css';

	import { isObject } from '$lib/utils/functions.ts';

	// `choices` are plain values or `FormSelectChoice`, see `./types.ts`
	let { id, value = $bindable(), choices = [], invalid = false, ...attrs } = $props();

	// Decided at component creation, the placeholder cannot vanish from the list on the first choice
	const hasPlaceholder = !value;
</script>

<select {id} class="input" bind:value aria-invalid={invalid} {...attrs}>
	{#if hasPlaceholder}
		<option disabled value="">Select one</option>
	{/if}
	{#each choices as choice (choice)}
		{#if isObject(choice)}
			<option value={choice['value']}>
				{choice['label'] || choice['value']}
			</option>
		{:else}
			<option value={choice}>
				{choice}
			</option>
		{/if}
	{/each}
</select>

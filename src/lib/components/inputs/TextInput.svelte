<script lang="ts">
	import './input.css';

	import { levenshtein } from '$lib/utils/functions.ts';

	// Any native `<input>` holding a text-like value: text, number, password, time...
	let {
		id,
		value = $bindable(),
		type = 'text',
		suggestions = undefined, // Known values, offered but not enforced
		invalid = false,
		onblur = undefined,
		...attrs
	} = $props();

	// A near miss is only pointed out once the input has been left
	let touched = $state(false);

	const closestMatch = function (value: string, choices: readonly string[]) {
		// Same normalization as gaia-validators
		const name = value.trim().toLowerCase().replaceAll(' ', '_');
		if (name.length < 3 || choices.includes(name)) return undefined;
		const maxDistance = name.length < 6 ? 1 : 2; // standard levenshtein minimum thresholds
		let closest: string | undefined = undefined;
		let closestDistance = maxDistance + 1;
		for (const choice of choices) {
			const distance = levenshtein(name, choice);
			if (distance < closestDistance) {
				closest = choice;
				closestDistance = distance;
			}
		}
		return closest;
	};
</script>

<input
	{id}
	class="input"
	{type}
	list={suggestions ? `${id}-suggestions` : undefined}
	autocomplete={suggestions ? 'off' : undefined}
	bind:value
	onblur={(event) => {
		touched = true;
		onblur?.(event);
	}}
	aria-invalid={invalid}
	{...attrs}
/>
{#if suggestions}
	<datalist id={`${id}-suggestions`}>
		{#each suggestions as suggestion (suggestion)}
			<option value={suggestion}></option>
		{/each}
	</datalist>
{/if}
{#if suggestions && touched}
	{@const closest = closestMatch(String(value ?? ''), suggestions)}
	{#if closest}
		<p>
			Did you mean
			<button type="button" class="reset-button" onclick={() => (value = closest)}>
				{closest}
			</button>
			?
		</p>
	{/if}
{/if}

<style>
	p {
		font-size: 0.72rem;
		line-height: 1.35;
		color: var(--text-faint);
	}

	/* The suggestion reads as a link inside its sentence */
	p button {
		font-weight: 700;
		color: var(--grow);
		cursor: pointer;
	}

	p button:hover {
		text-decoration: underline;
	}
</style>

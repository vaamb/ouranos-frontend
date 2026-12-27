<script lang="ts">
	import { tick, untrack } from 'svelte';
	import Fa from 'svelte-fa';
	import { faPlus, faXmark } from '@fortawesome/free-solid-svg-icons';

	import TextInput from '$lib/components/inputs/TextInput.svelte';

	import { cleanList, isSameValue } from '$lib/utils/functions.ts';

	// `value` is an array of strings: trimmed, without blanks nor duplicates
	let {
		id,
		value = $bindable(),
		suggestions = undefined,
		addLabel = 'Add',
		disabled = false,
		invalid = false,
		onblur = undefined, // Once the whole list is left, not one of its entries
		...attrs
	} = $props();

	type Entry = { uid: number; text: string };

	let nextUid = 0;
	let list: HTMLElement;

	const newEntry = (text = ''): Entry => ({ uid: nextUid++, text: text });
	// There is always an input to type in
	const toEntries = (texts: Array<string>) =>
		(texts.length ? texts : ['']).map((text) => newEntry(text));

	// What is typed, blanks included. `value` only gets the clean list
	let entries: Array<Entry> = $state(toEntries(value ?? []));

	const cleanEntries = () => cleanList(entries.map((entry) => entry['text']));

	// Follow a `value` replaced by the caller, but not our own updates of it
	$effect(() => {
		const newValue = value ?? [];
		untrack(() => {
			if (!isSameValue(cleanEntries(), cleanList(newValue))) entries = toEntries(newValue);
		});
	});

	const setText = function (entry: Entry, text: string) {
		entry['text'] = text;
		value = cleanEntries();
	};

	const focusEntry = async function (index: number) {
		await tick();
		list.querySelectorAll('input')[index]?.focus();
	};

	const add = function (index: number) {
		entries.splice(index, 0, newEntry());
		focusEntry(index);
	};

	const remove = function (index: number) {
		entries.splice(index, 1);
		if (entries.length === 0) entries.push(newEntry());
		value = cleanEntries();
		focusEntry(Math.min(index, entries.length - 1));
	};
</script>

<div
	class="list"
	bind:this={list}
	onfocusout={(event) => {
		if (!list.contains(event.relatedTarget as Node | null)) onblur?.(event);
	}}
>
	{#each entries as entry, index (entry['uid'])}
		<div class="entry">
			<div class="text">
				<!-- The caller's label names the first entry -->
				<TextInput
					id={index === 0 ? id : `${id}-${index}`}
					aria-label={index === 0 ? undefined : `Entry ${index + 1}`}
					bind:value={() => entry['text'], (text) => setText(entry, text)}
					onkeydown={(event: KeyboardEvent) => {
						if (event.key !== 'Enter' || event.isComposing) return;
						// Enter goes to the next entry rather than submit the form
						event.preventDefault();
						if (entry['text'].trim()) add(index + 1);
					}}
					{suggestions}
					{disabled}
					{invalid}
					{...attrs}
				/>
			</div>
			{#if !disabled && (entries.length > 1 || entry['text'])}
				<button
					class="remove"
					type="button"
					aria-label={`Remove ${entry['text'] || 'empty entry'}`}
					onclick={() => remove(index)}
				>
					<Fa icon={faXmark} />
				</button>
			{/if}
		</div>
	{/each}
	{#if !disabled}
		<button class="add" type="button" onclick={() => add(entries.length)}>
			<Fa icon={faPlus} />
			{addLabel}
		</button>
	{/if}
</div>

<style>
	.list,
	.text {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 5px;
	}

	.entry {
		display: flex;
		align-items: flex-start;
		gap: 5px;
	}

	.text {
		flex: 1;
		min-width: 0;
	}

	button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 7px;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--text-dim-solid);
		cursor: pointer;
	}

	button:hover {
		border-color: var(--border-strong);
		color: var(--text);
	}

	button:focus-visible {
		outline: 2px solid var(--grow);
		outline-offset: 2px;
	}

	.remove {
		flex: none;
		width: 36px;
		height: 36px;
		padding: 0;
	}

	.add {
		justify-self: start;
		font-family: 'Raleway', sans-serif;
		font-size: 0.66rem;
		font-weight: 700;
		letter-spacing: 0.09em;
		text-transform: uppercase;
		padding: 7px 12px;
	}
</style>

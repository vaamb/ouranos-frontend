<script lang="ts">
	import './input.css';

	// `value` is a `FileList`, or `undefined` until a file is picked
	let { id, value = $bindable(), invalid = false, ...attrs } = $props();
</script>

<input {id} class="input" bind:files={value} aria-invalid={invalid} {...attrs} type="file" />

<style>
	input {
		padding: 6px 8px;
		color: var(--text-dim-solid);
	}

	input::file-selector-button {
		font-family: 'Raleway', sans-serif;
		font-size: 0.62rem;
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		margin-right: 10px;
		padding: 5px 10px;
		color: var(--text-dim-solid);
		background: var(--surface);
		border: 1px solid var(--border);
		border-radius: var(--radius);
		cursor: pointer;
	}
</style>

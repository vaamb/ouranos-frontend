<script lang="ts">
	// `value` is a boolean. The label is the caller's
	let { id, value = $bindable(false), invalid = false, ...attrs } = $props();
</script>

<input {id} bind:checked={value} aria-invalid={invalid} {...attrs} type="checkbox" />

<style>
	input {
		width: 15px;
		height: 15px;
		padding: 0;
		margin: 0;
		border-radius: var(--radius);
		accent-color: var(--grow);
	}

	input:focus {
		outline: none;
		box-shadow: 0 0 0 3px var(--grow-soft);
	}
</style>

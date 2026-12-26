<script lang="ts">
	import './input.css';

	let { id, value = $bindable(), invalid = false, ...attrs } = $props();
</script>

<textarea {id} class="input" bind:value aria-invalid={invalid} {...attrs}></textarea>

<style>
	textarea {
		resize: vertical;
		min-height: 54px;
		line-height: 1.5;
	}
</style>

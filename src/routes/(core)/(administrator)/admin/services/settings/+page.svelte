<script>
	import DataSheet from '$lib/components/DataSheet.svelte';
	import SlideButton from '$lib/components/SlideButton.svelte';
	import TitleBar from '$lib/components/TitleBar.svelte';

	import { updateService } from '$lib/actions.svelte.ts';
	import { fetchServices } from '$lib/queries.ts';
	import { appState, servicesState } from '$lib/store.svelte.ts';
	import { permissions } from '$lib/utils/consts.ts';
	import { capitalize } from '$lib/utils/functions.ts';

	let updatedServices = $state([...servicesState.services]);

	let enabledServices = $derived(
		servicesState.services.filter((service) => service['status']).length
	);

	const saveServices = function () {
		let anyUpdated = false;
		for (const serviceIndex in servicesState.services) {
			const service = servicesState.services[serviceIndex];
			const updatedService = updatedServices[serviceIndex];
			if (service['status'] !== updatedService['status']) {
				updateService(updatedService['name'], updatedService['status']).then(() => {
					anyUpdated = true;
				});
			}
		}
		if (anyUpdated) {
			fetchServices().then((data) => {
				servicesState.services = data;
				updatedServices = [...servicesState.services];
			});
		}
	};
</script>

{#snippet enabled()}
	{enabledServices} of {servicesState.services.length} enabled
{/snippet}

<TitleBar title="Service settings" sideBloc={servicesState.services.length ? enabled : null} />

{#snippet serviceToggle(row)}
	<SlideButton
		id={row['key']}
		bind:checked={updatedServices[row['index']]['status']}
		disabled={!appState.currentUser.can(permissions.ADMIN)}
	/>
{/snippet}
<DataSheet
	rows={updatedServices.map((service, index) => ({
		label: capitalize(service['name']),
		key: service['name'],
		index: index,
		labelId: `${service['name']}Button`,
		content: serviceToggle
	}))}
	actionLabel="Save services"
	onaction={saveServices}
/>

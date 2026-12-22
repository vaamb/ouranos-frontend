<script>
	import ConfirmButtons from '$lib/components/ConfirmButtons.svelte';
	import Form from '$lib/components/Form.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import Table from '$lib/components/Table.svelte';
	import TitleBar from '$lib/components/TitleBar.svelte';

	import { crudRequest } from '$lib/actions.svelte.ts';
	import { fetchWikiTopics } from '$lib/queries.ts';
	import { servicesState } from '$lib/store.svelte.ts';
	import { capitalize, joinTags, splitTags } from '$lib/utils/functions.ts';

	const refreshTopics = function () {
		fetchWikiTopics().then((data) => {
			servicesState.wikiTopics = data;
		});
	};

	let crudAction = $state(null);
	let crudIndex = $state(null);

	const resetModal = function () {
		crudAction = null;
		crudIndex = null;
	};
</script>

{#snippet count()}
	{servicesState.wikiTopics.length}
	{servicesState.wikiTopics.length === 1 ? 'topic' : 'topics'}
{/snippet}

<TitleBar title="Topics index" sideBloc={servicesState.wikiTopics.length ? count : null} />

<Table
	tableID="wikiTopicsTable"
	columns={[
		{ label: 'Name', key: 'name', formatter: capitalize },
		{ label: 'Description', key: 'description', formatter: capitalize },
		{ label: 'Tags', key: 'tags', formatter: joinTags },
		{ label: 'Link', key: 'slug', isLink: true, formatter: (value) => `/wiki/u/${value}` }
	]}
	data={servicesState.wikiTopics}
	editable={true}
	createLabel="Add a topic"
	emptyText="No topics yet."
	oncrud={(payload) => {
		crudAction = payload['action'];
		crudIndex = payload['rowIndex'];
	}}
/>

<Modal showModal={crudAction === 'create'} onclose={resetModal}>
	{#snippet title()}{'Create a new topic'}{/snippet}
	{#snippet children(closeModal)}
		<Form
			data={[
				{ label: 'Name', key: 'name' },
				{ label: 'Description', key: 'description', required: false },
				{
					label: 'Tags',
					key: 'tags',
					hint: 'Comma separated tags',
					required: false,
					deserializer: splitTags
				}
			]}
			onconfirm={(payload) => {
				crudRequest(`app/services/wiki/topics/u`, 'create', payload).then(() => refreshTopics());
				closeModal();
			}}
			oncancel={() => closeModal()}
		/>
	{/snippet}
</Modal>
{#if servicesState.wikiTopics[crudIndex]}
	<Modal showModal={crudAction === 'update'} onclose={resetModal}>
		{#snippet title()}{`Update ${servicesState.wikiTopics[crudIndex]['name']} topic`}{/snippet}
		{#snippet children(closeModal)}
			<Form
				data={[
					{
						label: 'Name',
						key: 'name',
						value: servicesState.wikiTopics[crudIndex]['name'],
						type: 'text'
					},
					{
						label: 'Description',
						key: 'description',
						value: servicesState.wikiTopics[crudIndex]['description'],
						required: false
					},
					{
						label: 'Tags',
						key: 'tags',
						value: servicesState.wikiTopics[crudIndex]['tags'],
						hint: 'Comma separated tags',
						required: false,
						serializer: joinTags,
						deserializer: splitTags
					}
				]}
				onconfirm={(payload) => {
					crudRequest(
						`app/services/wiki/topics/u/${servicesState.wikiTopics[crudIndex]['name']}`,
						'update',
						payload
					).then(() => refreshTopics());
					closeModal();
				}}
				oncancel={() => closeModal()}
			/>
		{/snippet}
	</Modal>
	<Modal showModal={crudAction === 'delete'} onclose={resetModal}>
		{#snippet title()}{`Delete ${servicesState.wikiTopics[crudIndex]['name']} topic`}{/snippet}
		{#snippet children(closeModal)}
			<p>Are you sure you want to delete '{servicesState.wikiTopics[crudIndex]['name']}' topic ?</p>
			<ConfirmButtons
				confirmLabel="Delete topic"
				cancelLabel="Keep it"
				danger
				onconfirm={() => {
					crudRequest(
						`app/services/wiki/topics/u/${servicesState.wikiTopics[crudIndex]['name']}`,
						'delete'
					).then(() => refreshTopics());
					closeModal();
				}}
				oncancel={() => closeModal()}
			/>
		{/snippet}
	</Modal>
{/if}

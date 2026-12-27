<script>
	import { onMount } from 'svelte';

	import ConfirmButtons from '$lib/components/ConfirmButtons.svelte';
	import DataSheet from '$lib/components/DataSheet.svelte';
	import Form from '$lib/components/Form.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import SlideButton from '$lib/components/SlideButton.svelte';
	import Table from '$lib/components/Table.svelte';
	import TitleBar from '$lib/components/TitleBar.svelte';

	import { crudRequest, syncEcosystemNycthemeralCycleData } from '$lib/actions.svelte.ts';
	import {
		fetchEcosystemClimateParameters,
		fetchEcosystemHardware,
		fetchEcosystemWeatherEvents
	} from '$lib/queries.ts';

	import { appState, gaiaState, getKey } from '$lib/store.svelte.ts';
	import {
		actuatorTypes,
		climateParameters as defaultClimateParameters,
		ecosystemOperationStatus,
		hardwareLevels,
		hardwareTypes,
		permissions,
		weatherParameters
	} from '$lib/utils/consts.ts';
	import { formRows } from '$lib/utils/fields.ts';
	import {
		capitalize,
		computeEcosystemStatusClass,
		computeLightingHours,
		formatDateTime,
		joinTags
	} from '$lib/utils/functions.ts';

	let { data } = $props();

	let ecosystemName = $derived(data['ecosystemName']);
	let ecosystemUID = $derived(data['ecosystemUID']);

	let ecosystem = $derived({ ...gaiaState.ecosystems[ecosystemUID] });
	let ecosystemState = $derived(gaiaState.ecosystemsState[ecosystemUID]);
	let ecosystemStatusClass = $derived(computeEcosystemStatusClass(ecosystemState));

	const valueOrNone = (value) => (value === null ? 'None' : value);
	const capitalizeOrNone = (value) => (value === null ? 'None' : capitalize(value));
	const valueOrEmpty = (value) => value ?? '';
	const noneOrValue = (v) => (v === '' || v === null || v === 'None' ? null : v);

	const statusWord = function (statusClass) {
		if (statusClass === ecosystemOperationStatus.disconnected) {
			return 'Disconnected';
		}
		return statusClass === ecosystemOperationStatus.on ? 'Running' : 'Stopped';
	};

	// Management crud-related function
	// The switches edit this local draft and 'Save managements' sends it. It has
	// to be `$state` and not a `$derived` copy: `bind:checked` needs a reactive
	// object to write into, and a plain spread is not one.
	// svelte-ignore state_referenced_locally
	let ecosystemManagement = $state({ ...gaiaState.ecosystemsManagement[data['ecosystemUID']] });

	// Re-seed the draft when the ecosystem changes or the server sends new values.
	$effect(() => {
		ecosystemManagement = { ...gaiaState.ecosystemsManagement[ecosystemUID] };
	});

	const managementChoices = [
		'sensors',
		'light',
		'climate',
		'watering',
		'health',
		'alarms',
		'pictures',
		'database'
	];

	// General crud-related variables and functions
	let crudAction = $state(undefined);
	let crudTable = $state(undefined);
	let crudIndex = $state(undefined);

	const setCrudData = function (parameter, action, rowIndex) {
		crudAction = action;
		crudTable = parameter;
		crudIndex = rowIndex;
	};

	const resetCrudData = function () {
		crudAction = undefined;
		crudTable = undefined;
		crudIndex = undefined;
	};

	// Data to populate the tables and modals
	let climateParameters = $state(undefined);
	let climateParameter = $derived(
		climateParameters !== undefined && crudTable === 'climate_parameter' && crudIndex !== undefined
			? climateParameters[crudIndex]
			: {}
	);

	let weatherEvents = $state(undefined);
	let weatherEvent = $derived(
		weatherEvents !== undefined && crudTable === 'weather_event' && crudIndex !== undefined
			? weatherEvents[crudIndex]
			: {}
	);

	let hardwareObjects = $state(undefined);
	let hardware = $derived(
		hardwareObjects !== undefined && crudTable === 'hardware' && crudIndex !== undefined
			? hardwareObjects[crudIndex]
			: {}
	);

	let actuatorGroupSuggestions = $derived.by(() => {
		const climateSuggestions = (climateParameters ?? [])
			.flatMap((climate) => [
				climate['linked_actuator_group_increase'],
				climate['linked_actuator_group_decrease']
			])
			.filter((group) => group);
		const weatherSuggestions = (weatherEvents ?? [])
			.map((weather) => weather['linked_actuator_group'])
			.filter((group) => group);
		const hardwareSuggestions = (hardwareObjects ?? [])
			// Don't use hardware groups from sensors and cameras
			.filter((hardware) => !['sensor', 'camera'].includes(hardware['type']))
			.flatMap((hardware) => hardware['groups'] ?? []);
		return [
			...new Set([
				...actuatorTypes,
				...climateSuggestions,
				...weatherSuggestions,
				...hardwareSuggestions
			])
		];
	});

	// The hardware type isn't known yet on creation, so suggest the groups of all types
	let hardwareGroupSuggestions = $derived([
		...new Set([
			...actuatorGroupSuggestions,
			...(hardwareObjects ?? []).flatMap((hardware) => hardware['groups'] ?? [])
		])
	]);

	onMount(async () => {
		await syncEcosystemNycthemeralCycleData(ecosystemUID);
		climateParameters = await fetchEcosystemClimateParameters(ecosystemUID);
		weatherEvents = await fetchEcosystemWeatherEvents(ecosystemUID);
		hardwareObjects = await fetchEcosystemHardware(ecosystemUID);
	});
</script>

<TitleBar title="{ecosystemName} settings" />
<h2>Base info</h2>
<DataSheet
	rows={[
		{ label: 'Name', value: ecosystem['name'] },
		{ label: 'UID', value: ecosystem['uid'] },
		{
			label: 'Status',
			value: statusWord(ecosystemStatusClass),
			statusClass: ecosystemStatusClass
		},
		{ label: 'Registration date', value: formatDateTime(ecosystem['registration_date']) },
		{ label: 'Last seen', value: formatDateTime(ecosystemState['last_seen']) }
	]}
	actionLabel="Edit base info"
	onaction={() => {
		setCrudData('base_info', undefined, undefined);
	}}
/>
<Modal showModal={crudTable === 'base_info'} onclose={resetCrudData}>
	{#snippet title()}{`Update ${ecosystemName}' base info`}{/snippet}
	{#snippet children(closeModal)}
		<Form
			data={[
				{ label: 'Name', key: 'name', value: ecosystem['name'] },
				{ label: 'Status', key: 'status', value: ecosystem['status'], selectFrom: [true, false] }
			]}
			onconfirm={(payload) => {
				crudRequest(`gaia/ecosystem/u/${ecosystemUID}`, 'update', payload);
				closeModal();
			}}
			oncancel={() => closeModal()}
		/>
	{/snippet}
</Modal>

{#if gaiaState.ecosystemsNycthemeralCycle[getKey(ecosystemUID)]}
	{@const nycthemeralCycle = gaiaState.ecosystemsNycthemeralCycle[getKey(ecosystemUID)]}
	<h2>Nycthemeral cycle info</h2>
	<DataSheet
		rows={[
			{ label: 'Span method', value: capitalize(nycthemeralCycle['span']) },
			{
				label: 'Span target',
				value: nycthemeralCycle['target'] ? capitalize(nycthemeralCycle['target']) : 'No target'
			},
			{ label: 'Lighting method', value: capitalize(nycthemeralCycle['lighting']) },
			{ label: 'Day start', value: nycthemeralCycle['day'] },
			{ label: 'Night start', value: nycthemeralCycle['night'] },
			{ label: 'Lighting hours', value: computeLightingHours(nycthemeralCycle) }
		]}
		actionLabel="Edit nycthemeral cycle"
		onaction={() => {
			setCrudData('nycthemeral_info', undefined, undefined);
		}}
	/>
	<Modal showModal={crudTable === 'nycthemeral_info'} onclose={resetCrudData}>
		{#snippet title()}{`Update ${ecosystemName}' nycthemeral info`}{/snippet}
		{#snippet children(closeModal)}
			<Form
				data={[
					{
						label: 'Span method',
						key: 'span',
						value: nycthemeralCycle['span'],
						selectFrom: ['fixed', 'mimic'],
						disabled: true
					},
					{
						label: 'Span target',
						key: 'target',
						value: nycthemeralCycle['target'],
						disabled: true
					},
					{
						label: 'Lighting method',
						key: 'lighting',
						value: nycthemeralCycle['lighting'],
						selectFrom: ['fixed', 'elongate']
					},
					{
						label: 'Day start fallback value',
						key: 'day',
						type: 'time',
						value: nycthemeralCycle['day']
					},
					{
						label: 'Day end fallback value',
						key: 'night',
						type: 'time',
						value: nycthemeralCycle['night']
					}
				]}
				onconfirm={(payload) => {
					crudRequest(`gaia/ecosystem/u/${ecosystemUID}/light`, 'update', payload);
					closeModal();
				}}
				oncancel={() => closeModal()}
			/>
		{/snippet}
	</Modal>
{/if}

<h2>Managements</h2>
{#snippet managementToggle(row)}
	<SlideButton
		id={row['key']}
		bind:checked={ecosystemManagement[row['key']]}
		disabled={!appState.currentUser.can(permissions.OPERATE)}
	/>
{/snippet}
<DataSheet
	rows={managementChoices.map((management) => ({
		label: capitalize(management),
		key: management,
		labelId: `${management}Button`,
		content: managementToggle
	}))}
	actionLabel="Save managements"
	onaction={() => {
		setCrudData('management', undefined, undefined);
	}}
/>
<Modal showModal={crudTable === 'management'} onclose={resetCrudData}>
	{#snippet title()}{`Update ${ecosystemName}' management`}{/snippet}
	{#snippet children(closeModal)}
		<p>Are you sure you want to update {ecosystemName}' subroutines management?</p>
		<ConfirmButtons
			confirmLabel="Save managements"
			onconfirm={() => {
				crudRequest(`gaia/ecosystem/u/${ecosystemUID}/management`, 'update', ecosystemManagement);
				closeModal();
			}}
			oncancel={() => closeModal()}
		/>
	{/snippet}
</Modal>

{#if climateParameters !== undefined && (appState.currentUser.can(permissions.OPERATE) || climateParameters.length > 0)}
	<h2>Climate parameters</h2>
	{@const tableColumns = [
		{ label: 'Parameter', key: 'parameter', formatter: capitalize },
		{ label: 'Day', key: 'day', formatter: (value) => value.toFixed(1) },
		{ label: 'Night', key: 'night', formatter: (value) => value.toFixed(1) },
		{ label: 'Hysteresis', key: 'hysteresis', formatter: (value) => value.toFixed(1) },
		{ label: 'Alarm', key: 'alarm', formatter: valueOrNone },
		{
			label: 'Actuator group ↗',
			key: 'linked_actuator_group_increase',
			formatter: capitalizeOrNone
		},
		{
			label: 'Actuator group ↘',
			key: 'linked_actuator_group_decrease',
			formatter: capitalizeOrNone
		}
	]}
	{@const formFields = [
		{
			label: 'Parameter',
			key: 'parameter',
			suggestions: defaultClimateParameters,
			update: { disabled: true }
		},
		{ label: 'Day', key: 'day', type: 'number', step: '0.1' },
		{ label: 'Night', key: 'night', type: 'number', step: '0.1' },
		{
			label: 'Hysteresis',
			key: 'hysteresis',
			type: 'number',
			min: '0',
			step: '0.1',
			required: false
		},
		{
			label: 'Alarm',
			key: 'alarm',
			type: 'number',
			min: '0',
			step: '0.1',
			deserializer: noneOrValue,
			required: false
		},
		{
			label: 'Actuator group ↗',
			key: 'linked_actuator_group_increase',
			suggestions: actuatorGroupSuggestions,
			serializer: valueOrEmpty,
			deserializer: noneOrValue,
			required: false,
			create: { hint: 'Empty: default actuator group' },
			update: { hint: 'Empty: no actuator group; <DEFAULT>: default group' }
		},
		{
			label: 'Actuator group ↘',
			key: 'linked_actuator_group_decrease',
			suggestions: actuatorGroupSuggestions,
			serializer: valueOrEmpty,
			deserializer: noneOrValue,
			required: false,
			create: { hint: 'Empty: default actuator group' },
			update: { hint: 'Empty: no actuator group; <DEFAULT>: default group' }
		}
	]}
	<Table
		tableID="climateParametersTable"
		columns={tableColumns}
		data={climateParameters}
		editable={true}
		createLabel="Add a parameter"
		emptyText="No climate parameters set."
		oncrud={(payload) => {
			setCrudData('climate_parameter', payload['action'], payload['rowIndex']);
		}}
	/>
	<Modal
		showModal={crudTable === 'climate_parameter' && crudAction === 'create'}
		onclose={resetCrudData}
	>
		{#snippet title()}{'Add a new climate parameter'}{/snippet}
		{#snippet children(closeModal)}
			<Form
				data={formRows(formFields)}
				onconfirm={(payload) => {
					crudRequest(`gaia/ecosystem/u/${ecosystemUID}/climate_parameter/u`, 'create', payload);
					closeModal();
				}}
				oncancel={() => closeModal()}
			/>
		{/snippet}
	</Modal>
	<Modal
		showModal={crudTable === 'climate_parameter' && crudAction === 'update'}
		onclose={resetCrudData}
	>
		{#snippet title()}{`Update ${climateParameter['parameter']} climate parameter`}{/snippet}
		{#snippet children(closeModal)}
			<Form
				data={formRows(formFields, climateParameter)}
				onconfirm={(payload) => {
					const parameter = climateParameter['parameter'];
					crudRequest(
						`gaia/ecosystem/u/${ecosystemUID}/climate_parameter/u/${parameter}`,
						'update',
						payload
					);
					closeModal();
				}}
				oncancel={() => closeModal()}
			/>
		{/snippet}
	</Modal>
	<Modal
		showModal={crudTable === 'climate_parameter' && crudAction === 'delete'}
		onclose={resetCrudData}
	>
		{#snippet title()}{`Delete ${climateParameter['parameter']} climate parameter`}{/snippet}
		{#snippet children(closeModal)}
			<p>
				Are you sure you want to delete the {climateParameter['parameter']} climate parameter?
			</p>
			<ConfirmButtons
				confirmLabel="Delete parameter"
				cancelLabel="Keep it"
				danger
				onconfirm={() => {
					const parameter = climateParameter['parameter'];
					crudRequest(
						`gaia/ecosystem/u/${ecosystemUID}/climate_parameter/u/${parameter}`,
						'delete'
					);
					closeModal();
				}}
				oncancel={() => closeModal()}
			/>
		{/snippet}
	</Modal>
{/if}

{#if weatherEvents !== undefined && (appState.currentUser.can(permissions.OPERATE) || weatherEvents.length > 0)}
	<h2>Weather events</h2>
	{@const tableColumns = [
		{ label: 'Parameter', key: 'parameter', formatter: capitalize },
		{ label: 'Pattern', key: 'pattern' },
		{ label: 'Duration', key: 'duration', formatter: (value) => value.toFixed(1) },
		{ label: 'Level', key: 'level', formatter: (value) => value.toFixed(1) },
		{ label: 'Actuator group', key: 'linked_actuator_group', formatter: capitalizeOrNone }
	]}
	{@const formFields = [
		{
			label: 'Parameter',
			key: 'parameter',
			suggestions: weatherParameters,
			update: { disabled: true }
		},
		{ label: 'Pattern', key: 'pattern', type: 'text' },
		{ label: 'Duration', key: 'duration', type: 'number', step: '0.1' },
		{ label: 'Level', key: 'level', type: 'number', min: '0', max: '100', step: '0.1' },
		{
			label: 'Actuator group',
			key: 'linked_actuator_group',
			suggestions: actuatorGroupSuggestions,
			serializer: valueOrEmpty,
			deserializer: noneOrValue,
			required: false,
			create: { hint: 'Empty: default actuator group' },
			update: { hint: 'Empty: no actuator group; <DEFAULT>: default group' }
		}
	]}
	<Table
		tableID="weatherEventsTable"
		columns={tableColumns}
		data={weatherEvents}
		editable={true}
		createLabel="Add a weather event"
		emptyText="No weather events set."
		oncrud={(payload) => {
			setCrudData('weather_event', payload['action'], payload['rowIndex']);
		}}
	/>
	<Modal
		showModal={crudTable === 'weather_event' && crudAction === 'create'}
		onclose={resetCrudData}
	>
		{#snippet title()}{'Add a new weather event'}{/snippet}
		{#snippet children(closeModal)}
			<Form
				data={formRows(formFields)}
				onconfirm={(payload) => {
					crudRequest(`gaia/ecosystem/u/${ecosystemUID}/weather_event/u`, 'create', payload);
					closeModal();
				}}
				oncancel={() => closeModal()}
			/>
		{/snippet}
	</Modal>
	<Modal
		showModal={crudTable === 'weather_event' && crudAction === 'update'}
		onclose={resetCrudData}
	>
		{#snippet title()}{`Update ${weatherEvent['parameter']} weather event`}{/snippet}
		{#snippet children(closeModal)}
			<Form
				data={formRows(formFields, weatherEvent)}
				onconfirm={(payload) => {
					const parameter = weatherEvent['parameter'];
					crudRequest(
						`gaia/ecosystem/u/${ecosystemUID}/weather_event/u/${parameter}`,
						'update',
						payload
					);
					closeModal();
				}}
				oncancel={() => closeModal()}
			/>
		{/snippet}
	</Modal>
	<Modal
		showModal={crudTable === 'weather_event' && crudAction === 'delete'}
		onclose={resetCrudData}
	>
		{#snippet title()}{`Delete ${weatherEvent['parameter']} weather event`}{/snippet}
		{#snippet children(closeModal)}
			<p>
				Are you sure you want to delete the {weatherEvent['parameter']} weather event?
			</p>
			<ConfirmButtons
				confirmLabel="Delete weather event"
				cancelLabel="Keep it"
				danger
				onconfirm={() => {
					const parameter = weatherEvent['parameter'];
					crudRequest(`gaia/ecosystem/u/${ecosystemUID}/weather_event/u/${parameter}`, 'delete');
					closeModal();
				}}
				oncancel={() => closeModal()}
			/>
		{/snippet}
	</Modal>
{/if}

{#if hardwareObjects !== undefined && (appState.currentUser.can(permissions.OPERATE) || hardwareObjects.length > 0)}
	<h2>Hardware</h2>
	{@const tableColumns = [
		{ label: 'Name', key: 'name' },
		{ label: 'UID', key: 'uid' },
		{ label: 'Level', key: 'level', formatter: capitalize },
		{ label: 'Type', key: 'type', formatter: capitalize },
		{ label: 'Groups', key: 'groups', formatter: joinTags },
		{ label: 'Model', key: 'model' },
		{ label: 'Address', key: 'address' },
		{
			label: 'Last log entry',
			key: 'last_log',
			formatter: (value) => {
				if (!value) return '';
				const date = new Date(value);
				return formatDateTime(date);
			}
		}
	]}
	{@const formFields = [
		{ label: 'Name', key: 'name' },
		{ label: 'UID', key: 'uid', create: false, update: { disabled: true } },
		{ label: 'Level', key: 'level', selectFrom: hardwareLevels },
		{ label: 'Type', key: 'type', selectFrom: hardwareTypes, update: { disabled: true } },
		{
			label: 'Groups',
			key: 'groups',
			type: 'multi',
			suggestions: hardwareGroupSuggestions,
			addLabel: 'Add a group',
			required: false
		},
		{ label: 'Model', key: 'model', update: { disabled: true } },
		{ label: 'Address', key: 'address' }
	]}
	<Table
		tableID="hardwareTable"
		columns={tableColumns}
		data={hardwareObjects}
		editable={true}
		createLabel="Add hardware"
		emptyText="No hardware registered yet."
		oncrud={(payload) => {
			setCrudData('hardware', payload['action'], payload['rowIndex']);
		}}
	/>
	<Modal showModal={crudTable === 'hardware' && crudAction === 'create'} onclose={resetCrudData}>
		{#snippet title()}{'Add a new hardware'}{/snippet}
		{#snippet children(closeModal)}
			<Form
				data={formRows(formFields)}
				onconfirm={(payload) => {
					crudRequest(`gaia/ecosystem/u/${ecosystemUID}/hardware`, 'create', payload);
					closeModal();
				}}
				oncancel={() => closeModal()}
			/>
		{/snippet}
	</Modal>
	<Modal showModal={crudTable === 'hardware' && crudAction === 'update'} onclose={resetCrudData}>
		{#snippet title()}{`Update '${hardware['name']}' hardware`}{/snippet}
		{#snippet children(closeModal)}
			<Form
				data={formRows(formFields, hardware)}
				onconfirm={(payload) => {
					const uid = hardware['uid'];
					crudRequest(`gaia/ecosystem/u/${ecosystemUID}/hardware/u/${uid}`, 'update', payload);
					closeModal();
				}}
				oncancel={() => closeModal()}
			/>
		{/snippet}
	</Modal>
	<Modal showModal={crudTable === 'hardware' && crudAction === 'delete'} onclose={resetCrudData}>
		{#snippet title()}{`Delete '${hardware['name']}' hardware`}{/snippet}
		{#snippet children(closeModal)}
			<p>Are you sure you want to delete '{hardware['name']}' hardware ?</p>
			<ConfirmButtons
				confirmLabel="Delete hardware"
				cancelLabel="Keep it"
				danger
				onconfirm={() => {
					const uid = hardware['uid'];
					crudRequest(`gaia/ecosystem/u/${ecosystemUID}/hardware/u/${uid}`, 'delete');
					closeModal();
				}}
				oncancel={() => closeModal()}
			/>
		{/snippet}
	</Modal>
{/if}

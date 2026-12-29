import type {
	Ecosystem,
	EcosystemState,
	EcosystemActuatorState,
	EcosystemManagement,
	EcosystemNycthemeralCycle,
	EcosystemSensorRecord,
	EcosystemSensorHistoricTimedValues,
	EcosystemSensorSkeleton,
	Empty,
	Engine,
	EngineState,
	FlashMessage,
	HeaderItem,
	Server,
	ServerData,
	Service,
	SunTimes,
	User,
	Warning,
	WeatherCurrent,
	WeatherDay,
	WeatherHour,
	WikiTopic
} from '$lib/types.ts';

import { createUser } from '$lib/utils/factories.ts';
import { CONNECTION_STATUS } from '$lib/utils/consts.ts';
import { capitalize, dynamicSort } from '$lib/utils/functions.ts';

class AppState {
	contractsMismatch = $state<Record<string, boolean>>({ rest: false, socketio: false });
	currentUser = $state<User>(createUser());
	flashMessages = $state<Array<FlashMessage>>([]);
	headerItems = $state<Array<HeaderItem>>([]);
	pingServerStatus = $state<number>(CONNECTION_STATUS.CONNECTED);
	pingServerLastSeen = $state<Date>(new Date(0));
	pingServerLatency = $state<number | null>(null);

	get anyContractMismatch() {
		return this.contractsMismatch['rest'] || this.contractsMismatch['socketio'];
	}
}

export const appState = new AppState();

class GaiaState {
	// ecosystems
	ecosystems = $state<Record<string, Ecosystem>>({});
	ecosystemsActuatorsState = $state<Record<string, Record<string, EcosystemActuatorState>>>({});
	ecosystemsManagement = $state<Record<string, EcosystemManagement>>({});
	ecosystemsNycthemeralCycle = $state<Record<string, EcosystemNycthemeralCycle | Empty>>({});
	ecosystemsSensorsDataCurrent = $state<Record<string, EcosystemSensorRecord>>({});
	ecosystemsSensorsDataHistoric = $state<
		Record<string, EcosystemSensorHistoricTimedValues | Empty>
	>({});
	ecosystemsSensorsSkeleton = $state<Record<string, Array<EcosystemSensorSkeleton>>>({});
	ecosystemsState = $state<Record<string, EcosystemState>>({});
	healthData = $state<Record<string, string | null>>({});
	// engines
	engines = $state<Record<string, Engine>>({});
	enginesState = $state<Record<string, EngineState>>({});
	// warnings
	warnings = $state<Warning[]>([]);

	// derived
	get ecosystemsIds() {
		return Object.values(this.ecosystems).map((obj) => ({ uid: obj['uid'], name: obj['name'] }));
	}

	get enginesIds() {
		return Object.values(this.engines)
			.sort(dynamicSort('uid'))
			.map((obj) => ({ uid: obj['uid'], sid: obj['sid'] }));
	}
}

export const gaiaState = new GaiaState();

class InfraState {
	servers = $state<Record<string, Server>>({});
	serversCurrentData = $state<Record<string, ServerData | Empty>>({});
	serversHistoricData = $state<Record<string, Array<ServerData>>>({});

	get serversIds() {
		return Object.values(this.servers)
			.sort(dynamicSort('uid'))
			.map((obj) => ({ uid: obj['uid'], name: capitalize(obj['uid'].replace('_', ' ')) }));
	}
}

export const infraState = new InfraState();

class ServicesState {
	services = $state<Array<Service>>([]);
	suntimes = $state<Array<SunTimes>>([]);
	weatherCurrently = $state<WeatherCurrent | undefined>(undefined);
	weatherDaily = $state<Array<WeatherDay>>([]);
	weatherHourly = $state<Array<WeatherHour>>([]);
	wikiTopics = $state<Array<WikiTopic>>([]);
}

export const servicesState = new ServicesState();

// Store-related utility functions
export const getKey = function (...args: Array<string>) {
	return args.join('-');
};

export const getFreshStateData = function <T>(
	state: Record<string, T>,
	storageKey: string
): T | null {
	const now = new Date();
	if (now.getTime() - appState.pingServerLastSeen.getTime() > 60000) {
		return null;
	}
	return state[storageKey] ?? null;
};

// The readers of the current sensors data don't check its age, so records that
// are no longer updated have to be removed
export const removeStaleSensorsDataCurrent = function (): void {
	const now = Date.now();
	for (const storageKey of Object.keys(gaiaState.ecosystemsSensorsDataCurrent)) {
		const timestamp = gaiaState.ecosystemsSensorsDataCurrent[storageKey]['timestamp'];
		if (timestamp.getTime() < now - 1000 * 60 * 5) {
			delete gaiaState.ecosystemsSensorsDataCurrent[storageKey];
		}
	}
};

import axios, { type AxiosError, type AxiosRequestConfig } from 'axios';

import type {
	CrudAction,
	EcosystemActuatorState,
	EcosystemNycthemeralCycle,
	EcosystemSensorHistoricTimedValues,
	EcosystemSensorRecord,
	EcosystemSensorSkeleton,
	Empty,
	ServerData
} from '$lib/types.ts';
import {
	fetchEcosystemActuatorsState,
	fetchEcosystemNycthemeralCycleData,
	fetchSensorsCurrentData,
	fetchSensorHistoricData,
	fetchEcosystemSensorsSkeleton,
	fetchHealthLatestDataForMeasure,
	fetchServerCurrentData,
	fetchServerHistoricData,
	fetchWeatherForecast
} from '$lib/queries.ts';
import {
	type ActuatorTurnTo,
	type HardwareLevel,
	type WeatherSection,
	API_URL,
	APP_MODE,
	getAppMode
} from '$lib/utils/consts.ts';
import { createFlashMessage, createUser } from '$lib/utils/factories.ts';
import { isEmpty } from '$lib/utils/functions.ts';
import {
	connectSocketio,
	disconnectSocketio,
	startUserHeartbeat,
	stopUserHeartbeat
} from '$lib/socketio.svelte.ts';
import {
	appState,
	gaiaState,
	getFreshStateData,
	getKey,
	infraState,
	removeStaleSensorsDataCurrent,
	servicesState
} from '$lib/store.svelte.ts';

interface LogInResult {
	success: boolean;
	msg: string | null;
}

// Flash messages utility functions
const ERROR_MSG =
	'There was one or more error(s) while processing your request. Please contact the administrator.';

// Development mode reports the raw failure, so it has to survive every shape one
// can take. A request that never reached the server carries no `response` at all
// (the network is down, it timed out, it was aborted), a response can come back
// with an empty body, and FastAPI's `detail` is an array on a validation error.
// None of them can be walked blindly.
const describeError = function (error: AxiosError<string | { detail?: unknown } | null>): string {
	const data = error['response']?.['data'];
	if (data === undefined || data === null || data === '') {
		return error['message'] ?? 'The request failed before the server answered it.';
	}
	if (typeof data === 'string') {
		return data;
	}
	const detail = data['detail'];
	if (detail !== undefined) {
		return typeof detail === 'string' ? detail : JSON.stringify(detail);
	}
	return JSON.stringify(data);
};

const setFlashMsgError = function (error: AxiosError<string | { detail?: unknown } | null>) {
	const appMode = getAppMode();
	let errorMsg;
	// No title and no timeout: the toast titles itself 'Failed' and stays put
	// until it is dismissed.
	if (appMode === APP_MODE.development) {
		console.log(error);
		errorMsg = createFlashMessage(describeError(error), undefined, undefined, 'bad');
	} else {
		errorMsg = createFlashMessage(ERROR_MSG, undefined, undefined, 'bad');
	}
	appState.flashMessages.push(errorMsg);
};

export const probePath = async function (path: string): Promise<boolean> {
	return await axios
		.get(path)
		.then((response) => {
			return response.status === 200;
		})
		.catch(() => {
			return false;
		});
};

// Auth-related actions
export const extendSessionCookie = async function () {
	return axios.get(`${API_URL}/auth/extend_session`, {
		withCredentials: true
	});
};

export const logIn = async function (
	username: string,
	password: string,
	remember: boolean = false
): Promise<LogInResult> {
	return axios
		.get(`${API_URL}/auth/login`, {
			withCredentials: true,
			auth: {
				username: username,
				password: password
			},
			params: {
				remember: remember
			}
		})
		.then((response) => {
			if (response.status === 200) {
				const user = createUser(response.data.user);
				appState.currentUser = user;
				appState.flashMessages.push(createFlashMessage('You are now logged in ' + user.username));
				// Update socketio identity on the server-side
				disconnectSocketio();
				connectSocketio();
				startUserHeartbeat();
				return {
					success: true,
					msg: null
				};
			}
			// Any other return
			return {
				success: false,
				msg: ERROR_MSG
			};
		})
		.catch((error) => {
			if (error.response) {
				if (error.response.status === 401) {
					return {
						success: false,
						msg: error.response.data.detail
					};
				}
			}
			// Any other error
			return {
				success: false,
				msg: ERROR_MSG
			};
		});
};

export const logOut = function () {
	axios
		.get(`${API_URL}/auth/logout`, {
			withCredentials: true
		})
		.then((response) => {
			if (response.status === 200) {
				appState.currentUser = createUser();
				// Last user heartbeat before we update its identity
				stopUserHeartbeat();
				// Update socketio identity on the server-side
				disconnectSocketio();
				connectSocketio();
			}
		})
		.catch((error) => {
			setFlashMsgError(error);
		});
};

// Engines and Ecosystems related utility functions
const checkSensorDataRecency = function (
	sensorData: { timestamp: Date } | Empty,
	minuteModulo: number
): boolean {
	if (!isEmpty(sensorData)) {
		const timestamp = new Date(sensorData['timestamp']).getTime();
		const timeSinceLastRecordThreshold = timestamp % (minuteModulo * 60 * 1000);
		const lastRecordThreshold = timestamp - timeSinceLastRecordThreshold;
		const now = Date.now();
		return now - lastRecordThreshold <= (minuteModulo + 1) * 60 * 1000;
	} else {
		return false;
	}
};

// Ecosystems-related actions
export const syncEcosystemNycthemeralCycleData = async function (
	ecosystemUID: string
): Promise<EcosystemNycthemeralCycle | Empty> {
	const dataKey = getKey(ecosystemUID);
	const storedData = getFreshStateData(gaiaState.ecosystemsNycthemeralCycle, dataKey);
	if (storedData !== null) {
		return storedData;
	}
	const data = await fetchEcosystemNycthemeralCycleData(ecosystemUID);
	gaiaState.ecosystemsNycthemeralCycle[dataKey] = data;
	return data;
};

export const syncEcosystemActuatorsState = async function (
	ecosystemUID: string
): Promise<Record<string, EcosystemActuatorState>> {
	const dataKey = getKey(ecosystemUID);
	const storedData = getFreshStateData(gaiaState.ecosystemsActuatorsState, dataKey);
	if (storedData !== null) {
		return storedData;
	}
	const data = await fetchEcosystemActuatorsState(ecosystemUID);
	gaiaState.ecosystemsActuatorsState[dataKey] = data;
	return data;
};

// `ecosystemUID` and `measure` are only undefined when `sensorUID` is 'priming'
export const syncSensorCurrentData = async function (
	ecosystemUID: string | undefined,
	sensorUID: string,
	measure: string | undefined
): Promise<EcosystemSensorRecord | Empty | undefined> {
	const dataKey =
		sensorUID !== 'priming'
			? getKey(ecosystemUID as string, sensorUID, measure as string)
			: 'priming';
	const storedData = getFreshStateData(gaiaState.ecosystemsSensorsDataCurrent, dataKey);
	if (storedData !== null && checkSensorDataRecency(storedData, 1)) {
		return storedData;
	}
	const data = await fetchSensorsCurrentData();
	if (isEmpty(data)) {
		return {};
	}
	const accumulator: Record<string, EcosystemSensorRecord> = {};
	for (const ecosystem of data) {
		for (const sensorRecord of ecosystem['values']) {
			const storageKey = getKey(
				sensorRecord['ecosystem_uid'],
				sensorRecord['sensor_uid'],
				sensorRecord['measure']
			);
			accumulator[storageKey] = {
				timestamp: new Date(sensorRecord['timestamp']),
				value: sensorRecord['value']
			};
		}
	}
	// Special case when 'priming' the store, only its timestamp is ever read
	if (dataKey === 'priming') {
		accumulator[dataKey] = {
			timestamp: new Date(),
			value: 1
		};
	}
	// Update the store key by key, so only the readers of a changed record rerun. A
	// record already stored, or refreshed through the socket meanwhile, is left as is
	const currentData = gaiaState.ecosystemsSensorsDataCurrent;
	for (const [storageKey, record] of Object.entries(accumulator)) {
		if (!(currentData[storageKey]?.['timestamp'] >= record['timestamp'])) {
			currentData[storageKey] = record;
		}
	}
	removeStaleSensorsDataCurrent();
	return accumulator[dataKey];
};

export const syncSensorHistoricData = async function (
	ecosystemUID: string,
	sensorUID: string,
	measure: string,
	sensorLevel: HardwareLevel = 'environment'
): Promise<EcosystemSensorHistoricTimedValues | Empty> {
	const dataKey = getKey(ecosystemUID, sensorUID, measure);
	const storedData = getFreshStateData(gaiaState.ecosystemsSensorsDataHistoric, dataKey);
	if (storedData !== null && checkSensorDataRecency(storedData, 10)) {
		return storedData;
	}
	// sensorLevel in ['environment', 'plants', 'ecosystem']
	let windowLength: number;
	if (['environment', 'plants'].includes(sensorLevel)) {
		windowLength = 7;
	} else if (sensorLevel === 'ecosystem') {
		windowLength = 31;
	} else {
		throw Error;
	}
	const data = await fetchSensorHistoricData(ecosystemUID, sensorUID, measure, windowLength);
	gaiaState.ecosystemsSensorsDataHistoric[dataKey] = data;
	return data;
};

export const syncEcosystemSensorsSkeleton = async function (
	ecosystemUID: string,
	level: HardwareLevel | null = null
): Promise<Array<EcosystemSensorSkeleton>> {
	const dataKey = getKey(ecosystemUID, level ?? '');
	const storedData = getFreshStateData(gaiaState.ecosystemsSensorsSkeleton, dataKey);
	if (storedData !== null) {
		return storedData;
	}
	const data = await fetchEcosystemSensorsSkeleton(ecosystemUID, level);
	gaiaState.ecosystemsSensorsSkeleton[dataKey] = data;
	return data;
};

export const syncHealthLatestDataForMeasure = async function (
	ecosystemUID: string,
	measure: string,
	sensors: Array<{ uid: string }>
): Promise<string | null> {
	const dataKey = getKey(ecosystemUID, measure);
	const storedData = gaiaState.healthData[dataKey];
	if (storedData !== undefined) {
		return storedData;
	}
	const data = await fetchHealthLatestDataForMeasure(ecosystemUID, measure, sensors);
	gaiaState.healthData[dataKey] = data;
	return data;
};

// Weather-related actions
export const syncWeatherForecast = async function (
	include: Array<WeatherSection> = ['currently', 'hourly', 'daily']
): Promise<void> {
	let exclude: Array<WeatherSection> = ['currently', 'hourly', 'daily'];

	// TODO: check for data recency
	if (include.includes('currently') && isEmpty(servicesState.weatherCurrently)) {
		exclude = exclude.filter((element) => element !== 'currently');
	}
	if (include.includes('hourly') && servicesState.weatherHourly.length === 0) {
		exclude = exclude.filter((element) => element !== 'hourly');
	}
	if (include.includes('daily') && servicesState.weatherDaily.length === 0) {
		exclude = exclude.filter((element) => element !== 'daily');
	}

	if (exclude.length >= 3) {
		return; // Useless call, already have all the data
	}

	const data = await fetchWeatherForecast(exclude);
	if (data['currently']) {
		servicesState.weatherCurrently = data['currently'];
	}
	if (data['hourly']) {
		servicesState.weatherHourly = data['hourly'];
	}
	if (data['daily']) {
		servicesState.weatherDaily = data['daily'];
	}
};

// Server-related actions
export const syncServerCurrentData = async function (
	serverUID: string
): Promise<ServerData | Empty> {
	const dataKey = getKey(serverUID);
	const storedData = getFreshStateData(infraState.serversCurrentData, dataKey);
	if (storedData !== null) {
		return storedData;
	}
	const data = await fetchServerCurrentData(serverUID);
	infraState.serversCurrentData[dataKey] = data;
	return data;
};

export const syncServerHistoricData = async function (
	serverUID: string
): Promise<Array<ServerData>> {
	const dataKey = getKey(serverUID);
	const storedData = getFreshStateData(infraState.serversHistoricData, dataKey);
	if (storedData !== null) {
		return storedData;
	}
	const data = await fetchServerHistoricData(serverUID);
	infraState.serversHistoricData[dataKey] = data;
	return data;
};

export const updateService = async function (serviceName: string, status: boolean): Promise<void> {
	return axios(`${API_URL}/app/services/u/${serviceName}`, {
		method: 'put',
		withCredentials: true,
		data: { status: status }
	})
		.then((response) => {
			appState.flashMessages.push(createFlashMessage(response.data, null, 1500));
		})
		.catch((error) => {
			setFlashMsgError(error);
		});
};

// Requests-related actions
export const crudRequest = function (
	relRoute: string,
	action: CrudAction | 'get',
	payload: unknown = undefined
): Promise<void> {
	let method: AxiosRequestConfig['method'];
	if (action === 'create') {
		method = 'post';
	} else if (action === 'update') {
		method = 'put';
	} else if (action === 'delete') {
		method = 'delete';
	} else if (action === 'get') {
		method = 'get';
	} else {
		throw Error;
	}

	const options: AxiosRequestConfig = {
		method: method,
		withCredentials: true
	};
	if (payload !== undefined) {
		options['data'] = payload;
	}

	return axios(`${API_URL}/${relRoute}`, options)
		.then((response) => {
			appState.flashMessages.push(createFlashMessage(response.data, null, 3000));
		})
		.catch((error) => {
			setFlashMsgError(error);
		});
};

export const updateActuatorMode = function (
	ecosystemUID: string,
	actuatorGroup: string,
	mode: ActuatorTurnTo,
	countdown: number | null = null
): Promise<void> {
	const group = encodeURIComponent(actuatorGroup);
	return axios(`${API_URL}/gaia/ecosystem/u/${ecosystemUID}/turn_actuator/u/${group}`, {
		method: 'put',
		withCredentials: true,
		data: {
			mode: mode,
			countdown: countdown || 0
		}
	})
		.then((response) => {
			appState.flashMessages.push(createFlashMessage(response.data, null, 1500));
		})
		.catch((error) => {
			setFlashMsgError(error);
		});
};

import { browser } from '$app/environment';

import axios, { type RawAxiosRequestHeaders } from 'axios';

import type {
	CalendarEvent,
	CameraPictureInfo,
	Ecosystem,
	EcosystemActuatorRecords,
	EcosystemActuatorState,
	EcosystemClimateEvent,
	EcosystemManagement,
	EcosystemNycthemeralCycle,
	EcosystemSensorHistoricTimedValues,
	EcosystemSensorSkeleton,
	EcosystemSensorsCurrentData,
	EcosystemState,
	EcosystemWeatherEvent,
	Empty,
	Engine,
	EngineState,
	Hardware,
	Server,
	ServerData,
	Service,
	SunTimes,
	UserDescription,
	UserInfo,
	Warning,
	WeatherCurrent,
	WeatherDay,
	WeatherHour,
	WikiArticleContent,
	WikiArticleInfo,
	WikiPictureInfo,
	WikiTopic
} from '$lib/types.ts';
import {
	API_URL,
	CONNECTION_STATUS,
	eventLevels,
	eventVisibility,
	LOCAL_API_URL,
	SERVER_STATUS,
	type HardwareLevel,
	type ServerStatus,
	type WeatherSection
} from '$lib/utils/consts.ts';

// Type for server-side callers that forward the user's cookie
interface AuthOptions {
	headers?: RawAxiosRequestHeaders;
}

export const client = axios.create({
	baseURL: browser ? API_URL : LOCAL_API_URL
});

const assertAuthInfo = function (options: AuthOptions) {
	if (!browser && !options.headers?.Cookie) {
		throw new Error('Missing auth headers');
	}
};

// Server-related actions
export const fetchServerInfo = async function (): Promise<{
	appVersion: string | null;
	serverStatus: ServerStatus;
}> {
	return await client
		.get(`/app/version`)
		.then((response) => {
			if (response.status === 200) {
				return {
					appVersion: response.data,
					serverStatus: SERVER_STATUS.connected
				};
			}
			return {
				appVersion: null,
				serverStatus: SERVER_STATUS.unreachable
			};
		})
		.catch(() => {
			return {
				appVersion: null,
				serverStatus: SERVER_STATUS.unreachable
			};
		});
};

export const fetchServerContractsVersion = async function (): Promise<{
	gaia: number;
	rest: number;
	socketio: number;
}> {
	return await client
		.get(`/app/contracts`)
		.then((response) => {
			return response['data'];
		})
		.catch(() => {
			return {
				gaia: 0,
				rest: 0,
				socketio: 0
			};
		});
};

// Auth-related actions
export const fetchCurrentUserData = async function (
	options: AuthOptions = {}
): Promise<{ currentUserData: UserInfo | undefined }> {
	assertAuthInfo(options);
	return client
		.get(`/auth/current_user`, {
			headers: options.headers,
			withCredentials: true
		})
		.then((response) => {
			return {
				currentUserData: response.data
			};
		})
		.catch(() => {
			return {
				currentUserData: undefined
			};
		});
};

// Engines-related actions
export const fetchEngines = async function (): Promise<{
	info: Record<string, Engine>;
	states: Record<string, EngineState>;
}> {
	return client
		.get(`/gaia/engine`, {
			params: { engines_id: 'recent' }
		})
		.then((response) => {
			const data = response['data'];
			const enginesState: Record<string, EngineState> = {};
			data.forEach((element: any) => {
				// Use a date for 'registration_date'
				element['registration_date'] = new Date(element['registration_date']);

				// Transfer 'last_seen' and 'connected' to enginesState
				const engineState: EngineState = {
					last_seen: new Date(element['last_seen']),
					connected: element['connected']
						? CONNECTION_STATUS.CONNECTED
						: CONNECTION_STATUS.DISCONNECTED
				};
				delete element['last_seen'];
				delete element['connected'];
				enginesState[element['uid']] = engineState;
			});
			return {
				info: data.reduce((a: Record<string, Engine>, v: Engine) => ({ ...a, [v['uid']]: v }), {}),
				states: enginesState
			};
		})
		.catch(() => {
			return {
				info: {},
				states: {}
			};
		});
};

// Ecosystems-related actions
export const fetchEcosystems = async function (): Promise<{
	info: Record<string, Ecosystem>;
	states: Record<string, EcosystemState>;
}> {
	return client
		.get(`/gaia/ecosystem`, {
			params: { ecosystems_id: 'recent' }
		})
		.then((response) => {
			const data = response['data'];
			const ecosystemsState: Record<string, EcosystemState> = {};
			data.forEach((element: any) => {
				// Use a date for 'registration_date'
				element['registration_date'] = new Date(element['registration_date']);

				// Transfer 'last_seen' and 'connected' to ecosystemsState
				const ecosystemState: EcosystemState = {
					status: element['status'],
					last_seen: new Date(element['last_seen']),
					connected: element['connected']
						? CONNECTION_STATUS.CONNECTED
						: CONNECTION_STATUS.DISCONNECTED
				};
				delete element['status'];
				delete element['last_seen'];
				delete element['connected'];
				ecosystemsState[element['uid']] = ecosystemState;
			});
			return {
				info: data.reduce(
					(a: Record<string, Ecosystem>, v: Ecosystem) => ({ ...a, [v['uid']]: v }),
					{}
				),
				states: ecosystemsState
			};
		})
		.catch(() => {
			return {
				info: {},
				states: {}
			};
		});
};

export const fetchEcosystemsManagement = async function (): Promise<
	Record<string, EcosystemManagement>
> {
	return client
		.get(`/gaia/ecosystem/management`, {
			params: { ecosystems_id: 'recent' }
		})
		.then((response) => {
			return response.data.reduce(
				(a: Record<string, EcosystemManagement>, v: EcosystemManagement) => ({
					...a,
					[v['uid']]: v
				}),
				{}
			);
		})
		.catch(() => {
			return {};
		});
};

export const fetchEcosystemNycthemeralCycleData = async function (
	ecosystemUID: string
): Promise<EcosystemNycthemeralCycle | Empty> {
	return client
		.get(`/gaia/ecosystem/u/${ecosystemUID}/light`)
		.then((response) => {
			const data = response.data;
			delete data['ecosystem_uid'];
			return data;
		})
		.catch(() => {
			return {};
		});
};

export const fetchEcosystemClimateParameters = async function (
	ecosystemUID: string
): Promise<Array<EcosystemClimateEvent>> {
	return client
		.get(`/gaia/ecosystem/u/${ecosystemUID}/climate_parameter`)
		.then((response) => {
			return response['data']['climate_parameters'];
		})
		.catch(() => {
			return [];
		});
};

export const fetchEcosystemWeatherEvents = async function (
	ecosystemUID: string
): Promise<Array<EcosystemWeatherEvent>> {
	return client
		.get(`/gaia/ecosystem/u/${ecosystemUID}/weather_event`)
		.then((response) => {
			return response['data']['weather_events'];
		})
		.catch(() => {
			return [];
		});
};

export const fetchEcosystemActuatorsState = async function (
	ecosystemUID: string
): Promise<Record<string, EcosystemActuatorState>> {
	return client
		.get(`/gaia/ecosystem/u/${ecosystemUID}/actuators_state`)
		.then((response) => {
			const data = response.data;
			return data['actuators_state'].reduce(
				(a: Record<string, EcosystemActuatorState>, v: EcosystemActuatorState) => ({
					...a,
					[v['group']]: v
				}),
				{}
			);
		})
		.catch(() => {
			return {};
		});
};

export const fetchEcosystemActuatorRecords = async function (
	ecosystemUID: string,
	actuatorGroup: string
): Promise<EcosystemActuatorRecords | Empty> {
	const group = encodeURIComponent(actuatorGroup);
	return client
		.get(`/gaia/ecosystem/u/${ecosystemUID}/actuator_records/u/${group}`)
		.then((response) => {
			return {
				timestamp: new Date(response['data']['span'][1]),
				span: response['data']['span'],
				values: response['data']['values']
			};
		})
		.catch(() => {
			return {};
		});
};

export const fetchEcosystemHardware = async function (
	ecosystemUID: string
): Promise<Array<Hardware>> {
	return client
		.get(`/gaia/ecosystem/u/${ecosystemUID}/hardware`, {
			params: { in_config: true }
		})
		.then((response) => {
			const data = response['data'];
			data.forEach((element: any) => {
				element['last_log'] = element['last_log'] ? new Date(element['last_log']) : null;
			});
			return data;
		})
		.catch(() => {
			return [];
		});
};

export const fetchSensorsCurrentData = async function (): Promise<
	Array<EcosystemSensorsCurrentData>
> {
	return client
		.get(`/gaia/ecosystem/sensor/data/current`, {
			params: { ecosystems_id: 'recent' }
		})
		.then((response) => {
			return response['data'].map((ecosystem: EcosystemSensorsCurrentData) => ({
				...ecosystem,
				values: ecosystem['values'].map((record) => ({
					...record,
					timestamp: new Date(record['timestamp'])
				}))
			}));
		})
		.catch(() => {
			return [];
		});
};

export const fetchSensorHistoricData = async function (
	ecosystemUID: string,
	sensorUID: string,
	measure: string,
	windowLength: number | undefined = undefined
): Promise<EcosystemSensorHistoricTimedValues | Empty> {
	return client
		.get(`/gaia/ecosystem/u/${ecosystemUID}/sensor/u/${sensorUID}/data/${measure}/historic`, {
			params: { window_length: windowLength }
		})
		.then((response) => {
			return {
				timestamp: new Date(response['data']['span'][1]),
				span: response['data']['span'],
				values: response['data']['values']
			};
		})
		.catch(() => {
			return {};
		});
};

export const fetchEcosystemSensorsSkeleton = async function (
	ecosystemUID: string,
	level: HardwareLevel | null = null
): Promise<Array<EcosystemSensorSkeleton>> {
	return client
		.get(`/gaia/ecosystem/u/${ecosystemUID}/sensor/skeleton`, {
			params: { level: level }
		})
		.then((response) => {
			return response['data']['sensors_skeleton'];
		})
		.catch(() => {
			return [];
		});
};

export const fetchHealthLatestDataForMeasure = async function (
	ecosystemUID: string,
	measure: string,
	sensors: Array<{ uid: string }>
): Promise<string | null> {
	const values = await Promise.all(
		sensors.map((sensor) =>
			client
				.get(
					`/gaia/ecosystem/u/${ecosystemUID}/sensor/u/${sensor['uid']}/data/${measure}/historic`,
					{ params: { window_length: 1 } }
				)
				.then((response): number | null => {
					if (response['data']['values'].length === 0) {
						return null;
					}
					return response['data']['values'][0][1];
				})
		)
	);
	const rv = values.filter((value) => value !== null);
	if (rv.length === 0) {
		return null;
	}
	const average = (array: Array<number>) => array.reduce((a, b) => a + b) / array.length;
	return average(rv).toFixed(4);
};

export const fetchCameraPicturesInfo = async function (
	ecosystemUID: string
): Promise<Record<string, CameraPictureInfo>> {
	return client
		.get(`/gaia/ecosystem/u/${ecosystemUID}/image_info`)
		.then((response) => {
			const cameraPicturesInfo = response['data'];
			cameraPicturesInfo.forEach((info: any) => {
				info['timestamp'] = new Date(info['timestamp']);
			});
			return cameraPicturesInfo.reduce(
				(a: Record<string, CameraPictureInfo>, v: CameraPictureInfo) => ({
					...a,
					[v['camera_uid']]: v
				}),
				{}
			);
		})
		.catch(() => {
			return {};
		});
};

// Weather-related actions
export const fetchWeatherForecast = async function (exclude: Array<WeatherSection> = []): Promise<{
	currently: WeatherCurrent | undefined;
	hourly: Array<WeatherHour>;
	daily: Array<WeatherDay>;
}> {
	// let exclude = ['currently', 'hourly', 'daily'];

	const params = new URLSearchParams();
	if (exclude.length > 0) {
		for (const param of exclude) {
			params.append('exclude', param);
		}
	}

	return client
		.get(`/app/services/weather/forecast`, {
			params: params
		})
		.then((response) => {
			return {
				currently: response['data']['currently'],
				hourly: response['data']['hourly'],
				daily: response['data']['daily']
			};
		})
		.catch(() => {
			return {
				currently: undefined,
				hourly: [],
				daily: []
			};
		});
};

export const fetchSuntimes = async function (): Promise<Array<SunTimes>> {
	return client
		.get(`/app/services/weather/sun_times`)
		.then((response) => {
			const data = response['data'];
			data.forEach((element: any) => {
				const datestamp = element['datestamp'];
				Object.keys(element).forEach((key: string) => {
					if (key !== 'datestamp') {
						element[key] = new Date(`${datestamp}T${element[key]}`);
					}
				});
				element['datestamp'] = new Date(datestamp);
			});
			return data;
		})
		.catch(() => {
			return [];
		});
};

// Server-related actions
export const fetchServers = async function (
	options: AuthOptions = {}
): Promise<Record<string, Server>> {
	assertAuthInfo(options);
	return client
		.get(`/system`, {
			headers: options.headers,
			withCredentials: true
		})
		.then((response) => {
			const servers = response.data;
			servers.forEach((server: any) => {
				server['start_time'] = new Date(server['start_time']);
				server['last_seen'] = new Date(); //TODO: find another way ?
			});
			return servers.reduce(
				(a: Record<string, Server>, v: Server) => ({
					...a,
					[v['uid']]: v
				}),
				{}
			);
		})
		.catch(() => {
			return {};
		});
};

const asServerRecord = function (row: Array<unknown>, order: Array<string>): ServerData {
	const record: Record<string, any> = {};
	order.forEach((name, index) => {
		record[name] = row[index];
	});
	record['timestamp'] = new Date(record['timestamp']);
	return record as ServerData;
};

export const fetchServerCurrentData = async function (
	serverUID: string,
	options: AuthOptions = {}
): Promise<ServerData | Empty> {
	assertAuthInfo(options);
	return client
		.get(`/system/${serverUID}/data/current`, {
			headers: options.headers,
			withCredentials: true
		})
		.then((response) => {
			const rows: Array<Array<unknown>> = response['data']['values'];
			if (!rows || rows.length === 0) {
				return {};
			}
			const order = response['data']['order'];
			// The cache query behind `/data/current` returns every row still within
			// the cache's TTL, and orders none of them, so the most recent one has
			// to be picked rather than taken off the end.
			return rows
				.map((row) => asServerRecord(row, order))
				.reduce((latest, record) => (record['timestamp'] > latest['timestamp'] ? record : latest));
		})
		.catch(() => {
			return {};
		});
};

export const fetchServerHistoricData = async function (
	serverUID: string,
	options: AuthOptions = {}
): Promise<Array<ServerData>> {
	assertAuthInfo(options);
	return client
		.get(`/system/${serverUID}/data/historic`, {
			headers: options.headers,
			withCredentials: true
		})
		.then((response) => {
			const order = response['data']['order'];
			return response['data']['values'].map((row: Array<unknown>) => asServerRecord(row, order));
		})
		.catch(() => {
			return [];
		});
};

export const fetchServices = async function (): Promise<Array<Service>> {
	return client
		.get(`/app/services`)
		.then((response) => {
			return response.data;
		})
		.catch(() => {
			return [];
		});
};

export const fetchWarnings = async function (options: AuthOptions = {}): Promise<Array<Warning>> {
	assertAuthInfo(options);
	return client
		.get(`/gaia/warning`, {
			headers: options.headers,
			withCredentials: true
		})
		.then((response) => {
			const warnings = response.data;
			warnings.forEach((warning: any) => {
				warning['created_on'] = new Date(warning['created_on']);
				warning['seen_on'] = warning['seen_on'] ? new Date(warning['seen_on']) : null;
				warning['solved_on'] = warning['solved_on'] ? new Date(warning['solved_on']) : null;
				warning['level'] = eventLevels[warning['level']];
			});
			return warnings;
		})
		.catch(() => {
			return [];
		});
};

// Calendar-related actions
export const fetchCalendarEvents = async function (
	startTime: Date | string | undefined = undefined,
	endTime: Date | string | undefined = undefined,
	options: AuthOptions = {}
): Promise<Array<CalendarEvent>> {
	//assertAuthInfo(options);
	return client
		.get(`/app/services/calendar`, {
			params: {
				start_time: startTime,
				end_time: endTime,
				visibility: 'private'
			},
			headers: options.headers,
			withCredentials: true
		})
		.then((response) => {
			const events = response.data;
			events.forEach((event: any) => {
				event['start_time'] = new Date(event['start_time']);
				event['end_time'] = new Date(event['end_time']);
				event['level'] = eventLevels[event['level']];
				event['visibility'] = eventVisibility[event['visibility']];
			});
			return events;
		})
		.catch(() => {
			return [];
		});
};

// Wiki-related actions
export const fetchWikiTopics = async function (): Promise<Array<WikiTopic>> {
	return client
		.get(`/app/services/wiki/topics`)
		.then((response) => {
			return response.data;
		})
		.catch(() => {
			return [];
		});
};

export const fetchWikiArticles = async function (
	topic_slug: string
): Promise<Array<WikiArticleInfo>> {
	return client
		.get(`/app/services/wiki/topics/u/${topic_slug}/articles`)
		.then((response) => {
			return response.data;
		})
		.catch(() => {
			return [];
		});
};

// Returns `undefined` on failure, so it can't be mistaken for an empty article
export const fetchWikiArticle = async function (
	topic_slug: string,
	article_slug: string
): Promise<WikiArticleContent | undefined> {
	return client
		.get(`/app/services/wiki/topics/u/${topic_slug}/u/${article_slug}`)
		.then((response) => {
			return response.data;
		})
		.catch(() => {
			return undefined;
		});
};

export const fetchWikiPicturesInfo = async function (
	topic_slug: string,
	article_slug: string
): Promise<Array<WikiPictureInfo>> {
	return client
		.get(`/app/services/wiki/topics/u/${topic_slug}/u/${article_slug}/pictures`)
		.then((response) => {
			return response.data;
		})
		.catch(() => {
			return [];
		});
};

// User-related actions
export const fetchUserDescription = async function (
	username: string,
	options: AuthOptions = {}
): Promise<UserDescription | undefined> {
	assertAuthInfo(options);
	return client
		.get(`/user/u/${username}`, {
			headers: options.headers,
			withCredentials: true
		})
		.then((response) => {
			const data = response['data'];
			data['created_at'] = new Date(data['created_at']);
			data['confirmed_at'] = data['confirmed_at'] ? new Date(data['confirmed_at']) : null;
			data['last_seen'] = new Date(data['last_seen']);
			return data;
		})
		.catch(() => {
			return undefined;
		});
};

export const fetchUsers = async function (
	page: number,
	options: AuthOptions = {}
): Promise<Array<UserDescription>> {
	assertAuthInfo(options);
	return client
		.get(`/user`, {
			params: {
				page: page
			},
			headers: options.headers,
			withCredentials: true
		})
		.then((response) => {
			const data = response['data'];
			data.forEach((element: any) => {
				element['created_at'] = new Date(element['created_at']);
				element['confirmed_at'] = element['confirmed_at']
					? new Date(element['confirmed_at'])
					: null;
				element['last_seen'] = new Date(element['last_seen']);
			});
			return data;
		})
		.catch(() => {
			return [];
		});
};

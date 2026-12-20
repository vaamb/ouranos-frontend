import { Manager } from 'socket.io-client';

import type {
	EcosystemActuatorState,
	EcosystemManagement,
	EcosystemNycthemeralCycle,
	ServerData,
	WeatherCurrent,
	WeatherDay,
	WeatherHour
} from '$lib/types.ts';
import { APP_MODE, BACKEND_URL, getAppMode, SOCKETIO_CONTRACT } from '$lib/utils/consts.js';
import {
	appState,
	gaiaState,
	getFreshStateData,
	getKey,
	infraState,
	servicesState
} from '$lib/store.svelte.js';

// Payloads sent by the server. Dates arrive as ISO strings
interface RoomAckPayload {
	result: 'success' | 'failure';
	room: string;
	reason?: string; // Only on failure
}

interface EcosystemsHeartbeatPayload {
	engine_uid: string;
	ecosystems: Array<{ uid: string; status: boolean }>;
}

interface ServerDataPayload extends Omit<ServerData, 'timestamp'> {
	uid: string;
	timestamp: string;
}

interface ActuatorStatePayload extends EcosystemActuatorState {
	ecosystem_uid: string;
}

interface SensorDataPayload {
	ecosystem_uid: string;
	sensor_uid: string;
	measure: string;
	timestamp: string;
	value: number;
}

interface NycthemeralInfoPayload {
	uid: string;
	data: Omit<EcosystemNycthemeralCycle, 'uid' | 'name' | 'span' | 'lighting'> & {
		span: number; // gv.NycthemeralSpanMethod, 0: fixed, 2: mimic
		lighting: number; // gv.LightingMethod, 0: fixed, 1: elongate
	};
}

// Lacks the `actuators` and `recent_picture` the REST management has
interface ManagementPayload {
	uid: string;
	data: Omit<EcosystemManagement, 'uid' | 'name' | 'actuators' | 'recent_picture'> & {
		switches: boolean;
	};
}

// Socket.IO manager, connection and disconnection
const manager = new Manager(BACKEND_URL, {
	autoConnect: false,
	reconnectionDelayMax: 30000,
	transports: ['websocket', 'polling']
});

export const socketio = manager.socket('/', { auth: { socketio_contract: SOCKETIO_CONTRACT } });

export const connectSocketio = function (): void {
	socketio.connect();
};

export const disconnectSocketio = function (): void {
	socketio.disconnect();
};

// Plain bookkeeping to rejoin the rooms on reconnection, never read reactively
// eslint-disable-next-line svelte/prefer-svelte-reactivity
const joinedRooms = new Set<string>();

// Ping-related events
let latencyArray: Array<number> = [];
let pingTime: number | null = null;
let pingLoop: ReturnType<typeof setInterval> | undefined = undefined;

const pingServer = function (): void {
	pingTime = Date.now();
	socketio.emit('ping');
};

socketio.on('connect', () => {
	clearInterval(pingLoop); // Just in case
	pingLoop = setInterval(pingServer, 10000);
	for (const room of joinedRooms) {
		joinRoom(room);
	}
});

socketio.on('disconnect', () => {
	clearInterval(pingLoop);
});

socketio.on('connect_error', (error: Error & { data?: Record<string, unknown> }) => {
	if (error['data']?.['reason'] === 'incompatible_socketio_contract') {
		// server rejected the handshake because SocketIO contract versions are incompatible
		appState.contractsMismatch['socketio'] = true;
		console.error(
			`Incompatible SocketIO contract: frontend expects ${SOCKETIO_CONTRACT}, server provides ${error['data']['server_contract']}`
		);
		socketio.disconnect();
	}
});

socketio.on('pong', () => {
	const now = new Date();
	appState.pingServerLastSeen = now;
	if (pingTime === null) {
		return;
	}
	latencyArray.push(now.getTime() - pingTime);
	latencyArray = latencyArray.slice(-5);
	let sum = 0;
	for (let i = 0; i < latencyArray.length; i++) {
		sum += latencyArray[i];
	}
	appState.pingServerLatency = sum / latencyArray.length;
});

// User-related events
let userHeartbeatLoop: ReturnType<typeof setInterval> | undefined = undefined;

const userHeartbeat = function (): void {
	socketio.emit('user_heartbeat');
};

export const startUserHeartbeat = function (): void {
	userHeartbeat(); // Send a first heartbeat
	clearInterval(userHeartbeatLoop); // Just in case
	userHeartbeatLoop = setInterval(userHeartbeat, 30000);
};

export const stopUserHeartbeat = function (): void {
	userHeartbeat(); // Send a last heartbeat
	clearInterval(userHeartbeatLoop);
};

socketio.on('user_heartbeat_ack', () => {
	appState.currentUser['lastSeen'] = new Date();
});

// Rooms
export const joinRoom = function (roomName: string): void {
	socketio.emit('join_room', roomName);
	joinedRooms.add(roomName);
};

socketio.on('join_room_ack', (data: RoomAckPayload) => {
	if (data['result'] === 'failure') {
		const appMode = getAppMode();
		if (appMode === APP_MODE.development) {
			console.log(data);
		} else {
			console.log(
				'There was an issue joining the requested room. Please contact the administrator.'
			);
		}
	}
});

export const leaveRoom = function (roomName: string): void {
	socketio.emit('leave_room', roomName);
	joinedRooms.delete(roomName);
};

socketio.on('leave_room_ack', (data: RoomAckPayload) => {
	if (data['result'] === 'failure') {
		const appMode = getAppMode();
		if (appMode === APP_MODE.development) {
			console.log(data);
		} else {
			console.log(
				'There was an issue leaving the requested room. Please contact the administrator.'
			);
		}
	}
});

// Weather
socketio.on('weather_current', (data: WeatherCurrent) => {
	servicesState.weatherCurrently = data;
});

socketio.on('weather_hourly', (data: Array<WeatherHour>) => {
	servicesState.weatherHourly = data;
});

socketio.on('weather_daily', (data: Array<WeatherDay>) => {
	servicesState.weatherDaily = data;
});

// Ecosystems
socketio.on('ecosystems_heartbeat', (data: EcosystemsHeartbeatPayload) => {
	const now = new Date();
	if (gaiaState.enginesState[data['engine_uid']]) {
		gaiaState.enginesState[data['engine_uid']]['last_seen'] = now;
	}
	for (const ecosystemData of data['ecosystems']) {
		if (gaiaState.ecosystemsState[ecosystemData['uid']]) {
			gaiaState.ecosystemsState[ecosystemData['uid']] = {
				...gaiaState.ecosystemsState[ecosystemData['uid']],
				last_seen: now,
				status: ecosystemData['status']
			};
		}
	}
});

socketio.on('current_server_data', (data: ServerDataPayload) => {
	//TODO: temporary workaround, to change
	const serverUid = 'base_server';
	const dataKey = getKey(serverUid);
	if (infraState.servers[dataKey]) {
		infraState.servers[dataKey]['last_seen'] = new Date();
		infraState.serversCurrentData[dataKey] = { ...data, timestamp: new Date(data['timestamp']) };
	}
});

socketio.on('actuators_data', (data: Array<ActuatorStatePayload>) => {
	const dataByEcosystem = data.reduce(
		(acc, record) => {
			const ecosystemUid = record['ecosystem_uid'];
			if (!acc[ecosystemUid]) {
				acc[ecosystemUid] = {};
			}
			acc[ecosystemUid][record['group']] = {
				active: record['active'] || false,
				level: record['level'] ?? null,
				mode: record['mode'] || 'automatic',
				status: record['status'] || false,
				group: record['group']
			};
			return acc;
		},
		{} as Record<string, Record<string, EcosystemActuatorState>>
	);

	const currentEcosystemsActuatorData = gaiaState.ecosystemsActuatorsState;
	for (const ecosystemUid in dataByEcosystem) {
		currentEcosystemsActuatorData[ecosystemUid] = {
			...currentEcosystemsActuatorData[ecosystemUid],
			...dataByEcosystem[ecosystemUid]
		};
	}
	gaiaState.ecosystemsActuatorsState = currentEcosystemsActuatorData;
});

socketio.on('current_sensors_data', (data: Array<SensorDataPayload>) => {
	for (const sensorRecord of data) {
		const storageKey = getKey(
			sensorRecord['ecosystem_uid'],
			sensorRecord['sensor_uid'],
			sensorRecord['measure']
		);
		gaiaState.ecosystemsSensorsDataCurrent[storageKey] = {
			timestamp: new Date(sensorRecord['timestamp']),
			value: sensorRecord['value']
		};
	}
	// Remove stale data
	const now = Date.now();
	for (const storageKey of Object.keys(gaiaState.ecosystemsSensorsDataCurrent)) {
		const timestamp = gaiaState.ecosystemsSensorsDataCurrent[storageKey]['timestamp'];
		if (timestamp.getTime() < now - 1000 * 60 * 5) {
			delete gaiaState.ecosystemsSensorsDataCurrent[storageKey];
		}
	}
});

socketio.on('historic_sensors_data_update', (data: Array<SensorDataPayload>) => {
	const maxValues = 6 * 24 * 7; // one record every 10 mins for a week
	for (const sensorRecord of data) {
		const storageKey = getKey(
			sensorRecord['ecosystem_uid'],
			sensorRecord['sensor_uid'],
			sensorRecord['measure']
		);
		const currentData = getFreshStateData(gaiaState.ecosystemsSensorsDataHistoric, storageKey);
		if (currentData === null || !('values' in currentData)) {
			// No historic data, will wait for some to be loaded from api before appending new data
			continue;
		}
		const timestamp = new Date(sensorRecord['timestamp']);
		const lowerSpan = new Date(timestamp.getTime() - 1000 * 60 * 60 * 24 * 7);
		// The API sends the values' timestamps as strings too, they are left as is
		const value: [Date, number] = [
			sensorRecord['timestamp'] as unknown as Date,
			sensorRecord['value']
		];
		gaiaState.ecosystemsSensorsDataHistoric[storageKey] = {
			span: [lowerSpan, timestamp],
			timestamp: timestamp,
			values: [...currentData['values'], value].slice(-maxValues)
		};
	}
});

// The payload only holds the sending engine's ecosystems, and no `name`
socketio.on('nycthemeral_info', (data: Array<NycthemeralInfoPayload>) => {
	for (const ecosystem of data) {
		const dataKey = getKey(ecosystem['uid']);
		gaiaState.ecosystemsNycthemeralCycle[dataKey] = {
			...ecosystem['data'],
			uid: ecosystem['uid'],
			name: gaiaState.ecosystems[ecosystem['uid']]?.['name'] ?? ecosystem['uid'],
			span: ecosystem['data']['span'] ? 'mimic' : 'fixed',
			lighting: ecosystem['data']['lighting'] ? 'elongate' : 'fixed'
		};
	}
});

// The payload only holds the sending engine's ecosystems, and lacks some fields (cf.
// `ManagementPayload`), so it is merged into the REST-loaded entries
socketio.on('management', (data: Array<ManagementPayload>) => {
	for (const ecosystem of data) {
		const dataKey = getKey(ecosystem['uid']);
		gaiaState.ecosystemsManagement[dataKey] = {
			...gaiaState.ecosystemsManagement[dataKey],
			...ecosystem['data']
		};
	}
});

import {
	PUBLIC_APP_MODE,
	PUBLIC_BACKEND_URL,
	PUBLIC_LOCAL_API_URL,
	PUBLIC_REST_CONTRACT,
	PUBLIC_SOCKETIO_CONTRACT
} from '$env/static/public';

export const BACKEND_URL = PUBLIC_BACKEND_URL;
export const API_URL = BACKEND_URL + '/api';
export const STATIC_URL = BACKEND_URL + '/static';
export const LOCAL_API_URL = PUBLIC_LOCAL_API_URL;

export const REST_CONTRACT = Number(PUBLIC_REST_CONTRACT);
export const SOCKETIO_CONTRACT = Number(PUBLIC_SOCKETIO_CONTRACT);

export type ServerStatus = -1 | 0 | 1;
export const SERVER_STATUS: {
	unreachable: ServerStatus;
	unknown: ServerStatus;
	connected: ServerStatus;
} = {
	unreachable: -1,
	unknown: 0,
	connected: 1
};

export type ConnectionStatus = -1 | 0 | 1;
export const CONNECTION_STATUS: {
	DISCONNECTED: ConnectionStatus;
	RECONNECTED: ConnectionStatus;
	CONNECTED: ConnectionStatus;
} = {
	DISCONNECTED: 0,
	RECONNECTED: -1,
	CONNECTED: 1
};

export type Content = -1 | 0 | 1;
export const CONTENT: { maintenance: Content; loading: Content; display: Content } = {
	maintenance: -1,
	loading: 0,
	display: 1
};

export const permissions = {
	VIEW: 1,
	EDIT: 2,
	OPERATE: 4,
	ADMIN: 8
};

export type AppMode = 'development' | 'testing' | 'production' | 'maintenance';
export const APP_MODE: {
	development: AppMode;
	testing: AppMode;
	production: AppMode;
	maintenance: AppMode;
} = {
	development: 'development',
	testing: 'testing',
	production: 'production',
	maintenance: 'maintenance'
};

export const getAppMode = function (): AppMode {
	switch (PUBLIC_APP_MODE) {
		case 'production':
			return APP_MODE.production;
		case 'maintenance':
			return APP_MODE.maintenance;
		case 'testing':
			return APP_MODE.testing;
		case 'development':
			return APP_MODE.development;
		default:
			return APP_MODE.development;
	}
};

export const ecosystemOperationStatus = {
	on: 'on',
	off: 'off',
	disconnected: 'deco'
};

export const CONNECTION_TIMEOUT = 40; // 2 * heartbeat + 10 secs

export const MISSING: unique symbol = Symbol('MISSING');
export type Missing = typeof MISSING;

export const DEFAULT = '<DEFAULT>';
export type Default = typeof DEFAULT;

export const climateParameters = ['temperature', 'humidity', 'light'] as const;
export type ClimateParameter = (typeof climateParameters)[number];

export const weatherParameters = ['rain', 'fog', 'wind_gust'] as const;
export type WeatherParameter = (typeof weatherParameters)[number];

export const hardwareLevels = ['environment', 'plants', 'ecosystem'] as const;
export type HardwareLevel = (typeof hardwareLevels)[number];

export const actuatorTypes = [
	'light',
	'heater',
	'cooler',
	'humidifier',
	'dehumidifier',
	'fan'
] as const;
export type ActuatorType = (typeof actuatorTypes)[number];

export const actuatorModes = ['automatic', 'manual'] as const;
export type ActuatorMode = (typeof actuatorModes)[number];

export type ActuatorTurnTo = 'on' | 'off' | 'automatic';

export const hardwareTypes = ['sensor', 'camera', ...actuatorTypes] as const;
export type HardwareType = (typeof hardwareTypes)[number];

export const eventLevels = ['low', 'moderate', 'high', 'severe', 'critical'] as const;
export type EventLevel = (typeof eventLevels)[number];

export const eventVisibility = ['public', 'users', 'private'] as const;
export type EventVisibility = (typeof eventVisibility)[number];

export const serviceTypes = [
	'weather',
	'suntimes',
	'calendar',
	'wiki',
	'email',
	'logging'
] as const;
export type ServiceType = (typeof serviceTypes)[number];

export type WeatherSection = 'currently' | 'hourly' | 'daily';

export const days: ReadonlyArray<string> = [
	'Sunday',
	'Monday',
	'Tuesday',
	'Wednesday',
	'Thursday',
	'Friday',
	'Saturday'
];

export const months: ReadonlyArray<string> = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December'
];

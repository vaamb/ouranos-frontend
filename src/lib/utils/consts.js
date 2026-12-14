import {
	PUBLIC_APP_MODE,
	PUBLIC_BACKEND_URL,
	PUBLIC_LOCAL_API_URL,
	PUBLIC_REST_CONTRACT,
	PUBLIC_SOCKETIO_CONTRACT
} from '$env/static/public';

export const BACKEND_URL = PUBLIC_BACKEND_URL;
export const API_URL = BACKEND_URL + '/api';
export const STATIC_URL = BACKEND_URL + '/static'
export const LOCAL_API_URL = PUBLIC_LOCAL_API_URL;

export const REST_CONTRACT = Number(PUBLIC_REST_CONTRACT);
export const SOCKETIO_CONTRACT = Number(PUBLIC_SOCKETIO_CONTRACT);

export const SERVER_STATUS = {
	unreachable: -1,
	unknown: 0,
	connected: 1
};

export const CONNECTION_STATUS = {
	DISCONNECTED: 0,
	RECONNECTED: -1,
	CONNECTED: 1,
};

export const CONTENT = {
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

export const APP_MODE = {
	development: 'development',
	testing: 'testing',
	production: 'production',
	maintenance: 'maintenance'
};

export const getAppMode = function () {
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

export const CONNECTION_TIMEOUT = 40;  // 2 * heartbeat + 10 secs

export const MISSING = Symbol('MISSING');

export const DEFAULT = '<DEFAULT>';

export const climateParameters = ['temperature', 'humidity', 'light'];

export const weatherParameters = ['rain', 'fog', 'wind_gust'];

// TODO: migrated to .ts, add `as const` to the end, and use `type HardwareLevels = typeof actuatorTypes[number]` for `EcosystemSensorsSkeleton`
export const hardwareLevels = ['environment', 'plants', 'ecosystem'];

// TODO: migrated to .ts, add `as const` to the end, and use `type ActuatorType = typeof actuatorTypes[number]` for `ecosystemsActuatorsState`
export const actuatorTypes = ['light', 'heater', 'cooler', 'humidifier', 'dehumidifier', 'fan'];

export const hardwareTypes = ['sensor', ...actuatorTypes];

// TODO: migrated to .ts, add `as const` to the end, and use `type EventLevels = typeof eventLevels[number]` for `Warning`
export const eventLevels = ['low', 'moderate', 'high', 'severe', 'critical'];

export const eventVisibility = ['public', 'users', 'private'];

import type { EventLevel, HardwareLevel } from '$lib/utils/consts.js';

// App state
export interface UserInfo {
	id: number | null;
	username: string | null;
	firstname: string | null;
	lastname: string | null;
	permissions: number;
	is_authenticated: boolean;
	is_confirmed: boolean;
	last_seen: string;
}

export interface User {
	username: string | null;
	firstname: string | null;
	lastname: string | null;
	permissions: number;
	iat: number | null;
	isAuthenticated: boolean;
	isAnonymous: boolean;
	isConfirmed: boolean;
	lastSeen: Date | null;
	avatar: string;
	can: (perm: number) => boolean;
	flatten: () => Omit<User, 'can' | 'flatten'>;
}

export type FlashMessageTone = 'good' | 'bad';

export interface FlashMessage {
	id: number;
	message: string;
	title: string | null;
	timeOut: number | null;
	tone: FlashMessageTone;
}

export interface HeaderItem {
	id: string;
	value: string | number;
	label?: string;
	unit?: string;
	dot?: boolean;
	icon?: unknown; // a Font Awesome icon definition
	href?: string;
	tone?: 'default' | 'good' | 'warn' | 'grow';
	description?: string;
}

// Gaia state
export interface Ecosystem {
	uid: string;
	engine_uid: string;
	name: string;
	registration_date: Date;
	in_config: boolean;
	management_value: number;
}

export interface EcosystemState {
	status: boolean;
	last_seen: Date;
	connected: boolean;
}

export interface EcosystemActuatorState {
	group: string;
	active: boolean;
	mode: 'manual' | 'automatic';
	status: boolean;
	level: number | null;
}

export interface EcosystemManagement {
	uid: string;
	name: string;
	actuators: boolean;
	ecosystem_data: boolean;
	environment_data: boolean;
	plants_data: boolean;
	recent_picture: boolean;
	sensors: boolean;
	light: boolean;
	camera: boolean;
	database: boolean;
	weather: boolean;
	alarms: boolean;
	climate: boolean;
	watering: boolean;
	health: boolean;
	pictures: boolean;
}

export interface EcosystemNycthemeralCycle {
	uid: string;
	name: string;
	span: 'fixed' | 'mimic';
	lighting: 'fixed' | 'elongate';
	target: null | string;
	day: string; // '08:00:00';
	night: string; // '20:00:00';
	morning_start: string; // '08:00:00';
	morning_end: string; // '13:59:59.999000';
	evening_start: string; // '14:00:00';
	evening_end: string; // '20:00:00';
}

export interface EcosystemSensorRecord {
	timestamp: Date;
	value: number;
}

export interface EcosystemSensorHistoricTimedValues {
	timestamp: Date;
	span: [Date, Date];
	values: Array<[Date, number]>;
}

interface EcosystemSensorSkeleton {
	measure: string;
	units: Array<string>;
	sensors: Array<{
		uid: string;
		name: string;
		unit: string;
	}>;
}

export interface EcosystemSensorsSkeleton {
	uid: string;
	name: string;
	level: Array<HardwareLevel>;
	span: [Date, Date];
	sensors_skeleton: Array<EcosystemSensorSkeleton>;
}

interface EcosystemIDs {
	uid: string;
	name: string;
}

export interface Engine {
	uid: string;
	sid: string; // a stringified uuid
	registration_date: Date;
	address: string;
	ecosystems: Array<EcosystemIDs>;
}

export interface EngineState {
	last_seen: Date;
	connected: boolean;
}

export interface Warning {
	id: number;
	level: EventLevel;
	title: string;
	description: string;
	created_on: Date;
	created_by: string;
	seen_on: Date | null;
	solved_on: Date | null;
}

// Infra state
export interface Server {
	uid: string;
	hostname: string;
	start_time: Date;
	RAM_total: number;
	DISK_total: number;
}

export interface ServerData {
	timestamp: Date;
	CPU_used: number;
	CPU_temp: number | null;
	RAM_process: number;
	RAM_used: number;
	DISK_used: number;
}

// Services state
export interface Service {
	name: string;
	level: string;
	status: boolean;
}

// Every field but `datestamp` is a `Date` once `fetchSuntimes()` has converted
// it. All of the twilight points are nullable, near the poles a given day may
// simply not have them.
export interface SunTimes {
	datestamp: Date;
	astronomical_dawn: Date | null;
	nautical_dawn: Date | null;
	civil_dawn: Date | null;
	sunrise: Date | null;
	solar_noon: Date | null;
	sunset: Date | null;
	civil_dusk: Date | null;
	nautical_dusk: Date | null;
	astronomical_dusk: Date | null;
}

export interface WeatherCurrent {
	timestamp: Date;
	temperature: number;
	humidity: number;
	dew_point: number;
	wind_speed: number;
	cloud_cover: number;
	summary: string;
	icon: string;
}

export interface WeatherHour extends WeatherCurrent {
	precipitation_probability: number;
}

export interface WeatherDay extends WeatherHour {
	temperature_min: number;
	temperature_max: number;
}

export interface WikiTopic {
	name: string;
	slug: string;
	description: string;
	tags: Array<string>;
	tags_slug: Array<string>;
	path: string;
}

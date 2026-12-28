import type { FormSelectChoice } from '$lib/components/inputs/types.ts';
import type {
	ActuatorMode,
	ConnectionStatus,
	EventLevel,
	EventVisibility,
	HardwareLevel,
	HardwareType,
	ServiceType
} from '$lib/utils/consts.ts';

// An empty record for when `fetch*` functions fail their request
export type Empty = Record<string, never>;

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

type UserRole = 'user' | 'operator' | 'administrator';

export interface UserDescription {
	username: string;
	email: string;
	role_name: UserRole;
	firstname: string | null;
	lastname: string | null;
	created_at: Date;
	confirmed_at: Date | null;
	last_seen: Date;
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

// Components
// One field of a `Form`
export interface FormRow {
	label?: string;
	key: string;
	value?: unknown;
	type?: string; // 'select' if there is a `selectFrom`, 'text' by default
	serializer?: (value: any) => unknown; // Model/payload value -> input value, must be the inverse of `deserializer`
	deserializer?: (value: any) => unknown; // Input value -> payload value, `MISSING` to leave it out of the payload
	validate?: (value: any, values: Record<string, unknown>) => boolean; // Ex. (value, values) => value === values['other']
	selectFrom?: Array<FormSelectChoice | string>;
	suggestions?: readonly string[];
	required?: boolean; // true by default
	hint?: string; // Rendered under the input
	hintTone?: string; // A hint that reports on the value, not on the field. Ex. '--critical-red',
	note?: string; // Chip beside the label, says why the field is as it is. Ex. 'From invitation'
	group?: string; // Consecutive rows sharing it are laid out together
	[inputAttribute: string]: unknown; // All remaining input parameters
}

// One column of a `Table`
export interface TableColumn {
	label: string;
	key: string;
	formatter?: (value: any) => unknown; // Model/payload value -> displayed value. Display only so may be lossy, unlike a `Form` serializer
	isStatus?: boolean; // Rendered as an on/off pill, drives the row's rail
	statusLabels?: [string, string]; // If `isStatus` is `true` only, ['On', 'Off'] by default
	isLevel?: boolean; // Rendered as a severity pill, drives the row's rail
	isLink?: boolean; // A URL, rendered as an "Open →" link
}

// One row of a `Table`, keyed by `TableColumn['key']`. `any`, not `unknown`: an interface
// (`Warning`, `Hardware`...) has no index signature, so only `any` accepts it as a row
export type TableRow = Record<string, any>;

export type CrudAction = 'create' | 'update' | 'delete';

// What `Table` passes to `oncrud`. `rowIndex` is undefined for 'create'
export interface TableCrudPayload {
	action: CrudAction;
	rowIndex: number | undefined;
}

// One field of both the create and the update `Form` of an entity. Its `FormRow` keys
// are common to both forms, `create` / `update` override them for one form only.
// `value` is left out: the update form takes it from the edited record
export interface FieldSpec extends FormRow {
	value?: never;
	create?: Partial<FormRow> | false; // Create `Form` overrides, false: not in that form
	update?: Partial<FormRow> | false; // Update `Form` overrides, false: not in that form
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
	connected: ConnectionStatus;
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

export interface EcosystemClimateEvent {
	parameter: string;
	day: number;
	night: number;
	hysteresis: number;
	alarm: number | null;
	linked_actuator_group_decrease: string | null;
	linked_actuator_group_increase: string | null;
	linked_measure: string;
}

export interface EcosystemWeatherEvent {
	parameter: string;
	pattern: string;
	duration: number;
	level: number;
	linked_actuator_group: string | null;
}

export interface EcosystemActuatorRecords {
	timestamp: Date;
	span: [Date, Date];
	values: Array<[Date, boolean, ActuatorMode, boolean, number | null]>;
}

export interface EcosystemSensorRecord {
	timestamp: Date;
	value: number;
}

export interface SensorDataRecord {
	ecosystem_uid: string;
	sensor_uid: string;
	measure: string;
	timestamp: Date;
	value: number;
}

export interface EcosystemSensorsCurrentData {
	uid: string;
	name: string;
	values: Array<SensorDataRecord>;
}

export interface EcosystemSensorHistoricTimedValues {
	timestamp: Date;
	span: [Date, Date];
	values: Array<[Date, number]>;
}

export interface Hardware {
	uid: string;
	ecosystem_uid: string;
	name: string;
	active: boolean;
	address: string;
	type: HardwareType;
	level: HardwareLevel;
	groups: Array<string>;
	model: string;
	measures: Array<{ name: string; unit: string | null }>;
	plants: Array<{ uid: string; name: string }>;
	multiplexer_model: string | null;
	last_log: Date | null;
}

export interface CameraPictureInfo {
	ecosystem_uid: string;
	camera_uid: string;
	camera_name: string;
	path: string;
	dimension: [number, number];
	depth: string;
	timestamp: Date;
	other_metadata: Record<string, unknown> | null;
}

export interface EcosystemSensorSkeleton {
	measure: string;
	units: Array<string>;
	sensors: Array<{
		uid: string;
		name: string;
		unit: string;
	}>;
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
	connected: ConnectionStatus;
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
	last_seen: Date;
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
	name: ServiceType;
	level: string;
	status: boolean;
}

export interface CalendarEvent {
	id: number;
	level: EventLevel;
	visibility: EventVisibility;
	title: string;
	description: string | null;
	start_time: Date;
	end_time: Date;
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
	description: string | null;
	tags: Array<string>;
	tags_slug: Array<string>;
}

export interface WikiArticleInfo {
	topic: string;
	topic_slug: string;
	name: string;
	slug: string;
	description: string | null;
	tags: Array<string>;
	tags_slug: Array<string>;
}

export interface WikiArticleContent extends WikiArticleInfo {
	content: string;
}

export interface WikiPictureInfo {
	topic: string;
	topic_slug: string;
	article: string;
	article_slug: string;
	name: string;
	slug: string;
	description: string | null;
	tags: Array<string>;
	tags_slug: Array<string>;
	path: string;
}

// Socket.IO payloads, as sent by the server. Dates arrive as ISO strings
export interface RoomAckPayload {
	result: 'success' | 'failure';
	room: string;
	reason?: string; // Only on failure
}

export interface EcosystemsHeartbeatPayload {
	engine_uid: string;
	ecosystems: Array<{ uid: string; status: boolean }>;
}

export interface ServerDataPayload extends Omit<ServerData, 'timestamp'> {
	uid: string;
	timestamp: string;
}

export interface ActuatorStatePayload extends EcosystemActuatorState {
	ecosystem_uid: string;
}

export interface SensorDataPayload {
	ecosystem_uid: string;
	sensor_uid: string;
	measure: string;
	timestamp: string;
	value: number;
}

export interface NycthemeralInfoPayload {
	uid: string;
	data: Omit<EcosystemNycthemeralCycle, 'uid' | 'name' | 'span' | 'lighting'> & {
		span: number; // gv.NycthemeralSpanMethod, 0: fixed, 2: mimic
		lighting: number; // gv.LightingMethod, 0: fixed, 1: elongate
	};
}

// Lacks the `actuators` and `recent_picture` the REST management has
export interface ManagementPayload {
	uid: string;
	data: Omit<EcosystemManagement, 'uid' | 'name' | 'actuators' | 'recent_picture'> & {
		switches: boolean;
	};
}

import { jwtDecode, type JwtPayload } from 'jwt-decode';

import type {
	EcosystemNycthemeralCycle,
	EcosystemState,
	EngineState,
	Service
} from '$lib/types.ts';
import {
	type ActuatorType,
	actuatorTypes,
	CONNECTION_STATUS,
	days,
	ecosystemOperationStatus,
	type EventLevel,
	months,
	type ServiceType
} from '$lib/utils/consts.ts';

export class InvalidTokenError extends Error {}

const emailRegex = /^[\w-.]+@([\w-]+\.)+[\w-]{2,4}$/;
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[-+_!$&?.,])[^ ]{8,32}$/;
const usernameRegex = /^[a-zA-Z0-9_.!]{3,32}$/;

// `property` may be prefixed with '-' for a descending sort
export const dynamicSort = function <T extends object>(property: string): (a: T, b: T) => number {
	// from https://stackoverflow.com/questions/1129216/sort-array-of-objects-by-string-property-value
	let sortOrder = 1;
	if (property[0] === '-') {
		sortOrder = -1;
		property = property.substr(1);
	}
	const key = property as keyof T;
	return function (a: T, b: T): number {
		/* next line works with strings and numbers,
		 * and you may want to customize it to your needs
		 */
		const result = a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0;
		return result * sortOrder;
	};
};

export const levenshtein = function (a: string, b: string): number {
	if (a === b) return 0;
	if (!a.length) return b.length;
	if (!b.length) return a.length;

	// Keep the shorter string as columns to minimize memory
	if (a.length > b.length) [a, b] = [b, a];

	let prev = Array.from({ length: a.length + 1 }, (_, i) => i);
	let curr = new Array(a.length + 1);

	for (let j = 1; j <= b.length; j++) {
		curr[0] = j;
		for (let i = 1; i <= a.length; i++) {
			const cost = a[i - 1] === b[j - 1] ? 0 : 1;
			curr[i] = Math.min(
				prev[i] + 1, // deletion
				curr[i - 1] + 1, // insertion
				prev[i - 1] + cost // substitution
			);
		}
		[prev, curr] = [curr, prev];
	}

	return prev[a.length];
};

export const isEmpty = function (obj: object | undefined): boolean {
	if (obj === undefined) {
		return true;
	}
	return Object.keys(obj).length === 0;
};

// Arrays are compared by content, one level deep, anything else with `===`
export const isSameValue = function (a: unknown, b: unknown): boolean {
	if (Array.isArray(a) && Array.isArray(b)) {
		return a.length === b.length && a.every((value, index) => value === b[index]);
	}
	return a === b;
};

export const isObject = function (object: unknown): boolean {
	return typeof object === 'object' && object !== null;
};

export const capitalize = function (string: unknown): string {
	if (typeof string !== 'string') return '';
	// Don't capitalize if the string has capital(s) or number(s) as it could be an acronym
	if (/[A-Z0-9]/.test(string)) {
		return string;
	}
	return string.charAt(0).toUpperCase() + string.slice(1).toLowerCase();
};

export const humanize = function (string: unknown): string {
	if (typeof string !== 'string') return '';
	const words = string.replaceAll('_', ' ').trim();
	return words.charAt(0).toUpperCase() + words.slice(1);
};

// One decimal is the useful resolution for a climate reading; a value in the
// hundreds or thousands (lux, ppm) only gets noisier for it.
export const formatReading = function (value: number): string {
	return Math.abs(value) >= 100 ? value.toFixed(0) : value.toFixed(1);
};

export const sortActuatorGroups = function (
	groups: Array<ActuatorType | string>
): Array<ActuatorType | string> {
	const rank = (group: ActuatorType | string) => {
		const index = (actuatorTypes as ReadonlyArray<string>).indexOf(group);
		return index >= 0 ? index : actuatorTypes.length;
	};
	return [...groups].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
};

export const isDateObject = function (date: unknown): date is Date {
	return Object.prototype.toString.call(date) === '[object Date]';
};

export const formatTimeShort = function (date: undefined | Date): string {
	if (!date || isNaN(date.getTime())) {
		return '--:--';
	}
	return date.toLocaleTimeString([], { timeStyle: 'short', hour12: false });
};

export const formatDate = function (date: unknown): string {
	if (isDateObject(date)) {
		const day = days[date.getDay()];
		const month = months[date.getMonth()];
		return `${day} ${date.getDate()} ${month}`;
	} else {
		return '';
	}
};

export const formatDateTime = function (
	date: unknown,
	timeStyle: Intl.DateTimeFormatOptions['timeStyle'] = 'medium'
): string {
	if (isDateObject(date)) {
		return (
			date.toLocaleDateString('en-GB') +
			' ' +
			date.toLocaleTimeString([], { timeStyle: timeStyle, hour12: false })
		);
	} else {
		return '';
	}
};

export const serializeDatetime = function (value: Date): string {
	return `${value.getFullYear()}-${(value.getMonth() + 1).toString().padStart(2, '0')}-${value.getDate().toString().padStart(2, '0')}T${value.getHours().toString().padStart(2, '0')}:${value.getMinutes().toString().padStart(2, '0')}:${value.getSeconds().toString().padStart(2, '0')}`;
};

export const deserializeDatetime = function (value: string): Date {
	return new Date(value);
};

// Same unit sizes as humanize-duration's defaults (year = 365.25 d, month = year / 12)
const durationUnits: Array<[string, number]> = [
	['year', 31557600000],
	['month', 2629800000],
	['week', 604800000],
	['day', 86400000],
	['hour', 3600000],
	['minute', 60000],
	['second', 1000]
];

export const computeServerUptime = function (serverStartTime: null | Date, now: Date): string {
	if (!serverStartTime) {
		return 'Not connected';
	}
	let remaining = Math.max(now.getTime() - serverStartTime.getTime(), 0);
	const parts: Array<string> = [];
	for (const [name, unitMs] of durationUnits) {
		const value = Math.floor(remaining / unitMs);
		if (value > 0) {
			remaining -= value * unitMs;
			parts.push(`${value} ${name}${value === 1 ? '' : 's'}`);
		}
	}
	// Show at most the 2 largest non-zero units
	return parts.length > 0 ? parts.slice(0, 2).join(' and ') : '0 seconds';
};

export const isConnected = function (state: EcosystemState | EngineState): boolean {
	return state['connected'] !== CONNECTION_STATUS.DISCONNECTED;
};

export const getStatusClass = function (status: boolean): string {
	if (status) {
		return ecosystemOperationStatus.on;
	} else {
		return ecosystemOperationStatus.off;
	}
};

export const computeEcosystemStatusClass = function (ecosystemState: EcosystemState): string {
	if (isConnected(ecosystemState)) {
		return getStatusClass(ecosystemState['status']);
	} else {
		return ecosystemOperationStatus.disconnected;
	}
};

const levelColors: Record<EventLevel, string> = {
	low: '--text-dim-solid',
	moderate: '--good-green',
	high: '--transition-yellow',
	severe: '--transition-orange',
	critical: '--critical-red'
};

export const getLevelColor = function (level: EventLevel | string): string {
	return levelColors[level as EventLevel] || levelColors['low'];
};

export const strHoursToDate = function (strHour: string): Date {
	const now = new Date();
	const hour = strHour.split(':');
	now.setHours(Number(hour[0]), Number(hour[1]), Number(hour[2] ?? 0));
	return now;
};

export const computeLightingHours = function (
	ecosystemLight: EcosystemNycthemeralCycle,
	timeStyle: Intl.DateTimeFormatOptions['timeStyle'] = 'medium'
): Array<string> {
	const rv: Array<string> = [];
	if (ecosystemLight['lighting'] === 'fixed') {
		const start = strHoursToDate(ecosystemLight['morning_start']);
		const end = strHoursToDate(ecosystemLight['evening_end']);
		rv.push(
			`${
				'Lighting from ' +
				start.toLocaleTimeString([], { timeStyle: timeStyle, hour12: false }) +
				' to ' +
				end.toLocaleTimeString([], { timeStyle: timeStyle, hour12: false })
			}`
		);
	} else if (ecosystemLight['lighting'] === 'elongate') {
		for (const TOD of ['morning', 'evening'] as const) {
			const startTime = ecosystemLight[`${TOD}_start`];
			const endTime = ecosystemLight[`${TOD}_end`];
			if (startTime && endTime) {
				const start = strHoursToDate(startTime);
				const end = strHoursToDate(endTime);
				if (start < end) {
					rv.push(
						`${
							capitalize(TOD) +
							' lighting from ' +
							start.toLocaleTimeString([], { timeStyle: timeStyle, hour12: false }) +
							' to ' +
							end.toLocaleTimeString([], { timeStyle: timeStyle, hour12: false })
						}`
					);
				}
			}
		}
	}
	return rv;
};

export const serviceEnabled = function (
	services: Array<Service>,
	serviceName: ServiceType
): boolean {
	const service = services.find((object) => {
		return object['name'] === serviceName;
	});
	return service ? !!service['status'] : false;
};

export const setCookie = function (name: string, value: string, expDays: number = 90): void {
	const date = new Date();
	date.setTime(date.getTime() + expDays * 24 * 60 * 60 * 1000);
	const expires = 'expires=' + date.toUTCString();
	document.cookie = name + '=' + value + '; ' + expires + '; path=/;SameSite=Lax';
};

export const slugify = function (str: string): string {
	return str.toLowerCase().replace(' ', '_');
};

// Trimmed, without blanks nor duplicates
export const cleanList = function (texts: Array<string>): Array<string> {
	return [...new Set(texts.map((text) => text.trim()).filter(Boolean))];
};

export const joinTags = function (tags: Array<string>): string {
	return tags.join(', ');
};

export const isUsernameValid = function (username: string): boolean {
	return usernameRegex.test(username);
};

export const isEmailValid = function (email: string): boolean {
	return emailRegex.test(email);
};

export const isPasswordValid = function (password: string): boolean {
	return passwordRegex.test(password);
};

export const checkJWT = function (token: string, claims: Record<string, string> = {}): null {
	try {
		const decodedToken: Record<string, unknown> & JwtPayload = jwtDecode(token);
		// The backend omits `exp` for a token that never expires
		if (decodedToken.exp !== undefined && Date.now() >= decodedToken.exp * 1000) {
			throw new InvalidTokenError('Expired token');
		} else {
			Object.entries(claims).forEach(([key, value]) => {
				if (decodedToken[key] !== value) {
					throw new InvalidTokenError('Invalid token');
				}
			});
			return null;
		}
	} catch (error) {
		if (error instanceof InvalidTokenError) {
			throw error;
		} else {
			throw new InvalidTokenError('Invalid token');
		}
	}
};

export const isContractCompatible = function (
	frontendContract: number,
	serverContract: number
): boolean {
	return Number.isInteger(frontendContract) && serverContract >= frontendContract;
};

import { jwtDecode } from 'jwt-decode';

import { actuatorTypes, CONNECTION_STATUS, ecosystemOperationStatus } from '$lib/utils/consts.js';

export class InvalidTokenError extends Error {}

const emailRegex = /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/;
const dateRegex = /^[0-9]{2}[-\/][0-9]{2}-([0-9]{2}|[0-9]{4})$/;
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[-+_!$&?.,])[^ ]{8,32}$/;
const timeRegex = /^[0-9]{1,2}:[0-9]{2}(:[0-9]{2})?$/;
const usernameRegex = /^[a-zA-Z0-9_.!]{3,32}$/;

export const dynamicSort = function (property) {
	// from https://stackoverflow.com/questions/1129216/sort-array-of-objects-by-string-property-value
	let sortOrder = 1;
	if (property[0] === '-') {
		sortOrder = -1;
		property = property.substr(1);
	}
	return function (a, b) {
		/* next line works with strings and numbers,
		 * and you may want to customize it to your needs
		 */
		let result = a[property] < b[property] ? -1 : a[property] > b[property] ? 1 : 0;
		return result * sortOrder;
	};
};

export const isEmpty = function (obj) {
	if (obj === undefined) {
		return true;
	}
	return Object.keys(obj).length === 0;
};

export const isDate = function (date) {
	return dateRegex.test(date);
};

export const isTime = function (time) {
	return timeRegex.test(time);
};

export const isNumber = function (number) {
	return !Number.isNaN(Number(number)) && !(number === '');
};

export const isBool = function (bool) {
	return bool === 'true' || bool === 'false';
};

export const isObject = function (object) {
	return typeof object === 'object' && object !== null;
};

export const capitalize = function (string) {
	if (typeof string !== 'string') return '';
	// Don't capitalize if the string has capital(s) or number(s) as it could be an acronym
	if (/[A-Z0-9]/.test(string)) {
		return string;
	}
	return string.charAt(0).toUpperCase() + string.slice(1).toLowerCase();
};

export const humanize = function (string) {
	if (typeof string !== 'string') return '';
	const words = string.replaceAll('_', ' ').trim();
	return words.charAt(0).toUpperCase() + words.slice(1);
};

export const sortActuatorGroups = function (groups) {
	const rank = (group) => {
		const index = actuatorTypes.indexOf(group);
		return index >= 0 ? index : actuatorTypes.length;
	};
	return [...groups].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
};

export const isDateObject = function (date) {
	return Object.prototype.toString.call(date) === '[object Date]';
};

export const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const months = [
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

export const formatTimeShort = function (date) {
	if (!date || isNaN(date)) {
		return '--:--';
	}
	return date.toLocaleTimeString([], { timeStyle: 'short', hour12: false });
};

export const formatDate = function (date) {
	if (isDateObject(date)) {
		const day = days[date.getDay()];
		const month = months[date.getMonth()];
		return ''.concat(day, ' ', date.getDate(), ' ', month);
	} else {
		return '';
	}
};

export const formatDateTime = function (date, timeStyle = 'medium') {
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

export const serializeDatetime = function (value) {
	return `${value.getFullYear()}-${(value.getMonth() + 1).toString().padStart(2, '0')}-${value.getDate().toString().padStart(2, '0')}T${value.getHours().toString().padStart(2, '0')}:${value.getMinutes().toString().padStart(2, '0')}:${value.getSeconds().toString().padStart(2, '0')}`;
};

export const deserializeDatetime = function (value) {
	return new Date(value);
};

// Same unit sizes as humanize-duration's defaults (year = 365.25 d, month = year / 12)
const durationUnits = [
	['year', 31557600000],
	['month', 2629800000],
	['week', 604800000],
	['day', 86400000],
	['hour', 3600000],
	['minute', 60000],
	['second', 1000]
];

export const computeServerUptime = function (serverStartTime, now) {
	if (!serverStartTime) {
		return 'Not connected';
	}
	let remaining = Math.max(now - serverStartTime, 0);
	const parts = [];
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

export const isConnected = function (state) {
	return state['connected'] !== CONNECTION_STATUS.DISCONNECTED;
};

export const getStatusClass = function (status) {
	if (status) {
		return ecosystemOperationStatus.on;
	} else {
		return ecosystemOperationStatus.off;
	}
};

export const computeEcosystemStatusClass = function (ecosystemState) {
	if (isConnected(ecosystemState)) {
		return getStatusClass(ecosystemState['status']);
	} else {
		return ecosystemOperationStatus.disconnected;
	}
};

const levelColors = {
	low: '--text-dim-solid',
	moderate: '--good-green',
	high: '--transition-yellow',
	severe: '--transition-orange',
	critical: '--critical-red'
};

export const getLevelColor = function (level) {
	return levelColors[level] || levelColors['low'];
};

export const strHoursToDate = function (strHour) {
	const now = new Date();
	const hour = strHour.split(':');
	now.setHours(hour[0], hour[1], hour[2]);
	return now;
};

export const computeLightingHours = function (ecosystemLight, timeStyle = 'medium') {
	let rv = [];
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
		for (const TOD of ['morning', 'evening']) {
			if (ecosystemLight[TOD + '_start'] && ecosystemLight[TOD + '_end']) {
				const start = strHoursToDate(ecosystemLight[TOD + '_start']);
				const end = strHoursToDate(ecosystemLight[TOD + '_end']);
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

export const serviceEnabled = function (services, serviceName) {
	const service = services.find((object) => {
		return object['name'] === serviceName;
	});
	return service ? !!service['status'] : false;
};

export const setCookie = function (name, value, expDays = 90) {
	let date = new Date();
	date.setTime(date.getTime() + expDays * 24 * 60 * 60 * 1000);
	const expires = 'expires=' + date.toUTCString();
	document.cookie = name + '=' + value + '; ' + expires + '; path=/;SameSite=Lax';
};

export const slugify = function (str) {
	return str.toLowerCase().replace(' ', '_');
};

export const splitTags = function (tags) {
	if (tags === '') return '';
	tags = tags.split(',');
	tags.forEach((tag) => {
		tag = tag.trim();
	});
	return tags;
};

export const joinTags = function (tags) {
	return tags.join(', ');
};

export const isUsernameValid = function (username) {
	return usernameRegex.test(username);
};

export const isEmailValid = function (email) {
	return emailRegex.test(email);
};

export const isPasswordValid = function (password) {
	return passwordRegex.test(password);
};

export const checkJWT = function (token, claims = {}) {
	try {
		const decodedToken = jwtDecode(token);
		if (new Date() >= decodedToken.exp * 1000) {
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

export const isContractCompatible = function(frontendContract, serverContract) {
    return Number.isInteger(frontendContract) && serverContract >= frontendContract;
}

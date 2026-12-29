import { beforeEach, describe, expect, it, vi } from 'vitest';

import { syncSensorCurrentData } from '$lib/actions.svelte.ts';
import { fetchSensorsCurrentData } from '$lib/queries.ts';
import { appState, gaiaState } from '$lib/store.svelte.ts';

vi.mock('$lib/queries.ts');

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60 * 1000);

const respondWith = (sensorUID: string, timestamp: Date, value: number) =>
	vi.mocked(fetchSensorsCurrentData).mockResolvedValue([
		{
			uid: 'eco',
			name: 'Eco',
			values: [
				{
					ecosystem_uid: 'eco',
					sensor_uid: sensorUID,
					measure: 'light',
					timestamp: timestamp,
					value: value
				}
			]
		}
	]);

describe('syncSensorCurrentData', () => {
	beforeEach(() => {
		vi.mocked(fetchSensorsCurrentData).mockReset();
		appState.pingServerLastSeen = new Date();
		gaiaState.ecosystemsSensorsDataCurrent = {};
	});

	it('writes the fetched record and leaves the other recent ones untouched', async () => {
		gaiaState.ecosystemsSensorsDataCurrent['eco-other-light'] = {
			timestamp: minutesAgo(3),
			value: 1
		};
		const store = gaiaState.ecosystemsSensorsDataCurrent;
		const other = store['eco-other-light'];
		const timestamp = new Date();
		respondWith('sensor', timestamp, 42);

		const result = await syncSensorCurrentData('eco', 'sensor', 'light');

		expect(result).toEqual({ timestamp: timestamp, value: 42 });
		expect(gaiaState.ecosystemsSensorsDataCurrent).toBe(store);
		expect(store['eco-sensor-light']).toEqual({ timestamp: timestamp, value: 42 });
		expect(store['eco-other-light']).toBe(other);
	});

	it('removes the records that are too old', async () => {
		gaiaState.ecosystemsSensorsDataCurrent['eco-gone-light'] = {
			timestamp: minutesAgo(6),
			value: 1
		};
		respondWith('sensor', new Date(), 42);

		// Asked for a sensor that is not in the response
		expect(await syncSensorCurrentData('eco', 'gone', 'light')).toBeUndefined();
		expect(Object.keys(gaiaState.ecosystemsSensorsDataCurrent)).toEqual(['eco-sensor-light']);
	});

	it('keeps a fresher record received while the request was in flight', async () => {
		respondWith('sensor', minutesAgo(1), 1);

		const request = syncSensorCurrentData('eco', 'sensor', 'light');
		gaiaState.ecosystemsSensorsDataCurrent['eco-sensor-light'] = {
			timestamp: new Date(),
			value: 2
		};
		await request;

		expect(gaiaState.ecosystemsSensorsDataCurrent['eco-sensor-light']['value']).toBe(2);
	});

	it('fetches once when priming, then relies on the store', async () => {
		respondWith('sensor', new Date(), 42);

		const primed = await syncSensorCurrentData(undefined, 'priming', undefined);
		expect(primed).toEqual({ timestamp: expect.any(Date), value: 1 });
		await syncSensorCurrentData(undefined, 'priming', undefined);
		await syncSensorCurrentData('eco', 'sensor', 'light');

		expect(fetchSensorsCurrentData).toHaveBeenCalledTimes(1);
	});

	it('leaves the store as is when nothing could be fetched', async () => {
		vi.mocked(fetchSensorsCurrentData).mockResolvedValue([]);

		expect(await syncSensorCurrentData('eco', 'sensor', 'light')).toEqual({});
		expect(gaiaState.ecosystemsSensorsDataCurrent).toEqual({});
	});
});

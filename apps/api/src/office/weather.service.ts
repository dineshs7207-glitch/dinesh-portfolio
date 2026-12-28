import { Injectable, Logger } from '@nestjs/common';
import { AppConfig } from '../config';
import { GeoService } from '../infra/geo.service';

export interface Weather { sky: 'sunny' | 'rain' | 'storm' | 'snow'; clouds: number; degrees: number; sunrise: string; sunset: string; exact: boolean }
interface Answer { current: { weather_code: number; cloud_cover: number; temperature_2m: number }; daily: { sunrise: number[]; sunset: number[] } }

const KEPT = 10 * 60_000;

/** The weather where the owner is, from Open-Meteo (CC BY 4.0). It only learns a spot about eleven kilometers wide, and nothing is stored. */
@Injectable()
export class WeatherService {
  private readonly logger = new Logger(WeatherService.name);
  private readonly seen = new Map<string, { at: number; weather: Promise<Omit<Weather, 'exact'> | undefined> }>();

  constructor(
    private readonly geo: GeoService,
    private readonly config: AppConfig,
  ) {}

  async at(lat: number | undefined, lon: number | undefined, address: string): Promise<Weather | undefined> {
    const exact = Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat!) <= 90 && Math.abs(lon!) <= 180;
    const spot = exact ? { lat, lon } : await this.geo.find(address);
    if (spot.lat === undefined || spot.lon === undefined) return;
    const key = `${spot.lat.toFixed(1)},${spot.lon.toFixed(1)}`;
    let kept = this.seen.get(key);
    if (!kept || Date.now() - kept.at > KEPT) {
      if (this.seen.size > 50) this.seen.clear();
      kept = { at: Date.now(), weather: this.fetch(spot.lat.toFixed(1), spot.lon.toFixed(1)) };
      this.seen.set(key, kept);
    }
    const weather = await kept.weather;
    if (!weather) this.seen.delete(key);
    return weather && { ...weather, exact };
  }

  private async fetch(lat: string, lon: string) {
    try {
      const url = new URL(this.config.weatherUrl);
      url.search = new URLSearchParams({ latitude: lat, longitude: lon, current: 'weather_code,cloud_cover,temperature_2m', daily: 'sunrise,sunset', timeformat: 'unixtime', timezone: 'auto', forecast_days: '1' }).toString();
      const response = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (!response.ok) throw new Error(String(response.status));
      const { current, daily } = (await response.json()) as Answer;
      const code = current.weather_code;
      const sky: Weather['sky'] = code >= 95 ? 'storm' : (code >= 71 && code <= 77) || code === 85 || code === 86 ? 'snow' : code >= 51 ? 'rain' : 'sunny';
      const time = (seconds: number) => new Date(seconds * 1000).toISOString();
      return { sky, clouds: current.cloud_cover / 100, degrees: Math.round(current.temperature_2m), sunrise: time(daily.sunrise[0]), sunset: time(daily.sunset[0]) };
    } catch (error) {
      this.logger.warn(`No weather: ${(error as Error).message}`);
      return undefined;
    }
  }
}

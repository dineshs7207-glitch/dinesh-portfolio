import { Injectable, Logger } from '@nestjs/common';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { isIP } from 'node:net';
import { Reader } from 'mmdb-lib';

export interface Spot {
  country?: string;
  region?: string;
  city?: string;
  lat?: number;
  lon?: number;
}
interface Row {
  city?: string;
  country_code?: string;
  state1?: string;
  latitude?: number;
  longitude?: number;
}

/** Roughly where an address is, looked up in a file on this server (DB-IP City Lite, CC BY 4.0). Nothing is sent anywhere. */
@Injectable()
export class GeoService {
  private readonly logger = new Logger(GeoService.name);
  private readonly readers = new Map<4 | 6, Promise<Reader<never> | undefined>>();

  private reader(version: 4 | 6) {
    let reader = this.readers.get(version);
    if (!reader) {
      const folder = dirname(require.resolve('@ip-location-db/dbip-city-mmdb/package.json'));
      reader = readFile(join(folder, `dbip-city-ipv${version}.mmdb`)).then((file) => new Reader<never>(file)).catch((error: Error) => {
        this.logger.warn(`No places: ${error.message}`);
        return undefined;
      });
      this.readers.set(version, reader);
    }
    return reader;
  }

  async find(address: string): Promise<Spot> {
    const plain = address.replace(/^::ffff:/i, '');
    const version = isIP(plain) as 0 | 4 | 6;
    if (!version) return {};
    const row = (await this.reader(version))?.get(plain) as Row | null | undefined;
    if (!row?.country_code) return {};
    return { country: row.country_code, region: row.state1 || undefined, city: row.city?.replace(/ \(.*/, '') || undefined, lat: row.latitude, lon: row.longitude };
  }
}

const countries = new Intl.DisplayNames('en', { type: 'region' });
export const placeName = ({ city, region, country }: Spot) => {
  const name = country && countries.of(country);
  return [city ?? region, name].filter(Boolean).join(', ') || 'Unknown place';
};

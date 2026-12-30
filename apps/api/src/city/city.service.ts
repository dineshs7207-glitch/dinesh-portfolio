import { BadRequestException, Injectable } from '@nestjs/common';
import { DatabaseService } from '../infra/database.service';
import type { AdDto, OfficeDto } from './city.dto';

const MOST_OFFICES = 60;
const MOST_ADS = 6;

/** What the owner built in the city: offices, and the pictures on its screens. */
@Injectable()
export class CityService {
  constructor(private readonly db: DatabaseService) {}

  async look() {
    const [offices, ads] = await Promise.all([
      this.db.query('SELECT id, name, kind, quarter, slot FROM city_offices ORDER BY at'),
      this.db.query('SELECT id, title, line, tone FROM city_ads ORDER BY at'),
    ]);
    return { offices, ads };
  }
  async build({ id, name, kind, quarter, slot }: OfficeDto) {
    const [{ count }] = await this.db.query<{ count: number }>('SELECT count(*)::int AS count FROM city_offices WHERE id <> $1', [id]);
    if (count >= MOST_OFFICES) throw new BadRequestException(`That is ${MOST_OFFICES} offices already. Close one first.`);
    const made = await this.db.query('INSERT INTO city_offices (id, name, kind, quarter, slot) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING RETURNING id', [id, name.trim(), kind, quarter, slot]);
    if (!made.length) {
      const mine = await this.db.query('SELECT 1 FROM city_offices WHERE id = $1', [id]);
      if (!mine.length) throw new BadRequestException('Somebody builds there already. Try again.');
    }
    return this.look();
  }
  async close(id: string) {
    await this.db.query('DELETE FROM city_offices WHERE id = $1', [id]);
    return this.look();
  }
  async show({ id, title, line, tone }: AdDto) {
    const [{ count }] = await this.db.query<{ count: number }>('SELECT count(*)::int AS count FROM city_ads WHERE id <> $1', [id]);
    if (count >= MOST_ADS) throw new BadRequestException(`${MOST_ADS} at a time. Take one down first.`);
    await this.db.query('INSERT INTO city_ads (id, title, line, tone) VALUES ($1, $2, $3, $4) ON CONFLICT (id) DO NOTHING', [id, title.trim(), line.trim(), tone]);
    return this.look();
  }
  async hide(id: string) {
    await this.db.query('DELETE FROM city_ads WHERE id = $1', [id]);
    return this.look();
  }
}

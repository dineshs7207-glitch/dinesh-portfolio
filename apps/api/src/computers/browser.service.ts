import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { AppConfig } from '../config';
import { botNames } from '../office/bots';
import type { Act, Result } from './laptop.service';

/** Ziva and each of her bots have a browser of their own on the server (apps/computer). */
export const browsers = ['ziva', ...botNames] as const;
export type Who = (typeof browsers)[number];
export type Browse = Act | { act: 'ask'; text: string; deep?: boolean };
/** `found`: for a question, whether the page says something about it. */
export interface Browsed extends Result { url?: string; found?: 'yes' | 'no' | 'nothing' | 'search' }

const DO_MS = 60_000;

@Injectable()
export class BrowserService {
  private readonly logger = new Logger(BrowserService.name);
  constructor(private readonly config: AppConfig) {}

  get enabled() {
    return !!this.config.computerUrl;
  }
  private call(path: string, body?: object, signal = AbortSignal.timeout(DO_MS)) {
    if (!this.enabled) throw new NotFoundException('There is no browser here.');
    return fetch(`${this.config.computerUrl}/${path}`, { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), signal });
  }

  async state() {
    if (!this.enabled) return { enabled: false, open: [] };
    try {
      return { enabled: true, ...((await (await this.call('state', undefined, AbortSignal.timeout(3000))).json()) as { open: { who: Who; title: string; url: string }[] }) };
    } catch {
      return { enabled: true, open: [] };
    }
  }
  async do(order: Browse, who: Who, zone?: string, signal?: AbortSignal): Promise<Browsed> {
    try {
      const response = await this.call('do', { who, zone, order }, AbortSignal.any([AbortSignal.timeout(DO_MS), ...(signal ? [signal] : [])]));
      if (!response.ok) throw new Error(String(response.status));
      return (await response.json()) as Browsed;
    } catch (error) {
      if (!signal?.aborted) this.logger.warn(`No browser: ${(error as Error).message}`);
      return { ok: false, problem: 'gone' };
    }
  }
  /** The newest picture, as soon as there is one the asker has not seen. */
  async picture(who: Who, after: number, phone = false) {
    const response = await this.call(`screen?who=${who}&after=${after}${phone ? '&view=phone' : ''}`, undefined, AbortSignal.timeout(15_000)).catch(() => undefined);
    if (response?.status === 204) return;
    if (!response?.ok) throw new NotFoundException('That browser is closed.');
    return { picture: Buffer.from(await response.arrayBuffer()), count: Number(response.headers.get('x-picture')) };
  }
  async close(who: Who, wipe = false) {
    await this.call(wipe ? 'wipe' : 'close', { who }).catch(() => undefined);
  }
}

/**
 * A thin client for Trafikverket's open API, used by the raw archive.
 * It returns announcements exactly as Trafikverket sends them, with every field,
 * so the archive can be rebuilt into any shape later.
 */

const API_URL = 'https://api.trafikinfo.trafikverket.se/v2/data.json';
export const ANNOUNCEMENT_SCHEMA = '1.9';

/** A TrainAnnouncement as Trafikverket sends it. Only the fields we read are typed. */
export interface RawAnnouncement {
  ActivityId: string;
  ActivityType: 'Avgang' | 'Ankomst';
  AdvertisedTrainIdent: string;
  AdvertisedTimeAtLocation: string;
  LocationSignature: string;
  Advertised?: boolean;
  Canceled?: boolean;
  Deleted?: boolean;
  ModifiedTime?: string;
  EstimatedTimeAtLocation?: string;
  TimeAtLocation?: string;
  ScheduledDepartureDateTime?: string;
  InformationOwner?: string;
  Operator?: string;
  ProductInformation?: { Code?: string; Description?: string }[];
  Deviation?: { Code?: string; Description?: string }[];
  OperationalTransportIdentifiers?: { Company?: string; Core?: string; Variant?: string; StartDate?: string }[];
  [field: string]: unknown;
}

export interface RawStation {
  LocationSignature: string;
  AdvertisedLocationName: string;
  [field: string]: unknown;
}

export interface QueryResult<T> {
  items: T[];
  lastChangeId?: string;
}

/** Trafikverket refused to send everything the query matched. Ask for less, e.g. a shorter window. */
export class ResponseTooLargeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ResponseTooLargeError';
  }
}

function escapeXml(value: string): string {
  return value.replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function changesQuery(changeId: string | undefined): string {
  // With no change id yet, start from "now" instead of pulling three days of history:
  // changeid 0 plus a short ModifiedTime window returns a fresh change id cheaply.
  if (!changeId) {
    return (
      `<QUERY objecttype="TrainAnnouncement" schemaversion="${ANNOUNCEMENT_SCHEMA}" changeid="0">` +
      '<FILTER><GT name="ModifiedTime" value="$dateadd(-0.00:10:00)" /></FILTER></QUERY>'
    );
  }
  return `<QUERY objecttype="TrainAnnouncement" schemaversion="${ANNOUNCEMENT_SCHEMA}" changeid="${escapeXml(changeId)}" />`;
}

/** Every announcement whose advertised time is in [from, to), local Swedish time ("2026-11-27T03:00:00"). */
export function windowQuery(from: string, to: string): string {
  return (
    `<QUERY objecttype="TrainAnnouncement" schemaversion="${ANNOUNCEMENT_SCHEMA}">` +
    '<FILTER><AND>' +
    `<GTE name="AdvertisedTimeAtLocation" value="${escapeXml(from)}" />` +
    `<LT name="AdvertisedTimeAtLocation" value="${escapeXml(to)}" />` +
    '</AND></FILTER></QUERY>'
  );
}

/** Announcements at the given stations with advertised time in [from, to), local time. */
export function stationsWindowQuery(signatures: string[], from: string, to: string): string {
  return (
    `<QUERY objecttype="TrainAnnouncement" schemaversion="${ANNOUNCEMENT_SCHEMA}">` +
    '<FILTER><AND>' +
    `<IN name="LocationSignature" value="${signatures.map(escapeXml).join(',')}" />` +
    `<GTE name="AdvertisedTimeAtLocation" value="${escapeXml(from)}" />` +
    `<LT name="AdvertisedTimeAtLocation" value="${escapeXml(to)}" />` +
    '</AND></FILTER></QUERY>'
  );
}

export function stationsQuery(): string {
  return '<QUERY objecttype="TrainStation" schemaversion="1.4" />';
}

export class TrafikverketClient {
  constructor(
    private readonly apiKey: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async query<T>(queryXml: string, objectType: string): Promise<QueryResult<T>> {
    const body = `<REQUEST><LOGIN authenticationkey="${escapeXml(this.apiKey)}" />${queryXml}</REQUEST>`;
    const response = await this.fetchImpl(API_URL, {
      method: 'POST',
      headers: { 'content-type': 'text/xml' },
      body,
    });
    if (!response.ok) {
      throw new Error(`Trafikverket answered ${response.status}: ${(await response.text()).slice(0, 300)}`);
    }
    const data = (await response.json()) as {
      RESPONSE?: { RESULT?: Record<string, unknown>[] };
    };
    const result = data.RESPONSE?.RESULT?.[0] ?? {};
    const error = result.ERROR as { MESSAGE?: string } | undefined;
    if (error) {
      const message = `Trafikverket error: ${error.MESSAGE ?? 'unknown'}`;
      if (/maximum response size/i.test(error.MESSAGE ?? '')) throw new ResponseTooLargeError(message);
      throw new Error(message);
    }
    const info = result.INFO as { LASTCHANGEID?: string } | undefined;
    return { items: (result[objectType] as T[] | undefined) ?? [], lastChangeId: info?.LASTCHANGEID };
  }

  changes(changeId: string | undefined) {
    return this.query<RawAnnouncement>(changesQuery(changeId), 'TrainAnnouncement');
  }

  window(from: string, to: string) {
    return this.query<RawAnnouncement>(windowQuery(from, to), 'TrainAnnouncement');
  }

  atStations(signatures: string[], from: string, to: string) {
    return this.query<RawAnnouncement>(stationsWindowQuery(signatures, from, to), 'TrainAnnouncement');
  }

  stations() {
    return this.query<RawStation>(stationsQuery(), 'TrainStation');
  }
}

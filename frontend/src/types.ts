export type Status =
  | 'Boarding'
  | 'Loading cargo'
  | 'On time'
  | 'PCG gale hold'
  | 'Suspended'
  | 'Departed';

export type Trip = {
  id: string;
  operator: string;
  vessel: string;
  destination: string;
  time: string;
  duration: string;
  type: string;
  fare: number;
  gate: string;
  status: Status;
  delay: number;
  updated: string;
  source?: string;
  notes?: string;
};

export type AdvisoryCategory = 'Coast Guard' | 'DOTr / MARINA' | 'Operator Notice';
export type AdvisorySeverity = 'high' | 'medium' | 'info';

export type Advisory = {
  id: string;
  title: string;
  summary: string;
  category: AdvisoryCategory | string;
  severity: AdvisorySeverity | string;
  affectedDestinations: string[];
  affectedOperators: string[];
  source: string;
  sourceUrl?: string;
  timestamp: string;
};

export type PortalKind =
  | 'Operator website'
  | 'Walk-in office'
  | 'Third-party portal'
  | 'Information only';

export type Portal = {
  id?: string;
  name: string;
  mark: string;
  kind: PortalKind;
  operators: string[];
  url: string;
  domain: string;
  color: string;
  note: string;
  verified?: boolean;
  address?: string;
};

export type ReportModerationStatus = 'pending' | 'verified' | 'dismissed';

export type CommunityReport = {
  id: string;
  tripId: string;
  reporterRole: string;
  observedStatus: Status;
  delay: number;
  note: string;
  confirmations: number;
  status: ReportModerationStatus;
  createdAt: string;
  tripLabel?: string;
};

export type HubMeta = {
  lastSynced: string;
};

export type WeatherData = {
  available: boolean;
  location?: string;
  temperatureC?: number;
  windSpeedKmh?: number;
  windGustsKmh?: number;
  weatherCode?: number;
  conditionLabel?: string;
  waveHeightM?: number;
  wavePeriodS?: number;
  seaStateLabel?: string;
  observedAt?: string;
  source: string;
  error?: string;
};

export type BootstrapResponse = {
  trips: Trip[];
  advisories: Advisory[];
  portals: Portal[];
  reports: CommunityReport[];
  meta: HubMeta;
  weather?: WeatherData;
};

export type Page =
  | 'Schedules'
  | 'Where to book'
  | 'Travel guide'
  | 'Advisories'
  | 'Trip details';

export type Language = 'en' | 'cbk' | 'fil';

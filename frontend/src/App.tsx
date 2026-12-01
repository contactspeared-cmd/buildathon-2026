import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Anchor,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Info,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Ship,
  SlidersHorizontal,
  ThumbsUp,
  Ticket,
  Waves,
  X,
} from 'lucide-react';
import {
  fetchBootstrap,
  fetchWeather,
  patchReport,
  patchTrip,
  postAdvisory,
  postReport,
  postReset,
} from './api/client';
import { UpdatePage } from './components/UpdatePage';
import {
  AlternativesPanel,
  Badge,
  BookingModal,
  BookingOptions,
  Brand,
  WeatherCard,
  WeatherStrip,
  button,
  field,
  isDisrupted,
  panel,
  sortPortalsOfficialFirst,
} from './components/ui';
import { fallbackBootstrap } from './data/fallback';
import { copy } from './i18n';
import type {
  Advisory,
  CommunityReport,
  HubMeta,
  Language,
  Page,
  Portal,
  Status,
  Trip,
  WeatherData,
} from './types';

export default function App() {
  const [page, setPage] = useState<Page>('Schedules');
  const [lang, setLang] = useState<Language>('en');
  const [destination, setDestination] = useState('All destinations');
  const [operator, setOperator] = useState('All operators');
  const [vessel, setVessel] = useState('All vessels');
  const [tripQuery, setTripQuery] = useState('');
  const [sort, setSort] = useState('Earliest departure');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState('VP101');
  const [portalQuery, setPortalQuery] = useState('');
  const [portalKind, setPortalKind] = useState('All channels');
  const [expandedPortalId, setExpandedPortalId] = useState<string | null>(null);
  const [advisoryCategory, setAdvisoryCategory] = useState('All');
  const [toast, setToast] = useState('');
  const [online, setOnline] = useState(navigator.onLine);

  // Live API + resilient fallback state
  const [trips, setTrips] = useState<Trip[]>(fallbackBootstrap.trips);
  const [advisories, setAdvisories] = useState<Advisory[]>(fallbackBootstrap.advisories);
  const [portals, setPortals] = useState<Portal[]>(fallbackBootstrap.portals);
  const [reports, setReports] = useState<CommunityReport[]>(fallbackBootstrap.reports);
  const [meta, setMeta] = useState<HubMeta>(fallbackBootstrap.meta);
  const [weather, setWeather] = useState<WeatherData | undefined>(undefined);
  const [syncing, setSyncing] = useState(false);

  const t = copy[lang];

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? '' : prev));
    }, 6000);
  }, []);

  const syncFromApi = useCallback(async (showFeedback = false) => {
    setSyncing(true);
    try {
      const data = await fetchBootstrap();
      if (data.trips.length) setTrips(data.trips);
      if (data.advisories.length) setAdvisories(data.advisories);
      if (data.portals.length) setPortals(data.portals);
      setReports(data.reports);
      setMeta(data.meta);
      if (data.weather) {
        setWeather(data.weather);
      } else {
        fetchWeather().then(setWeather).catch(() => {});
      }
      if (showFeedback) notify('Synced latest ferry & weather data.');
    } catch {
      if (showFeedback) {
        notify('Server is waking up or unreachable — showing cached data.');
      }
    } finally {
      setSyncing(false);
    }
  }, [notify]);

  useEffect(() => {
    void syncFromApi(false);
  }, [syncFromApi]);

  useEffect(() => {
    const connection = () => setOnline(navigator.onLine);
    window.addEventListener('online', connection);
    window.addEventListener('offline', connection);
    return () => {
      window.removeEventListener('online', connection);
      window.removeEventListener('offline', connection);
    };
  }, []);

  const go = (next: Page) => {
    setPage(next);
    setBookingId(null);
    window.scrollTo(0, 0);
  };

  const selected = trips.find((tr) => tr.id === selectedId) || trips[0];

  const destinations = useMemo(() => {
    const base = ['Isabela', 'Lamitan', 'Jolo', 'Bongao', 'Olutanga'];
    const dynamic = Array.from(new Set(trips.map((tr) => tr.destination)));
    const merged = Array.from(new Set([...base, ...dynamic]));
    return ['All destinations', ...merged];
  }, [trips]);

  const filtered = useMemo(() => {
    const q = tripQuery.trim().toLowerCase();
    return trips
      .filter(
        (tr) =>
          (destination === 'All destinations' || destination === tr.destination) &&
          (operator === 'All operators' || operator === tr.operator) &&
          (vessel === 'All vessels' || vessel === tr.type) &&
          (!q ||
            `${tr.operator} ${tr.vessel} ${tr.destination} ${tr.gate}`
              .toLowerCase()
              .includes(q)),
      )
      .sort((a, b) =>
        sort === 'Lowest fare' ? a.fare - b.fare : a.time.localeCompare(b.time),
      );
  }, [trips, destination, operator, vessel, tripQuery, sort]);

  const disruptedDestinationsInView = useMemo(() => {
    if (destination !== 'All destinations') {
      const hasDisrupted = filtered.some((tr) => isDisrupted(tr.status));
      return hasDisrupted ? [destination] : [];
    }
    return [];
  }, [destination, filtered]);

  const visiblePortals = useMemo(() => {
    const sorted = sortPortalsOfficialFirst(portals);
    return sorted.filter(
      (p) =>
        (portalKind === 'All channels' || p.kind === portalKind) &&
        `${p.name} ${p.operators.join(' ')} ${p.domain}`
          .toLowerCase()
          .includes(portalQuery.toLowerCase()),
    );
  }, [portals, portalKind, portalQuery]);

  const visibleAdvisories = useMemo(() => {
    if (advisoryCategory === 'All') return advisories;
    return advisories.filter((a) => a.category === advisoryCategory);
  }, [advisories, advisoryCategory]);

  const tripReports = useMemo(() => {
    return reports.filter(
      (r) => r.status !== 'dismissed' && r.tripId === selected.id,
    );
  }, [reports, selected.id]);

  const topAdvisory = advisories[0];

  const resetFilters = () => {
    setDestination('All destinations');
    setOperator('All operators');
    setVessel('All vessels');
    setTripQuery('');
  };

  const openDetail = (trip: Trip) => {
    setSelectedId(trip.id);
    go('Trip details');
  };

  async function handleSubmitReport(payload: {
    tripId: string;
    reporterRole: string;
    observedStatus: Status;
    delay: number;
    note: string;
    applyToBoard: boolean;
  }) {
    const targetTrip = trips.find((tr) => tr.id === payload.tripId);
    try {
      const res = await postReport(payload);
      setReports((prev) => [res.report, ...prev]);
      if (res.trip) {
        setTrips((prev) => prev.map((tr) => (tr.id === res.trip!.id ? res.trip! : tr)));
      }
      notify('Community sighting posted.');
    } catch {
      const localReport: CommunityReport = {
        id: `REP-${Date.now()}`,
        tripId: payload.tripId,
        reporterRole: payload.reporterRole,
        observedStatus: payload.observedStatus,
        delay: payload.delay,
        note: payload.note,
        confirmations: 1,
        status: 'pending',
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        tripLabel: targetTrip
          ? `${targetTrip.time} · ${targetTrip.operator} → ${targetTrip.destination}`
          : payload.tripId,
      };
      setReports((prev) => [localReport, ...prev]);
      if (payload.applyToBoard) {
        setTrips((prev) =>
          prev.map((tr) =>
            tr.id === payload.tripId
              ? {
                  ...tr,
                  status: payload.observedStatus,
                  delay: payload.delay,
                  updated: 'Just now (local)',
                }
              : tr,
          ),
        );
      }
      notify('Saved locally (Live API offline).');
    }
  }

  async function handleModerateReport(
    id: string,
    action: 'confirm' | 'verify' | 'dismiss',
  ) {
    try {
      const res = await patchReport(id, action);
      setReports((prev) => prev.map((r) => (r.id === id ? res.report : r)));
      notify(
        action === 'confirm'
          ? 'Sighting confirmed (+1).'
          : `Report marked as ${res.report.status}.`,
      );
    } catch {
      setReports((prev) =>
        prev.map((r) => {
          if (r.id !== id) return r;
          if (action === 'confirm') return { ...r, confirmations: r.confirmations + 1 };
          if (action === 'verify') return { ...r, status: 'verified' };
          return { ...r, status: 'dismissed' };
        }),
      );
      notify('Updated sighting locally (Live API offline).');
    }
  }

  async function handleStaffUpdateTrip(
    id: string,
    payload: {
      status: Status;
      delay: number;
      gate: string;
      notes: string;
      staffPin: string;
    },
  ) {
    try {
      const res = await patchTrip(id, payload);
      setTrips((prev) => prev.map((tr) => (tr.id === id ? res.trip : tr)));
      notify(`Updated ${res.trip.operator} (${res.trip.id}).`);
      go('Schedules');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Update failed';
      if (msg.toLowerCase().includes('pin')) {
        notify('Invalid Staff PIN. Use ZAMBO2026 for demo staff updates.');
        return;
      }
      if (payload.staffPin !== 'ZAMBO2026') {
        notify('Invalid Staff PIN. Use ZAMBO2026 for demo staff updates.');
        return;
      }
      setTrips((prev) =>
        prev.map((tr) =>
          tr.id === id
            ? {
                ...tr,
                status: payload.status,
                delay: payload.delay,
                gate: payload.gate,
                notes: payload.notes || tr.notes,
                updated: 'Just now (local)',
              }
            : tr,
        ),
      );
      notify('Trip updated locally (Live API unreachable).');
      go('Schedules');
    }
  }

  async function handleStaffPostAdvisory(payload: {
    title: string;
    summary: string;
    category: string;
    severity: string;
    affectedDestinations: string[];
    affectedOperators: string[];
    source: string;
    sourceUrl?: string;
    staffPin: string;
  }) {
    try {
      const res = await postAdvisory(payload);
      setAdvisories((prev) => [res.advisory, ...prev]);
      notify('Advisory published.');
      go('Advisories');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Publish failed';
      if (msg.toLowerCase().includes('pin') || payload.staffPin !== 'ZAMBO2026') {
        notify('Invalid Staff PIN. Use ZAMBO2026 for demo staff updates.');
        return;
      }
      const localAdv: Advisory = {
        id: `ADV-${Date.now()}`,
        ...payload,
        timestamp: 'Just now (local)',
      };
      setAdvisories((prev) => [localAdv, ...prev]);
      notify('Advisory added locally (Live API unreachable).');
      go('Advisories');
    }
  }

  async function handleResetBoard() {
    try {
      const data = await postReset();
      setTrips(data.trips.length ? data.trips : fallbackBootstrap.trips);
      setAdvisories(
        data.advisories.length ? data.advisories : fallbackBootstrap.advisories,
      );
      setPortals(data.portals.length ? data.portals : fallbackBootstrap.portals);
      setReports(data.reports);
      setMeta(data.meta);
      if (data.weather) {
        setWeather(data.weather);
      } else {
        fetchWeather().then(setWeather).catch(() => {});
      }
      notify('Board reset to baseline seed.');
    } catch {
      setTrips(fallbackBootstrap.trips);
      setAdvisories(fallbackBootstrap.advisories);
      setPortals(fallbackBootstrap.portals);
      setReports(fallbackBootstrap.reports);
      setMeta(fallbackBootstrap.meta);
      notify('Demo board restored from cached baseline.');
    }
  }

  function Meta({ trip }: { trip?: Trip }) {
    return (
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 border-t border-slate-100 pt-2.5 text-xs leading-5 text-slate-600">
        <p>
          Source: {trip ? trip.source || 'Port of Zamboanga timetable' : 'VintaPort Brief, 01 Dec 2026'}
          <br />
          Last verified: {trip ? trip.updated : meta.lastSynced}
        </p>
        <button
          type="button"
          className="min-h-11 font-medium text-[#35644d] underline underline-offset-4"
          onClick={() => {
            if (trip) setSelectedId(trip.id);
            go('Update');
          }}
        >
          Report outdated info
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f7f8f4] font-sans text-[#293e35] [&_button]:cursor-pointer [&_button]:focus-visible:ring-2 [&_button]:focus-visible:ring-teal-700">
      <div className="border-b border-[#ece4d3] bg-[#faf4e7] px-5 py-2 text-center text-xs leading-5 text-[#765b32]">
        <strong>VintaPort Hub:</strong> {t.prototypeBanner}
      </div>

      <header className="border-b border-[#e2e7df] bg-white">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-5 py-3.5 lg:px-8">
          <button aria-label="VintaPort schedules home" onClick={() => go('Schedules')}>
            <Brand />
          </button>

          <nav aria-label="Main navigation" className="hidden items-center gap-6 md:flex">
            {(
              [
                ['Schedules', t.navSchedules],
                ['Where to book', t.navBook],
                ['Advisories', t.navAdvisories],
                ['Travel guide', t.navGuide],
                ['Update', t.navUpdate],
              ] as [Page, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                aria-current={page === key ? 'page' : undefined}
                onClick={() => go(key)}
                className={`min-h-11 text-sm transition ${
                  page === key
                    ? 'font-bold text-[#365f46]'
                    : 'text-slate-600 hover:text-[#254b40]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void syncFromApi(true)}
              aria-label="Refresh hub data"
              title="Refresh ferry & weather data"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#e0e7e4] bg-[#fafbf8] text-[#293e35] hover:bg-[#eff3ea]"
            >
              <RefreshCw
                className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>

            <div
              className="inline-flex items-center rounded-lg border border-[#e0e7e4] bg-[#fafbf8] p-0.5 text-[11px] font-semibold"
              role="group"
              aria-label="Language selector"
            >
              {(
                [
                  ['en', 'EN'],
                  ['cbk', 'CBK'],
                  ['fil', 'FIL'],
                ] as [Language, string][]
              ).map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`rounded-md px-2 py-1 transition ${
                    lang === code
                      ? 'bg-[#386751] text-white'
                      : 'text-slate-600 hover:text-[#254b40]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {!online && (
        <div
          role="status"
          className="bg-amber-100 px-5 py-3 text-center text-sm text-amber-950"
        >
          Offline · Showing cached VintaPort data. Reconnect to sync live Coast Guard & pier
          updates.
        </div>
      )}

      <main className="mx-auto max-w-[1200px] px-5 pb-28 pt-9 lg:px-8 lg:pb-12">
        {page === 'Schedules' && (
          <>
            <section className="mb-7 flex flex-wrap items-end justify-between gap-5">
              <div>
                <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[.16em] text-[#64765c]">
                  <Anchor className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.heroEyebrow}
                </p>
                <h1 className="text-[34px] font-bold leading-tight tracking-[-1.2px] text-[#254b40] md:text-[42px]">
                  {t.heroTitle}
                </h1>
                <p className="mt-3 max-w-xl text-base leading-7 text-slate-600">
                  {t.heroSubtitle}
                </p>
              </div>
              <div className="rounded-xl border border-[#e2e7df] bg-white px-4 py-3">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-[#254b40]">
                  <Clock className="h-4 w-4 text-[#568268]" aria-hidden="true" />
                  Tue, 01 Dec 2026
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Synced: {meta.lastSynced} · PHT
                </p>
              </div>
            </section>

            <section aria-label="Find a ferry" className={`${panel} mb-5 p-4 md:p-5`}>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-sm font-semibold text-[#254b40]">
                  <MapPin className="h-4 w-4 text-[#568268]" aria-hidden="true" />
                  {t.departingFrom}
                </p>
                <button
                  aria-expanded={filtersOpen}
                  aria-controls="extra-filters"
                  onClick={() => setFiltersOpen(!filtersOpen)}
                  className={`${button} !py-1 text-slate-600`}
                >
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  Filters
                  {(operator !== 'All operators' ||
                    vessel !== 'All vessels' ||
                    tripQuery.trim() !== '') &&
                    ' · active'}
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {destinations.map((d) => (
                  <button
                    key={d}
                    aria-pressed={destination === d}
                    onClick={() => {
                      setDestination(d);
                      setBookingId(null);
                    }}
                    className={`${button} !px-4 ${
                      destination === d
                        ? 'bg-[#386751] text-white'
                        : 'border border-[#e0e6dc] bg-[#fafbf8] text-slate-600 hover:bg-[#eff3ea]'
                    }`}
                  >
                    {d === 'All destinations' ? t.allDestinations : d}
                  </button>
                ))}
              </div>

              {filtersOpen && (
                <div
                  id="extra-filters"
                  className="mt-5 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-4"
                >
                  <label className="text-sm font-medium">
                    Search operator or vessel
                    <div className="relative mt-2">
                      <Search
                        className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={tripQuery}
                        onChange={(e) => setTripQuery(e.target.value)}
                        placeholder="e.g. Weesam, FastCat, Gate 04"
                        className={`${field} pl-9`}
                      />
                    </div>
                  </label>
                  <label className="text-sm font-medium">
                    Operator
                    <select
                      value={operator}
                      onChange={(e) => setOperator(e.target.value)}
                      className={`${field} mt-2`}
                    >
                      <option>All operators</option>
                      {Array.from(new Set(trips.map((tr) => tr.operator))).map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  </label>
                  <label className="text-sm font-medium">
                    Vessel type
                    <select
                      value={vessel}
                      onChange={(e) => setVessel(e.target.value)}
                      className={`${field} mt-2`}
                    >
                      <option>All vessels</option>
                      <option>RoRo</option>
                      <option>Fast craft</option>
                    </select>
                  </label>
                  <label className="text-sm font-medium">
                    Sort by
                    <select
                      value={sort}
                      onChange={(e) => setSort(e.target.value)}
                      className={`${field} mt-2`}
                    >
                      <option>Earliest departure</option>
                      <option>Lowest fare</option>
                    </select>
                  </label>
                </div>
              )}
            </section>

            <WeatherStrip weather={weather} onOpenAdvisories={() => go('Advisories')} />

            {topAdvisory && (
              <button
                onClick={() => go('Advisories')}
                className="mb-6 flex w-full items-center gap-3 rounded-xl border border-[#e8dfc9] bg-[#fbf6e9] px-4 py-3 text-left text-[#795d31] transition hover:brightness-[0.98]"
              >
                <Waves className="h-5 w-5 shrink-0 text-[#b66c46]" aria-hidden="true" />
                <span className="flex-1 text-sm leading-6">
                  <strong>{topAdvisory.title}:</strong>{' '}
                  <span className="hidden md:inline">{topAdvisory.summary}</span>
                  <span className="md:hidden">Tap to read official Coast Guard & DOTr notice.</span>
                </span>
                <span className="hidden text-sm font-semibold text-[#254b40] sm:inline">
                  View advisories ({advisories.length})
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            )}

            {disruptedDestinationsInView.map((dest) => (
              <div key={dest} className="mb-6">
                <AlternativesPanel
                  destination={dest}
                  trips={trips}
                  title={t.alternativesTitle}
                  onViewTrip={openDetail}
                />
              </div>
            ))}

            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-[#254b40]">
                {destination === 'All destinations'
                  ? 'All departures'
                  : `Zamboanga → ${destination}`}
                <span className="ml-2 text-sm font-normal text-slate-600">
                  ({filtered.length} trips)
                </span>
              </h2>
              <p className="text-xs text-slate-600">
                Click &ldquo;Trip details&rdquo; for fares, alternatives & community sightings
              </p>
            </div>

            <section className={`${panel} overflow-hidden`} aria-label="Ferry schedules">
              <div className="hidden grid-cols-[.8fr_1.5fr_1.1fr_1.15fr_.6fr_154px] gap-4 border-b border-[#e8ece5] bg-[#fafbf8] px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-600 lg:grid">
                <span>Departure</span>
                <span>Operator</span>
                <span>Destination</span>
                <span>Status</span>
                <span>From</span>
                <span />
              </div>

              {filtered.map((tr) => (
                <article key={tr.id} className="border-b border-[#e8ece5] last:border-0">
                  <div className="grid grid-cols-2 items-center gap-x-4 gap-y-4 p-5 lg:grid-cols-[.8fr_1.5fr_1.1fr_1.15fr_.6fr_154px] lg:gap-4 lg:px-6">
                    <div>
                      <p className="font-mono text-[24px] font-semibold tracking-tight text-[#254735]">
                        {tr.time}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">{tr.duration} crossing</p>
                    </div>
                    <div className="min-w-0 max-lg:col-start-1 max-lg:row-start-2">
                      <h3 className="text-sm font-bold text-[#293e35]">{tr.operator}</h3>
                      <p className="mt-1 text-xs leading-5 text-slate-600">
                        {tr.vessel} · {tr.type} · Gate {tr.gate}
                      </p>
                    </div>
                    <div className="max-lg:col-start-2 max-lg:row-start-1">
                      <p className="text-base font-semibold text-[#293e35]">{tr.destination}</p>
                      <p className="mt-1 text-xs text-slate-600">From Zamboanga</p>
                    </div>
                    <div>
                      <Badge status={tr.status} />
                      {tr.delay > 0 && (
                        <p className="mt-1 text-xs text-amber-900">
                          +{tr.delay} min · cargo loading
                        </p>
                      )}
                      {isDisrupted(tr.status) && (
                        <button
                          type="button"
                          onClick={() => openDetail(tr)}
                          className="mt-1 block text-xs font-semibold text-[#b66c46] underline underline-offset-4"
                        >
                          See alternatives
                        </button>
                      )}
                    </div>
                    <div>
                      <p className="text-lg font-bold text-[#254b40]">
                        ₱{tr.fare.toLocaleString()}
                      </p>
                      <button
                        type="button"
                        onClick={() => openDetail(tr)}
                        className="min-h-11 text-xs font-medium text-[#3d6c52] underline underline-offset-4 hover:text-[#254b40]"
                        aria-label={`View ${tr.operator} ${tr.time} trip details`}
                      >
                        {t.tripDetailsBtn}
                      </button>
                    </div>
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      onClick={() => setBookingId(tr.id)}
                      className={`${button} w-full border border-[#cfdbcc] bg-[#edf3e8] !px-3 text-[#315c43]`}
                    >
                      {t.whereToBookBtn}
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              ))}

              {!filtered.length && (
                <div className="p-10 text-center">
                  <Ship className="mx-auto h-8 w-8 text-[#587b63]" aria-hidden="true" />
                  <h3 className="mt-4 text-xl font-bold">No matching trips</h3>
                  <p className="mt-2 text-sm text-slate-600">
                    Try a different destination or clear your filters.
                  </p>
                  <button
                    onClick={resetFilters}
                    className={`${button} mt-5 bg-[#386751] text-white`}
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </section>

            <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-slate-600">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              Gates, fares, and operating status must be confirmed with the operator or Coast Guard
              before boarding. VintaPort does not sell tickets.
            </p>

            <section className="mt-9 flex flex-wrap items-center justify-between gap-4 border-t border-[#e0e7dc] pt-6">
              <div>
                <h2 className="text-base font-semibold text-[#254b40]">
                  First time traveling from Port of Zamboanga?
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Terminal tips, ticketing reminders, and what to bring before you board.
                </p>
              </div>
              <button
                onClick={() => go('Travel guide')}
                className={`${button} !px-0 text-[#3c6c4d]`}
              >
                Read the travel guide
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </section>
          </>
        )}

        {page === 'Where to book' && (
          <>
            <h1 className="text-3xl font-bold tracking-tight text-[#254b40]">{t.bookTitle}</h1>
            <p className="mt-3 max-w-2xl leading-7 text-slate-600">{t.bookSubtitle}</p>

            <div className="my-6 flex items-start gap-3 rounded-xl border border-[#e9dfc7] bg-[#faf4e6] p-4 text-sm leading-6 text-[#785e35]">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#b66c46]" aria-hidden="true" />
              <div>
                <strong>Anti-fixer guidance:</strong> Always prefer official{' '}
                <strong>Operator websites</strong> or <strong>Walk-in offices</strong> inside Port
                of Zamboanga (R.T. Lim Blvd / Cawa-Cawa). Avoid sidewalk fixers and unverified
                personal GCash accounts.
              </div>
            </div>

            <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_240px]">
              <input
                aria-label="Search booking providers"
                className={field}
                placeholder="Search a provider, operator, or terminal counter…"
                value={portalQuery}
                onChange={(e) => setPortalQuery(e.target.value)}
              />
              <select
                aria-label="Filter channel type"
                className={field}
                value={portalKind}
                onChange={(e) => setPortalKind(e.target.value)}
              >
                {[
                  'All channels',
                  'Operator website',
                  'Walk-in office',
                  'Third-party portal',
                  'Information only',
                ].map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </div>

            <p role="status" className="mb-4 text-xs text-slate-600">
              {visiblePortals.length} channels · Ordered official-first · External links open a new
              tab
            </p>

            <div className="grid gap-4 md:grid-cols-2">
              {visiblePortals.map((p) => {
                const portalKey = p.id || p.name;
                const isOfficial =
                  p.kind === 'Operator website' || p.kind === 'Walk-in office';
                const isWalkIn = p.kind === 'Walk-in office';
                const isExpanded = expandedPortalId === portalKey;
                return (
                  <article key={portalKey} className={`${panel} min-w-0 p-5`}>
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg font-bold text-white"
                        style={{ background: p.color }}
                      >
                        {p.mark}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-bold text-[#254b40]">{p.name}</h2>
                          {p.verified ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                              Verified
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                              Unverified · Confirm with operator
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-600">
                          {p.kind} · {p.domain}
                        </p>
                      </div>
                      {isWalkIn ? (
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() =>
                            setExpandedPortalId(isExpanded ? null : portalKey)
                          }
                          className={`${button} shrink-0 bg-[#386751] text-white`}
                        >
                          {isExpanded ? 'Hide details' : 'Details'}
                          <Building2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      ) : (
                        <a
                          className={`${button} shrink-0 ${
                            isOfficial
                              ? 'bg-[#386751] text-white'
                              : 'border border-[#d4dfcf] text-[#356045]'
                          }`}
                          href={p.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${p.name} in a new tab`}
                        >
                          {p.kind === 'Information only' ? 'Read' : 'Visit'}
                          <ExternalLink className="h-4 w-4" aria-hidden="true" />
                        </a>
                      )}
                    </div>

                    {isWalkIn && isExpanded && (
                      <div className="mt-4 rounded-lg border border-[#dbe7df] bg-[#f2f7f2] p-4 text-sm text-[#293e35]">
                        <p className="font-semibold text-[#254b40]">
                          Authorized Port Counter Details
                        </p>
                        <p className="mt-1 text-slate-700">{p.note}</p>
                        {p.address && (
                          <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#254b40]">
                            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            {p.address}
                          </p>
                        )}
                        <div className="mt-3 flex flex-wrap items-center gap-3">
                          <a
                            href={p.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#35644d] underline underline-offset-4"
                          >
                            View reference source
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        </div>
                      </div>
                    )}

                    <details className="mt-4">
                      <summary className="min-h-11 cursor-pointer content-center text-sm font-medium text-slate-600">
                        Channel details &amp; source
                      </summary>
                      <p className="mt-2 text-sm leading-6 text-slate-600">{p.note}</p>
                      {p.address && (
                        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#254b40]">
                          <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {p.address}
                        </p>
                      )}
                      {p.operators.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {p.operators.map((op) => (
                            <span
                              key={op}
                              className="rounded-md border border-[#e0e7e4] bg-[#fafbf8] px-2 py-0.5 text-[11px] font-medium text-slate-600"
                            >
                              {op}
                            </span>
                          ))}
                        </div>
                      )}
                      <Meta />
                    </details>
                  </article>
                );
              })}
            </div>

            {!visiblePortals.length && (
              <div className={`${panel} p-8 text-center`}>
                <h2 className="text-xl font-bold">No matching providers</h2>
                <button
                  type="button"
                  className={`${button} mt-4 text-teal-800`}
                  onClick={() => {
                    setPortalQuery('');
                    setPortalKind('All channels');
                  }}
                >
                  Clear search
                </button>
              </div>
            )}

            <details className={`${panel} mt-6 p-5`}>
              <summary className="min-h-11 cursor-pointer content-center font-semibold text-[#254b40]">
                Buying at a ticket counter instead?
              </summary>
              <p className="mt-3 text-sm leading-7 text-slate-600">
                Montenegro, Aleson, FastCat, Ever Shipping, and Ibnerizam operate authorized
                counters at the Port of Zamboanga Passenger Terminal (R.T. Lim Boulevard /
                Cawa-Cawa). Always ask terminal PPA staff for the official operator window and
                avoid sidewalk fixers or unverified payment accounts.
              </p>
              <button
                type="button"
                onClick={() => go('Travel guide')}
                className={`${button} mt-3 !px-0 text-teal-800`}
              >
                Counter and check-in tips
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <Meta />
            </details>
          </>
        )}

        {page === 'Trip details' && (
          <>
            <button
              onClick={() => go('Schedules')}
              className={`${button} mb-5 !px-0 text-[#3e6b50]`}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to schedules
            </button>

            <div className={`${panel} overflow-hidden`}>
              <div className="p-5 md:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-medium text-slate-600">
                    {selected.operator} · {selected.type}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge status={selected.status} />
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      onClick={() => setBookingId(selected.id)}
                      className={`${button} border border-[#cfdbcc] bg-[#edf3e8] !py-1.5 text-[#315c43]`}
                    >
                      {t.whereToBookBtn}
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <h1 className="mt-4 text-3xl font-bold text-[#254b40]">
                  Zamboanga → {selected.destination}
                </h1>
                <p className="mt-2 text-sm text-slate-600">
                  {selected.vessel} · Trip {selected.id}
                  {selected.notes ? ` · ${selected.notes}` : ''}
                </p>

                <div className="my-6 grid grid-cols-2 gap-5 rounded-xl bg-[#f4f6f0] p-5 sm:grid-cols-4">
                  {[
                    ['Departure', selected.time],
                    ['Crossing', selected.duration],
                    ['Gate', selected.gate],
                    [
                      'Delay',
                      selected.status === 'PCG gale hold'
                        ? 'Until PCG clears'
                        : selected.status === 'Suspended'
                          ? 'Route suspended'
                          : `${selected.delay} min`,
                    ],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <p className="text-xs text-slate-600">{label}</p>
                      <p className="mt-1.5 text-lg font-bold text-[#254b40]">{value}</p>
                    </div>
                  ))}
                </div>

                {isDisrupted(selected.status) && (
                  <div className="mb-6">
                    <AlternativesPanel
                      destination={selected.destination}
                      trips={trips}
                      excludeTripId={selected.id}
                      title={t.alternativesTitle}
                      onViewTrip={openDetail}
                    />
                  </div>
                )}

                <h2 className="text-lg font-bold text-[#254b40]">Estimated passenger fares</h2>
                <div className="mt-3 divide-y divide-slate-100">
                  {[
                    ['Regular', selected.fare],
                    ['Student (20% statutory discount)', Math.round(selected.fare * 0.8)],
                    ['Senior / PWD (20% statutory discount)', Math.round(selected.fare * 0.8)],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between py-3.5 text-sm">
                      <span>{label}</span>
                      <strong className="text-base">₱{Number(value).toLocaleString()}</strong>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs leading-5 text-slate-600">
                  Bring valid Student, Senior Citizen, or PWD ID at the operator counter. Terminal
                  fees are paid separately at Port of Zamboanga.
                </p>

                <section className="mt-7 border-t border-slate-100 pt-6">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-[#254b40]">
                      Recent community sightings for this sailing
                    </h2>
                    <button
                      type="button"
                      onClick={() => go('Update')}
                      className="text-xs font-semibold text-[#386751] underline underline-offset-4"
                    >
                      Add pier sighting
                    </button>
                  </div>
                  {tripReports.length > 0 ? (
                    <div className="space-y-3">
                      {tripReports.map((rep) => (
                        <div
                          key={rep.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#e8ece5] bg-[#fafbf8] p-3.5"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge status={rep.observedStatus} />
                              <span className="text-xs text-slate-600">
                                {rep.reporterRole} · {rep.createdAt}
                              </span>
                            </div>
                            <p className="mt-1.5 text-sm text-slate-700">{rep.note}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleModerateReport(rep.id, 'confirm')}
                            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[#cfdbcc] bg-white px-3 py-1.5 text-xs font-semibold text-[#315c43] hover:bg-[#edf3e8]"
                          >
                            <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                            Confirm sighting ({rep.confirmations})
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-600">
                      No recent sightings logged for {selected.id}.
                    </p>
                  )}
                </section>

                <Meta trip={selected} />
              </div>

              <BookingOptions
                trip={selected}
                portals={portals}
                showClose={false}
                onGoToBook={() => go('Where to book')}
              />
            </div>
          </>
        )}

        {page === 'Advisories' && (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-[#254b40]">
                  {t.advisoriesTitle}
                </h1>
                <p className="mt-3 max-w-2xl leading-7 text-slate-600">{t.advisoriesSubtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => go('Update')}
                className={`${button} border border-[#d4dfcf] bg-white text-[#254b40]`}
              >
                Staff: Post advisory
              </button>
            </div>

            <div className="my-6 flex flex-wrap gap-2">
              {['All', 'Coast Guard', 'DOTr / MARINA', 'Operator Notice'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setAdvisoryCategory(cat)}
                  className={`${button} !px-4 ${
                    advisoryCategory === cat
                      ? 'bg-[#386751] text-white'
                      : 'border border-[#e0e6dc] bg-white text-slate-600 hover:bg-[#eff3ea]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <WeatherCard weather={weather} />

            <div className="space-y-4">
              {visibleAdvisories.map((adv) => (
                <section
                  key={adv.id}
                  className={`${panel} p-6 ${
                    adv.severity === 'high' ? 'border-l-4 border-l-[#b66c46]' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                      {adv.category} · {adv.timestamp}
                    </span>
                    {adv.severity === 'high' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-800">
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        Active disruption
                      </span>
                    )}
                  </div>

                  <h2 className="mt-3 flex items-center gap-2 text-xl font-bold text-[#254b40]">
                    <Waves className="h-5 w-5 shrink-0 text-[#b66c46]" aria-hidden="true" />
                    {adv.title}
                  </h2>

                  <p className="mt-3 max-w-3xl leading-7 text-slate-600">{adv.summary}</p>

                  {(adv.affectedDestinations.length > 0 || adv.affectedOperators.length > 0) && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {adv.affectedDestinations.map((dest) => (
                        <button
                          key={dest}
                          type="button"
                          onClick={() => {
                            setDestination(dest);
                            go('Schedules');
                          }}
                          className="rounded-md border border-[#e8dfc9] bg-[#fbf6e9] px-2.5 py-1 text-xs font-semibold text-[#765b32] hover:brightness-95"
                        >
                          Route: {dest} →
                        </button>
                      ))}
                      {adv.affectedOperators.map((op) => (
                        <span
                          key={op}
                          className="rounded-md border border-[#e0e7e4] bg-[#fafbf8] px-2.5 py-1 text-xs text-slate-600"
                        >
                          {op}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
                    <span>Source: {adv.source}</span>
                    {adv.sourceUrl && (
                      <a
                        href={adv.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#35644d] underline underline-offset-4"
                      >
                        Read official source
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </section>
              ))}
            </div>

            <section className={`${panel} mt-6 p-6`}>
              <h2 className="text-lg font-bold text-[#254b40]">
                Weather holds vs. cargo delays
              </h2>
              <p className="mt-2 leading-7 text-slate-600">
                <strong>Loading cargo</strong> means rolling cargo trucks or goods are still
                boarding or being lashed. A <strong>PCG gale hold</strong> or{' '}
                <strong>Suspended</strong> label is an official maritime or fleet restriction.
                VintaPort never invents vessel safety ratings — we link directly to Coast Guard,
                MARINA, and DOTr notices.
              </p>
            </section>
          </>
        )}

        {page === 'Travel guide' && (
          <>
            <h1 className="text-3xl font-bold tracking-tight text-[#254b40]">{t.guideTitle}</h1>
            <p className="mb-6 mt-3 max-w-2xl leading-7 text-slate-600">{t.guideSubtitle}</p>

            <div className={`${panel} divide-y divide-slate-100 px-5 md:px-7`}>
              {[
                [
                  'Anti-fixer checklist & official ticketing',
                  'Purchase only from the operator’s official website or authorized counters inside Port of Zamboanga (R.T. Lim Blvd / Cawa-Cawa). Never hand cash or GCash transfers to sidewalk fixers outside the terminal gates.',
                ],
                [
                  'When to arrive at Port of Zamboanga',
                  'Arrive at least 60 minutes before departure for security screening, PPA terminal fee payment, and gate boarding. RoRo cargo shippers should coordinate earlier at Gate 03–05.',
                ],
                [
                  'What to bring',
                  'Bring a valid government ID, printed or mobile ticket, cash for PPA terminal fees, and essential medicines. Students, Senior Citizens, and PWDs must present valid concession IDs.',
                ],
                [
                  'Accessibility & assistance',
                  'Step-free boarding varies between Fast Craft piers and RoRo ramps. Ask terminal PPA staff or your operator counter early for wheelchair or priority boarding assistance.',
                ],
                [
                  'Scope & data transparency',
                  'VintaPort covers Zamboanga inter-island ferries only (no jeepneys, tricycles, or buses). We do not sell tickets or run live GPS vessel tracking; every status carries a source and timestamp.',
                ],
              ].map(([heading, body], i) => (
                <details key={heading} open={i === 0} className="py-3.5">
                  <summary className="min-h-11 cursor-pointer content-center font-semibold text-[#254b40]">
                    {heading}
                  </summary>
                  <p className="max-w-3xl pb-3 pt-2 text-base leading-7 text-slate-600">{body}</p>
                </details>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={() => go('Where to book')}
                className={`${button} bg-[#386751] text-white`}
              >
                Find an official booking channel
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                onClick={() => go('Advisories')}
                className={`${button} border border-[#d5dfcf] bg-white text-[#386751]`}
              >
                Sea advisories
              </button>
              <button onClick={() => go('Update')} className={`${button} text-slate-600`}>
                Report an update
              </button>
            </div>
          </>
        )}

        {page === 'Update' && (
          <UpdatePage
            trips={trips}
            reports={reports}
            selectedTripId={selectedId}
            title={t.updateTitle}
            subtitle={t.updateSubtitle}
            onSubmitReport={handleSubmitReport}
            onModerateReport={handleModerateReport}
            onStaffUpdateTrip={handleStaffUpdateTrip}
            onStaffPostAdvisory={handleStaffPostAdvisory}
            onResetBoard={handleResetBoard}
          />
        )}

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#e0e7dc] pt-5 text-xs text-slate-600">
          <span className="flex items-center gap-1.5">
            <Globe className="h-3.5 w-3.5 text-[#568268]" aria-hidden="true" />
            VintaPort · Zamboanga City Ferry Information Hub
          </span>
          <div className="flex flex-wrap items-center gap-5">
            <button onClick={() => go('Advisories')} className="min-h-11 hover:text-[#254b40]">
              Sea advisories
            </button>
            <button onClick={() => go('Update')} className="min-h-11 hover:text-[#254b40]">
              Report an update
            </button>
            <span>Ferries only · Zero ticket fees</span>
          </div>
        </footer>
      </main>

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#dfe6d9] bg-white px-1 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 md:hidden"
      >
        {(
          [
            { name: 'Schedules' as Page, label: t.navSchedules, icon: Ship },
            { name: 'Where to book' as Page, label: t.navBook, icon: Ticket },
            { name: 'Advisories' as Page, label: t.navAdvisories, icon: Waves },
            { name: 'Travel guide' as Page, label: t.navGuide, icon: Info },
            { name: 'Update' as Page, label: t.navUpdate, icon: ShieldCheck },
          ] as const
        ).map((n) => {
          const IconComp = n.icon;
          return (
            <button
              key={n.name}
              type="button"
              aria-current={page === n.name ? 'page' : undefined}
              onClick={() => go(n.name)}
              className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[10px] ${
                page === n.name
                  ? 'bg-[#edf3e7] font-bold text-[#315b42]'
                  : 'text-slate-600'
              }`}
            >
              <IconComp className="h-4 w-4" aria-hidden="true" />
              <span className="max-w-full truncate">{n.label}</span>
            </button>
          );
        })}
      </nav>

      {bookingId &&
        (() => {
          const bookingTrip = trips.find((tr) => tr.id === bookingId);
          return bookingTrip ? (
            <BookingModal
              trip={bookingTrip}
              trips={trips}
              portals={portals}
              onClose={() => setBookingId(null)}
              onGoToBook={() => go('Where to book')}
              onViewTrip={openDetail}
            />
          ) : null;
        })()}

      {toast && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 z-50 flex w-[calc(100%-32px)] max-w-lg -translate-x-1/2 items-center gap-3 rounded-xl bg-[#274c3c] p-4 text-sm leading-6 text-white shadow-lg md:bottom-6"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="flex-1">{toast}</span>
          <button
            aria-label="Dismiss notification"
            onClick={() => setToast('')}
            className="flex h-11 w-11 shrink-0 items-center justify-center"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

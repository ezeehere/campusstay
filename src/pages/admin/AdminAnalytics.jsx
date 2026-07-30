import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  ArrowLeft,
  BarChart3,
  Eye,
  Filter,
  GitBranch,
  Heart,
  Loader2,
  Megaphone,
  MessageCircle,
  MousePointerClick,
  Phone,
  School,
  Sparkles,
  TrendingDown,
  Users,
} from "lucide-react";

import { getAdminWebsiteAnalytics } from "../../firebase/adminAnalytics";

const rangeOptions = [
  { label: "Today", value: "today" },
  { label: "Last 7 days", value: "7d" },
  { label: "Last 30 days", value: "30d" },
];

const SOURCE_LABELS = {
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  facebook: "Facebook",
  qr: "QR code",
  jist_helpdesk: "JIST help desk",
  jec_helpdesk: "JEC help desk",
  owner_share: "Owner shared link",
  direct: "Direct",
};

const INSTITUTION_LABELS = {
  jist: "JIST",
  jec: "JEC",
};

function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-IN");
}

function formatPercent(value) {
  return `${Number(value || 0).toFixed(1)}%`;
}

function titleCase(value) {
  return String(value || "")
    .replace(/[_-]+/g, " ")
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase()) || "Unknown";
}

function getSourceLabel(value) {
  const cleanValue = String(value || "direct").toLowerCase();
  return SOURCE_LABELS[cleanValue] || titleCase(cleanValue);
}

function getCampaignLabel(item) {
  return titleCase(item?.campaignName || item?.campaign || item?.content || item?.medium || item?.source || "direct");
}

function getLeadCount(item) {
  return Number(item?.callbackRequests || 0) + Number(item?.contactRequests || 0);
}

function AdminAnalytics() {
  const [range, setRange] = useState("7d");
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadAnalytics() {
      try {
        setLoading(true);
        setErrorMessage("");
        const data = await getAdminWebsiteAnalytics(range);

        if (active) setAnalytics(data);
      } catch (error) {
        if (import.meta.env.DEV) {
          console.error("getAdminAnalytics failed:", {
            code: error?.code,
            message: error?.message,
            details: error?.details,
            error,
          });
        } else {
          console.error(
            "getAdminAnalytics failed:",
            error?.code || error?.message || error
          );
        }

        if (active) {
          setAnalytics(null);
          setErrorMessage(
            (error?.status === 403 || error?.code === "permission-denied")
              ? "Your account does not have admin analytics access."
              : (error?.status === 401 || error?.code === "unauthenticated")
                ? "Please sign in again to view website analytics."
                : "Website analytics could not be loaded. Please try again."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAnalytics();

    return () => {
      active = false;
    };
  }, [range, retryKey]);

  const summaryCards = useMemo(() => {
    const summary = analytics?.summary || {};

    return [
      {
        label: "Sessions",
        value: formatNumber(summary.sessions),
        icon: <Users size={20} />,
      },
      {
        label: "Unique browsers",
        value: formatNumber(summary.uniqueBrowsers),
        icon: <Sparkles size={20} />,
      },
      {
        label: "Listing views",
        value: formatNumber(summary.listingViews),
        icon: <Eye size={20} />,
      },
      {
        label: "Unique listing views",
        value: formatNumber(summary.uniqueListingViews),
        icon: <BarChart3 size={20} />,
      },
      {
        label: "Call clicks",
        value: formatNumber(summary.callClicks),
        icon: <Phone size={20} />,
      },
      {
        label: "WhatsApp clicks",
        value: formatNumber(summary.whatsappClicks),
        icon: <MessageCircle size={20} />,
      },
      {
        label: "Contact leads",
        value: formatNumber(summary.contactLeads),
        icon: <MousePointerClick size={20} />,
      },
      {
        label: "Saves",
        value: formatNumber(summary.saves),
        icon: <Heart size={20} />,
      },
    ];
  }, [analytics]);

  return (
    <main className="min-h-screen bg-[#FFF8EF] px-3 py-3 text-slate-950 sm:px-6 sm:py-4 lg:px-8">
      <div className="mx-auto w-full max-w-7xl">
        <header className="rounded-[1.35rem] bg-[#1E5B4F] p-4 text-white shadow-sm sm:rounded-[2rem] sm:p-7">
          <Link
            to="/admin/dashboard"
            className="inline-flex items-center gap-2 text-sm font-bold text-white/85"
          >
            <ArrowLeft size={16} />
            Back to admin dashboard
          </Link>

          <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="w-fit rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold uppercase tracking-wide">
                Website analytics
              </p>

              <h1 className="mt-3 text-2xl font-bold leading-tight sm:text-4xl">
                Public Listing Performance
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-white/80 sm:text-base">
                Track sessions, listing opens, sources, and contact intent without exposing raw visitor or session identifiers.
              </p>
            </div>

            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {rangeOptions.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setRange(item.value)}
                  className={`shrink-0 rounded-2xl px-4 py-2 text-sm font-bold transition ${
                    range === item.value
                      ? "bg-white text-[#1E5B4F]"
                      : "bg-white/15 text-white hover:bg-white/25"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </header>

        {loading ? (
          <section className="mt-5 flex items-center gap-3 rounded-[1.5rem] border border-[#E8DFD2] bg-white p-5 text-slate-600 shadow-sm">
            <Loader2 className="animate-spin" size={20} />
            Loading analytics...
          </section>
        ) : errorMessage ? (
          <AnalyticsError
            message={errorMessage}
            onRetry={() => setRetryKey((key) => key + 1)}
          />
        ) : (
          <>
            <section className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {summaryCards.map((card) => (
                <SummaryCard key={card.label} card={card} />
              ))}
            </section>

            <section className="mt-4 grid gap-3 xl:grid-cols-2">
              <TrafficSourcesTable sources={analytics?.trafficSources || []} />
              <CampaignPerformanceTable campaigns={analytics?.campaignPerformance || []} />
            </section>

            <section className="mt-4 grid gap-3 xl:grid-cols-[0.95fr_1.05fr]">
              <InstitutionComparison items={analytics?.institutionComparison || []} />
              <FunnelSection funnel={analytics?.funnel} />
            </section>

            <section className="mt-4 grid gap-3 lg:grid-cols-2">
              <RankingCard
                title="Most viewed listings"
                icon={<Eye size={18} />}
                items={analytics?.rankings?.mostViewed}
                valueKey="totalViews"
                valueLabel="opens"
              />
              <RankingCard
                title="Most common first opens"
                icon={<Sparkles size={18} />}
                items={analytics?.rankings?.firstOpened}
                valueKey="firstOpenCount"
                valueLabel="first opens"
              />
              <RankingCard
                title="Most contacted listings"
                icon={<Phone size={18} />}
                items={analytics?.rankings?.mostContacted}
                valueKey="contactActions"
                valueLabel="contacts"
              />
              <RankingCard
                title="High views, low contacts"
                icon={<TrendingDown size={18} />}
                items={analytics?.rankings?.highViewsLowContacts}
                valueKey="contactRate"
                valueLabel="% contact rate"
              />
            </section>

            <section className="mt-4 rounded-[1.5rem] border border-[#E8DFD2] bg-white p-3 shadow-sm sm:rounded-[2rem] sm:p-6">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="text-xl font-bold text-[#1F2933]">
                    Listing performance
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Listing rows use the selected range. Unique 7d shows the current public seven-day count.
                  </p>
                </div>
                <p className="rounded-full bg-[#F1FAF7] px-4 py-2 text-sm font-bold text-[#1E5B4F]">
                  {analytics?.listingPerformance?.length || 0} listings
                </p>
              </div>

              <ListingPerformanceTable
                listings={analytics?.listingPerformance || []}
              />
            </section>
          </>
        )}
      </div>
    </main>
  );
}

function AnalyticsError({ message, onRetry }) {
  return (
    <section className="mt-5 rounded-[1.5rem] border border-red-200 bg-white p-5 shadow-sm sm:rounded-[2rem] sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-red-700">
            Analytics could not be loaded
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">{message}</p>
          <p className="mt-1 text-xs font-semibold text-slate-500">
            If this keeps happening, check whether the callable function is deployed in the same Firebase region as the app.
          </p>
        </div>

        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#1E5B4F] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#123C35]"
        >
          Retry
        </button>
      </div>
    </section>
  );
}

function SummaryCard({ card }) {
  return (
    <article className="rounded-[1.15rem] border border-[#E8DFD2] bg-white p-3 shadow-sm sm:rounded-[1.35rem] sm:p-4">
      <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-2xl bg-[#F1FAF7] text-[#1E5B4F] sm:h-10 sm:w-10">
        {card.icon}
      </div>
      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500 sm:text-xs">
        {card.label}
      </p>
      <p className="mt-1 text-xl font-black text-[#070B1F] sm:text-2xl">{card.value}</p>
    </article>
  );
}

function SectionShell({ title, icon, children, subtitle }) {
  return (
    <section className="rounded-[1.35rem] border border-[#E8DFD2] bg-white p-3 shadow-sm sm:rounded-[2rem] sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-bold text-[#1F2933] sm:text-xl">
        {icon}
        {title}
      </h2>
      {subtitle && <p className="mt-1 text-sm leading-5 text-slate-500 sm:leading-6">{subtitle}</p>}
      {children}
    </section>
  );
}

function CompactAnalyticsRow({ title, subtitle, value, metrics = [] }) {
  return (
    <article className="rounded-2xl bg-[#FFF8EF] px-3 py-2.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-bold leading-5 text-[#1F2933]">
            {title}
          </p>
          {subtitle && (
            <p className="mt-0.5 text-xs font-semibold text-slate-500">
              {subtitle}
            </p>
          )}
        </div>
        <p className="shrink-0 text-right text-sm font-black text-[#1E5B4F]">
          {value}
        </p>
      </div>
      {metrics.length > 0 && (
        <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs min-[420px]:grid-cols-3">
          {metrics.map((metric) => (
            <div key={metric.label} className="rounded-xl bg-white px-2 py-1.5">
              <p className="font-black text-[#1F2933]">{metric.value}</p>
              <p className="mt-0.5 font-bold uppercase tracking-wide text-slate-500">
                {metric.label}
              </p>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

function TrafficSourcesTable({ sources }) {
  return (
    <SectionShell
      title="Traffic sources"
      icon={<Megaphone size={20} />}
      subtitle="Grouped from session campaign data stored for the browser session."
    >
      {sources.length === 0 ? (
        <EmptyState text="No source data yet." />
      ) : (
        <>
          <div className="mt-3 grid gap-2 md:hidden">
            {sources.map((source) => (
              <CompactAnalyticsRow
                key={source.source}
                title={getSourceLabel(source.source)}
                subtitle={`${formatNumber(source.uniqueBrowsers)} browsers`}
                value={`${formatNumber(source.sessions)} sessions`}
                metrics={[
                  { label: "Views", value: formatNumber(source.listingViews) },
                  { label: "Contacts", value: formatNumber(source.contactActions) },
                  { label: "Rate", value: formatPercent(source.contactRate) },
                ]}
              />
            ))}
          </div>

          <div className="mt-4 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E8DFD2] text-xs uppercase tracking-wide text-slate-500">
                  <th className="py-3 pr-4">Source</th>
                  <th className="py-3 pr-4">Sessions</th>
                  <th className="py-3 pr-4">Unique browsers</th>
                  <th className="py-3 pr-4">Listing views</th>
                  <th className="py-3 pr-4">Contact actions</th>
                  <th className="py-3 pr-4">Contact rate</th>
                </tr>
              </thead>
              <tbody>
                {sources.map((source) => (
                  <tr key={source.source} className="border-b border-slate-100 last:border-0">
                    <td className="py-4 pr-4 font-bold text-[#070B1F]">
                      {getSourceLabel(source.source)}
                    </td>
                    <MetricCell value={source.sessions} />
                    <MetricCell value={source.uniqueBrowsers} />
                    <MetricCell value={source.listingViews} />
                    <MetricCell value={source.contactActions} />
                    <td className="py-4 pr-4 font-black text-[#1E5B4F]">
                      {formatPercent(source.contactRate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </SectionShell>
  );
}

function CampaignPerformanceTable({ campaigns }) {
  return (
    <SectionShell
      title="Campaign performance"
      icon={<Filter size={20} />}
      subtitle="UTM campaign, source, medium, and content are normalized before display."
    >
      {campaigns.length === 0 ? (
        <EmptyState text="No campaign traffic yet." />
      ) : (
        <>
          <div className="mt-3 grid gap-2 md:hidden">
            {campaigns.map((campaign) => (
              <CompactAnalyticsRow
                key={campaign.campaignKey}
                title={getCampaignLabel(campaign)}
                subtitle={getSourceLabel(campaign.source)}
                value={`${formatNumber(campaign.sessions)} sessions`}
                metrics={[
                  { label: "Views", value: formatNumber(campaign.listingViews) },
                  { label: "Unique", value: formatNumber(campaign.uniqueListingViews) },
                  { label: "Calls", value: formatNumber(campaign.callClicks) },
                  { label: "WhatsApp", value: formatNumber(campaign.whatsappClicks) },
                  { label: "Leads", value: formatNumber(campaign.leads) },
                  { label: "Rate", value: formatPercent(campaign.contactRate) },
                ]}
              />
            ))}
          </div>

          <div className="mt-4 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E8DFD2] text-xs uppercase tracking-wide text-slate-500">
                  <th className="py-3 pr-4">Campaign</th>
                  <th className="py-3 pr-4">Source</th>
                  <th className="py-3 pr-4">Sessions</th>
                  <th className="py-3 pr-4">Views</th>
                  <th className="py-3 pr-4">Unique views</th>
                  <th className="py-3 pr-4">Calls</th>
                  <th className="py-3 pr-4">WhatsApp</th>
                  <th className="py-3 pr-4">Leads</th>
                  <th className="py-3 pr-4">Rate</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((campaign) => (
                  <tr key={campaign.campaignKey} className="border-b border-slate-100 last:border-0">
                    <td className="py-4 pr-4 font-bold text-[#070B1F]">
                      {getCampaignLabel(campaign)}
                    </td>
                    <td className="py-4 pr-4 font-semibold">
                      {getSourceLabel(campaign.source)}
                    </td>
                    <MetricCell value={campaign.sessions} />
                    <MetricCell value={campaign.listingViews} />
                    <MetricCell value={campaign.uniqueListingViews} />
                    <MetricCell value={campaign.callClicks} />
                    <MetricCell value={campaign.whatsappClicks} />
                    <MetricCell value={campaign.leads} />
                    <td className="py-4 pr-4 font-black text-[#1E5B4F]">
                      {formatPercent(campaign.contactRate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </SectionShell>
  );
}

function InstitutionComparison({ items }) {
  return (
    <SectionShell
      title="Institution comparison"
      icon={<School size={20} />}
      subtitle="A session may count under both JIST and JEC if it opens listings from both."
    >
      <div className="mt-3 grid gap-2 sm:grid-cols-2 sm:gap-3">
        {items.map((item) => (
          <article key={item.institutionId} className="rounded-2xl bg-[#FFF8EF] p-3 sm:p-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-black text-[#070B1F] sm:text-lg">
                {INSTITUTION_LABELS[item.institutionId] || titleCase(item.institutionId)}
              </h3>
              <p className="rounded-full bg-white px-3 py-1 text-xs font-black text-[#1E5B4F]">
                {formatPercent(item.contactRate)} rate
              </p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <SmallMetric label="Sessions" value={item.sessions} />
              <SmallMetric label="Views" value={item.listingViews} />
              <SmallMetric label="Unique views" value={item.uniqueListingViews} />
              <SmallMetric label="First opens" value={item.firstOpenCount} />
              <SmallMetric label="Calls" value={item.callClicks} />
              <SmallMetric label="WhatsApp" value={item.whatsappClicks} />
              <SmallMetric label="Saves" value={item.saveClicks} />
              <SmallMetric label="Requests" value={getLeadCount(item)} />
            </div>
          </article>
        ))}
      </div>
    </SectionShell>
  );
}

function FunnelSection({ funnel = {} }) {
  const steps = funnel.steps || [];

  return (
    <SectionShell
      title="Conversion funnel"
      icon={<GitBranch size={20} />}
      subtitle="Share and save events are not counted as owner contact actions."
    >
      {steps.length === 0 ? (
        <EmptyState text="No funnel data yet." />
      ) : (
        <div className="mt-3 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <article key={step.label} className="rounded-2xl bg-[#FFF8EF] p-3">
              <p className="text-[10px] font-black uppercase tracking-wide text-slate-500">
                Step {index + 1}
              </p>
              <h3 className="mt-1 text-sm font-bold leading-5 text-[#1F2933]">
                {step.label}
              </h3>
              <p className="mt-2 text-xl font-black text-[#070B1F] sm:text-2xl">
                {formatNumber(step.value)}
              </p>
              <p className="mt-1 text-xs font-bold leading-4 text-[#1E5B4F]">
                {index === 0 ? "Starting point" : `${formatPercent(step.percentFromPrevious)} from previous`}
              </p>
            </article>
          ))}
        </div>
      )}
    </SectionShell>
  );
}

function RankingCard({ title, icon, items = [], valueKey, valueLabel }) {
  return (
    <article className="rounded-[1.35rem] border border-[#E8DFD2] bg-white p-3 shadow-sm sm:rounded-[1.5rem] sm:p-4">
      <h2 className="flex items-center gap-2 text-base font-bold text-[#1F2933] sm:text-lg">
        {icon}
        {title}
      </h2>

      <div className="mt-3 grid gap-2">
        {items.length === 0 ? (
          <p className="rounded-2xl bg-[#FFF8EF] p-3 text-sm text-slate-500">
            No activity for this range yet.
          </p>
        ) : (
          items.map((item) => (
            <div
              key={`${title}-${item.listingId}`}
              className="flex items-start justify-between gap-3 rounded-2xl bg-[#FFF8EF] px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="line-clamp-2 text-sm font-bold leading-5 text-[#1F2933]">
                  {item.listingName || "Listing"}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-slate-500">
                  {item.institutionId || "Institution not set"}
                </p>
              </div>
              <p className="shrink-0 text-right text-sm font-black text-[#1E5B4F]">
                {formatNumber(item[valueKey])} {valueLabel}
              </p>
            </div>
          ))
        )}
      </div>
    </article>
  );
}

function ListingPerformanceTable({ listings }) {
  if (listings.length === 0) {
    return (
      <div className="mt-4 rounded-2xl border border-dashed border-slate-300 p-5 text-center sm:rounded-3xl sm:p-8">
        <h3 className="text-lg font-bold text-[#1F2933]">
          No listing analytics yet
        </h3>
        <p className="mt-2 text-sm text-slate-500">
          Listing rows will appear after public listing page opens or contact actions are recorded.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="mt-3 grid gap-2 md:hidden">
        {listings.map((listing) => (
          <CompactAnalyticsRow
            key={listing.listingId}
            title={listing.listingName || "Listing"}
            subtitle={[listing.institutionId || "Not set", listing.area || "Area not set"].join(" | ")}
            value={`${formatNumber(listing.uniqueViews)} unique`}
            metrics={[
              { label: "Views", value: formatNumber(listing.totalViews) },
              { label: "Unique 7d", value: formatNumber(listing.uniqueViews7d) },
              { label: "First", value: formatNumber(listing.firstOpenCount) },
              { label: "Calls", value: formatNumber(listing.callClicks) },
              { label: "WhatsApp", value: formatNumber(listing.whatsappClicks) },
              { label: "Saves", value: formatNumber(listing.saveClicks) },
              { label: "Leads", value: formatNumber(getLeadCount(listing)) },
              { label: "Rate", value: formatPercent(listing.contactRate) },
            ]}
          />
        ))}
      </div>

      <div className="mt-5 hidden overflow-x-auto md:block">
        <table className="w-full min-w-[1130px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#E8DFD2] text-xs uppercase tracking-wide text-slate-500">
              <th className="py-3 pr-4">Listing</th>
              <th className="py-3 pr-4">Institution</th>
              <th className="py-3 pr-4">Views</th>
              <th className="py-3 pr-4">Unique</th>
              <th className="py-3 pr-4">Unique 7d</th>
              <th className="py-3 pr-4">First opens</th>
              <th className="py-3 pr-4">Call</th>
              <th className="py-3 pr-4">WhatsApp</th>
              <th className="py-3 pr-4">Saves</th>
              <th className="py-3 pr-4">Leads</th>
              <th className="py-3 pr-4">Contact rate</th>
            </tr>
          </thead>
          <tbody>
            {listings.map((listing) => (
              <tr
                key={listing.listingId}
                className="border-b border-slate-100 align-middle last:border-0"
              >
                <td className="py-4 pr-4">
                  <p className="max-w-xs font-bold text-[#070B1F]">
                    {listing.listingName || "Listing"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {listing.area || "Area not set"}
                  </p>
                </td>
                <td className="py-4 pr-4 font-semibold">
                  {listing.institutionId || "Not set"}
                </td>
                <MetricCell value={listing.totalViews} />
                <MetricCell value={listing.uniqueViews} />
                <MetricCell value={listing.uniqueViews7d} />
                <MetricCell value={listing.firstOpenCount} />
                <MetricCell value={listing.callClicks} />
                <MetricCell value={listing.whatsappClicks} />
                <MetricCell value={listing.saveClicks} />
                <MetricCell value={getLeadCount(listing)} />
                <td className="py-4 pr-4 font-black text-[#1E5B4F]">
                  {formatPercent(listing.contactRate)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function SmallMetric({ label, value }) {
  return (
    <div className="rounded-xl bg-white p-2 sm:rounded-2xl sm:p-3">
      <p className="text-base font-black text-[#1F2933] sm:text-lg">{formatNumber(value)}</p>
      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">
        {label}
      </p>
    </div>
  );
}

function MetricCell({ value }) {
  return <td className="py-4 pr-4 font-bold">{formatNumber(value)}</td>;
}

function EmptyState({ text }) {
  return (
    <p className="mt-3 rounded-2xl bg-[#FFF8EF] p-3 text-sm text-slate-500 sm:p-4">
      {text}
    </p>
  );
}

export default AdminAnalytics;







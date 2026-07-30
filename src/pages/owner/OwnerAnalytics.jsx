import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
  ArrowLeft,
  BarChart3,
  Eye,
  Heart,
  Loader2,
  MessageCircle,
  MousePointerClick,
  Phone,
  Sparkles,
  TrendingDown,
} from "lucide-react";

import { getOwnerWebsiteAnalytics } from "../../firebase/ownerAnalytics";

const rangeOptions = [
  { label: "Today", value: "today" },
  { label: "Last 7 days", value: "7d" },
  { label: "Last 30 days", value: "30d" },
];

function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-IN");
}

function formatPercent(value) {
  return `${Number(value || 0).toFixed(1)}%`;
}

function getLeadCount(listing) {
  return Number(listing.callbackRequests || 0) + Number(listing.contactRequests || 0);
}

function OwnerAnalytics() {
  const [range, setRange] = useState("7d");
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadAnalytics() {
      try {
        setLoading(true);
        const data = await getOwnerWebsiteAnalytics(range);

        if (active) setAnalytics(data);
      } catch (error) {
        console.error("Owner analytics failed:", error);
        alert("Could not load owner analytics.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAnalytics();

    return () => {
      active = false;
    };
  }, [range]);

  const summaryCards = useMemo(() => {
    const summary = analytics?.summary || {};
    const contactRequests =
      Number(summary.callbackRequests || 0) + Number(summary.contactRequests || 0);

    return [
      {
        label: "Unique listing views",
        value: formatNumber(summary.uniqueViews),
        icon: <Sparkles size={20} />,
      },
      {
        label: "Total listing opens",
        value: formatNumber(summary.totalViews),
        icon: <Eye size={20} />,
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
        label: "Saves",
        value: formatNumber(summary.saves),
        icon: <Heart size={20} />,
      },
      {
        label: "Contact requests",
        value: formatNumber(contactRequests),
        icon: <MousePointerClick size={20} />,
      },
      {
        label: "Contact rate",
        value: formatPercent(summary.contactRate),
        icon: <BarChart3 size={20} />,
      },
    ];
  }, [analytics]);

  return (
    <main className="min-h-screen bg-[#FFF8EF] px-3 py-4 text-slate-950 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-7xl">
        <header className="rounded-[1.5rem] bg-[#1E5B4F] p-5 text-white shadow-sm sm:rounded-[2rem] sm:p-7">
          <Link
            to="/owner/dashboard"
            className="inline-flex items-center gap-2 text-sm font-bold text-white/85"
          >
            <ArrowLeft size={16} />
            Back to owner dashboard
          </Link>

          <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="w-fit rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold uppercase tracking-wide">
                Owner analytics
              </p>

              <h1 className="mt-4 text-3xl font-bold sm:text-4xl">
                Listing interest overview
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-white/80">
                See listing opens and contact intent for your own approved and pending listings. Unique views are approximate browser counts.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {rangeOptions.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setRange(item.value)}
                  className={`rounded-2xl px-4 py-2 text-sm font-bold transition ${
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
            Loading owner analytics...
          </section>
        ) : (
          <>
            <section className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
              {summaryCards.map((card) => (
                <SummaryCard key={card.label} card={card} />
              ))}
            </section>

            <section className="mt-5 grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
              <OwnerInsights insights={analytics?.insights || []} />
              <ListingPerformance listings={analytics?.listings || []} />
            </section>
          </>
        )}
      </div>
    </main>
  );
}

function SummaryCard({ card }) {
  return (
    <article className="rounded-[1.35rem] border border-[#E8DFD2] bg-white p-4 shadow-sm">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F1FAF7] text-[#1E5B4F]">
        {card.icon}
      </div>
      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
        {card.label}
      </p>
      <p className="mt-1 text-2xl font-black text-[#070B1F]">{card.value}</p>
    </article>
  );
}

function OwnerInsights({ insights }) {
  return (
    <section className="rounded-[1.5rem] border border-[#E8DFD2] bg-white p-4 shadow-sm sm:rounded-[2rem] sm:p-6">
      <h2 className="flex items-center gap-2 text-xl font-bold text-[#1F2933]">
        <TrendingDown size={21} />
        Simple insights
      </h2>
      <p className="mt-1 text-sm leading-6 text-slate-500">
        Rule-based notes from the selected time range.
      </p>

      {insights.length === 0 ? (
        <div className="mt-4 rounded-3xl border border-dashed border-slate-300 p-6 text-center">
          <h3 className="text-lg font-bold text-[#1F2933]">
            No insights yet
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            Insights will appear after your listings receive views and contact actions.
          </p>
        </div>
      ) : (
        <div className="mt-4 grid gap-3">
          {insights.map((insight) => (
            <article
              key={insight.title}
              className="rounded-3xl border border-[#DDECE7] bg-[#F1FAF7] p-4"
            >
              <h3 className="font-bold text-[#123C35]">{insight.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {insight.text}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function ListingPerformance({ listings }) {
  return (
    <section className="rounded-[1.5rem] border border-[#E8DFD2] bg-white p-4 shadow-sm sm:rounded-[2rem] sm:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-[#1F2933]">
            Listing performance
          </h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">
            Analytics for listings connected to your owner account.
          </p>
        </div>
        <p className="w-fit rounded-full bg-[#F1FAF7] px-4 py-2 text-sm font-bold text-[#1E5B4F]">
          {listings.length} listings
        </p>
      </div>

      {listings.length === 0 ? (
        <div className="mt-5 rounded-3xl border border-dashed border-slate-300 p-8 text-center">
          <h3 className="text-lg font-bold text-[#1F2933]">
            No listing analytics yet
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            List or connect a PG to start seeing views, calls, WhatsApp clicks, saves, and requests.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-5 hidden overflow-x-auto md:block">
            <table className="w-full min-w-[980px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E8DFD2] text-xs uppercase tracking-wide text-slate-500">
                  <th className="py-3 pr-4">Listing</th>
                  <th className="py-3 pr-4">Institution</th>
                  <th className="py-3 pr-4">Unique</th>
                  <th className="py-3 pr-4">Opens</th>
                  <th className="py-3 pr-4">First opens</th>
                  <th className="py-3 pr-4">Calls</th>
                  <th className="py-3 pr-4">WhatsApp</th>
                  <th className="py-3 pr-4">Saves</th>
                  <th className="py-3 pr-4">Callbacks</th>
                  <th className="py-3 pr-4">Requests</th>
                  <th className="py-3 pr-4">Rate</th>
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
                    <MetricCell value={listing.uniqueViews} />
                    <MetricCell value={listing.totalViews} />
                    <MetricCell value={listing.firstOpenCount} />
                    <MetricCell value={listing.callClicks} />
                    <MetricCell value={listing.whatsappClicks} />
                    <MetricCell value={listing.saveClicks} />
                    <MetricCell value={listing.callbackRequests} />
                    <MetricCell value={listing.contactRequests} />
                    <td className="py-4 pr-4 font-black text-[#1E5B4F]">
                      {formatPercent(listing.contactRate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 grid gap-3 md:hidden">
            {listings.map((listing) => (
              <OwnerListingMetricCard key={listing.listingId} listing={listing} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function OwnerListingMetricCard({ listing }) {
  return (
    <article className="rounded-3xl border border-[#E8DFD2] bg-[#FFF8EF] p-4">
      <h3 className="font-bold text-[#070B1F]">{listing.listingName || "Listing"}</h3>
      <p className="mt-1 text-xs font-semibold text-slate-500">
        {listing.institutionId || "Not set"} | {listing.area || "Area not set"}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
        <SmallMetric label="Unique views" value={listing.uniqueViews} />
        <SmallMetric label="Total opens" value={listing.totalViews} />
        <SmallMetric label="Calls" value={listing.callClicks} />
        <SmallMetric label="WhatsApp" value={listing.whatsappClicks} />
        <SmallMetric label="Saves" value={listing.saveClicks} />
        <SmallMetric label="Requests" value={getLeadCount(listing)} />
      </div>

      <p className="mt-3 rounded-2xl bg-white px-3 py-2 text-sm font-black text-[#1E5B4F]">
        Contact rate: {formatPercent(listing.contactRate)}
      </p>
    </article>
  );
}

function SmallMetric({ label, value }) {
  return (
    <div className="rounded-2xl bg-white p-3">
      <p className="text-lg font-black text-[#1F2933]">{formatNumber(value)}</p>
      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">
        {label}
      </p>
    </div>
  );
}

function MetricCell({ value }) {
  return <td className="py-4 pr-4 font-bold">{formatNumber(value)}</td>;
}

export default OwnerAnalytics;

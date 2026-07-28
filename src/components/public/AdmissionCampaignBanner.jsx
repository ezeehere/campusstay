import { CalendarCheck } from "lucide-react";

function AdmissionCampaignBanner({ campaign, onActionClick }) {
  if (!campaign?.active || !Array.isArray(campaign.actions)) return null;

  return (
    <aside
      aria-label={campaign.label}
      className="relative overflow-hidden rounded-2xl bg-[#070B1F] px-3.5 py-3 text-white shadow-lg shadow-slate-950/10 sm:px-4 sm:py-3.5 lg:px-5"
    >
      <div
        aria-hidden="true"
        className="absolute -right-10 top-0 h-full w-28 skew-x-[-18deg] bg-[#DDF56C]/15"
      />

      <div className="relative flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 gap-3 lg:items-center">
          <div
            aria-hidden="true"
            className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#DDF56C] text-[#070B1F] sm:flex"
          >
            <CalendarCheck size={18} />
          </div>

          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.18em] text-[#DDF56C]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#DDF56C]" aria-hidden="true" />
              {campaign.label}
            </p>

            <div className="mt-1 flex flex-col gap-1 lg:flex-row lg:items-baseline lg:gap-3">
              <h2 className="text-[1.45rem] font-black leading-tight tracking-tight text-white sm:text-2xl">
                {campaign.headline}
              </h2>

              <p className="max-w-2xl text-sm font-semibold leading-5 text-slate-300">
                {campaign.description}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
          {campaign.actions.map((action) => (
            <button
              key={action.institutionId}
              type="button"
              onClick={() => onActionClick(action.institutionId)}
              className="rounded-xl border border-[#DDF56C]/70 bg-[#DDF56C] px-3 py-2 text-sm font-black text-[#070B1F] transition hover:bg-white focus:outline-none focus:ring-2 focus:ring-[#DDF56C] focus:ring-offset-2 focus:ring-offset-[#070B1F] sm:px-4"
            >
              {action.label}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}

export default AdmissionCampaignBanner;
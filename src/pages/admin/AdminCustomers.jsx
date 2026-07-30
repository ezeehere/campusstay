import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import {
    ArrowLeft,
    Eye,
    Heart,
    Loader2,
    MapPin,
    MessageCircle,
    Phone,
    Search,
    Share2,
    Trash2,
    UserRound,
} from "lucide-react";

import {
    deleteCustomerAndActivity,
    getAdminCustomerAnalytics,
} from "../../firebase/customerAnalytics";
import {
    DOT,
    RUPEE,
    getActivityLabel,
    getActivitySubtitle,
    normalizeActivityType,
    normalizeDisplayText,
} from "../../utils/activityFormatter";

function formatDateFromSeconds(seconds) {
    if (!seconds) return "No activity yet";

    return new Date(seconds * 1000).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function formatConsentDate(value) {
    const seconds = value?.seconds;

    if (!seconds) return "Not accepted";

    return new Date(seconds * 1000).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function getPreferredAreasText(customer) {
    if (Array.isArray(customer.preferredAreas) && customer.preferredAreas.length > 0) {
        return customer.preferredAreas.join(", ");
    }

    return customer.preferredArea || "Any";
}

function getCustomerCardPreferenceRows(customer) {
    return [
        {
            label: "Institution",
            value: customer.institutionName || customer.college || "Not set",
        },
        {
            label: "Gender",
            value: customer.gender || "Not set",
        },
        {
            label: "Budget",
            value: `${customer.budgetMin ? `${RUPEE}${customer.budgetMin}` : "Any"} - ${customer.budgetMax ? `${RUPEE}${customer.budgetMax}` : "Any"}`,
        },
        {
            label: "Area",
            value: getPreferredAreasText(customer),
        },
        {
            label: "Stay Type",
            value: customer.preferredStayType || "PG or Room",
        },
        {
            label: "Move-in",
            value: customer.moveInTime || "Not set",
        },
    ];
}

function getPreferenceRows(customer) {
    return [
        {
            label: "Institution",
            value: customer.institutionName || customer.college || "Not set",
        },
        {
            label: "Gender / Stay Suitable For",
            value: customer.gender || "Not set",
        },
        {
            label: "Budget",
            value: `${customer.budgetMin ? `${RUPEE}${customer.budgetMin}` : "Any"} - ${customer.budgetMax ? `${RUPEE}${customer.budgetMax}` : "Any"}`,
        },
        {
            label: "Preferred Areas",
            value: getPreferredAreasText(customer),
        },
        {
            label: "Preferred Stay Type",
            value: customer.preferredStayType || "PG or Room",
        },
        {
            label: "Food Required",
            value: customer.foodRequired || "Not set",
        },
        {
            label: "Room Sharing Preference",
            value: customer.preferredRoomType || "Not set",
        },
        {
            label: "Move-in Time",
            value: customer.moveInTime || "Not set",
        },
        {
            label: "Terms Accepted",
            value: customer.termsAccepted ? "Accepted" : "Not accepted",
        },
        {
            label: "Terms Accepted At",
            value: formatConsentDate(customer.termsAcceptedAt),
        },
        {
            label: "Privacy Accepted",
            value: customer.privacyAccepted ? "Accepted" : "Not accepted",
        },
        {
            label: "Privacy Accepted At",
            value: formatConsentDate(customer.privacyAcceptedAt),
        },
    ];
}

function AdminCustomers() {
    const [customers, setCustomers] = useState([]);
    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [deletingCustomerId, setDeletingCustomerId] = useState("");

    async function loadCustomers() {
        try {
            setLoading(true);
            const data = await getAdminCustomerAnalytics();
            setCustomers(data);
        } catch (error) {
            console.error(error);
            alert("Could not load customer analytics.");
        } finally {
            setLoading(false);
        }
    }


    async function handleDeleteCustomer(customer) {
        const studentId = customer.uid || customer.id;
        const customerName = customer.fullName || customer.email || "this customer";

        if (!studentId) {
            alert("Student ID missing. Could not delete customer.");
            return;
        }

        const confirmed = window.confirm(
            "Delete " + customerName + " and their saved listings, leads, and activity? This cannot be undone."
        );

        if (!confirmed) return;

        try {
            setDeletingCustomerId(studentId);
            const result = await deleteCustomerAndActivity(studentId);

            setSelectedCustomer(null);
            await loadCustomers();
            alert("Customer deleted successfully. Removed " + result.deletedCount + " records.");
        } catch (error) {
            console.error(error);
            alert(error.message || "Could not delete customer.");
        } finally {
            setDeletingCustomerId("");
        }
    }
    useEffect(() => {
        loadCustomers();
    }, []);

    const filteredCustomers = useMemo(() => {
        const cleanSearch = search.toLowerCase().trim();

        if (!cleanSearch) return customers;

        return customers.filter((customer) =>
            customer.searchText.includes(cleanSearch)
        );
    }, [customers, search]);

    const totals = useMemo(() => {
        return {
            students: customers.length,
            saved: customers.reduce((sum, item) => sum + item.stats.saved, 0),
            views: customers.reduce((sum, item) => sum + item.stats.views, 0),
            calls: customers.reduce((sum, item) => sum + item.stats.calls, 0),
            whatsapp: customers.reduce((sum, item) => sum + item.stats.whatsapp, 0),
            leads: customers.reduce(
                (sum, item) => sum + item.stats.callbackRequests,
                0
            ),
        };
    }, [customers]);

    if (loading) {
        return (
            <main className="cs-page flex min-h-screen items-center justify-center px-4 text-slate-600">
                <div className="flex items-center gap-3 rounded-3xl bg-white px-5 py-4 shadow-sm">
                    <Loader2 className="animate-spin" size={20} />
                    Loading customers...
                </div>
            </main>
        );
    }

    return (
        <main className="cs-page min-h-screen px-3 py-3 sm:px-6 sm:py-4 lg:px-8">
            <div className="mx-auto w-full max-w-7xl overflow-x-hidden">
                <header className="rounded-[1.35rem] bg-[#1E5B4F] p-4 text-white shadow-sm sm:rounded-[2rem] sm:p-7">
                    <Link
                        to="/admin/dashboard"
                        className="inline-flex items-center gap-2 text-sm font-bold text-white/85"
                    >
                        <ArrowLeft size={16} />
                        Back to admin dashboard
                    </Link>

                    <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                        <div className="min-w-0">
                            <p className="w-fit rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold uppercase tracking-wide">
                                Customer analytics
                            </p>

                            <h1 className="mt-3 text-2xl font-bold leading-tight sm:text-4xl">
                                Registered Students
                            </h1>

                            <p className="mt-2 max-w-2xl text-sm leading-6 text-white/80 sm:text-base">
                                See student preferences, saved PGs, listing activity, contact
                                clicks, and callback requests.
                            </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:min-w-[520px]">
                            <TopStat label="Students" value={totals.students} icon={<UserRound size={14} />} />
                            <TopStat label="Saved" value={totals.saved} icon={<Heart size={14} />} />
                            <TopStat label="Views" value={totals.views} icon={<Eye size={14} />} />
                            <TopStat label="Calls" value={totals.calls} icon={<Phone size={14} />} />
                            <TopStat label="WhatsApp" value={totals.whatsapp} icon={<MessageCircle size={14} />} />
                            <TopStat label="Leads" value={totals.leads} icon={<Phone size={14} />} />
                        </div>
                    </div>
                </header>

                <section className="mt-4 rounded-[1.5rem] border border-[#E8DFD2] bg-white p-3 shadow-sm sm:rounded-[2rem] sm:p-6">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div className="min-w-0">
                            <h2 className="text-lg font-bold text-[#1F2933] sm:text-xl">
                                Customer list
                            </h2>
                            <p className="mt-1 break-all text-sm text-slate-500">
                                Open a student profile to view saved listings and activity.
                            </p>
                        </div>

                        <div className="relative">
                            <Search
                                size={18}
                                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                            />

                            <input
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search name, email, phone, area..."
                                className="h-11 w-full rounded-2xl border border-[#E8DFD2] bg-[#FFF8EF] pl-11 pr-4 text-sm outline-none focus:border-[#1E5B4F] lg:h-12 lg:w-80"
                            />
                        </div>
                    </div>

                    {filteredCustomers.length === 0 ? (
                        <div className="mt-5 rounded-3xl border border-dashed border-slate-300 p-8 text-center">
                            <h3 className="text-base font-bold text-[#1F2933] sm:text-lg">
                                No customers found
                            </h3>
                            <p className="mt-2 text-sm text-slate-500">
                                Try another search keyword.
                            </p>
                        </div>
                    ) : (
                        <div className="mt-3 grid gap-2 sm:mt-4 sm:gap-3 md:grid-cols-2 xl:grid-cols-3">
                            {filteredCustomers.map((customer) => (
                                <CustomerCard
                                    key={customer.id}
                                    customer={customer}
                                    onOpen={() => setSelectedCustomer(customer)}
                                />
                            ))}
                        </div>
                    )}
                </section>

                {selectedCustomer && (
                    <CustomerDetailsModal
                        customer={selectedCustomer}
                        deleting={deletingCustomerId === (selectedCustomer.uid || selectedCustomer.id)}
                        onClose={() => setSelectedCustomer(null)}
                        onDelete={handleDeleteCustomer}
                    />
                )}
            </div>
        </main>
    );
}

function TopStat({ label, value, icon }) {
    return (
        <div className="rounded-2xl bg-white/10 p-2 sm:p-3">
            <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white sm:h-7 sm:w-7">
                    {icon}
                </span>
                <p className="text-[10px] font-bold uppercase tracking-wide text-white/60 sm:text-xs">
                    {label}
                </p>
            </div>
            <p className="mt-1 text-xl font-bold text-white sm:text-2xl">{value}</p>
        </div>
    );
}

function CustomerCard({ customer, onOpen }) {
    return (
        <article className="rounded-[1.35rem] border border-[#E8DFD2] bg-white p-3 shadow-sm sm:rounded-[1.5rem] sm:p-4">
            <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F6F1E8] text-[#1E5B4F] sm:h-11 sm:w-11">
                    <UserRound size={21} />
                </div>

                <div className="min-w-0 flex-1">
                    <h3 className="line-clamp-1 text-base font-bold text-[#1F2933] sm:text-lg">
                        {customer.fullName || "Student"}
                    </h3>

                    <p className="mt-1 line-clamp-2 break-all text-sm text-slate-500" title={customer.email || "No email"}>
                        {customer.email || "No email"}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                        Last active: {formatDateFromSeconds(customer.lastActiveSeconds)}
                    </p>
                </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
                <MiniStat label="Saved" value={customer.stats.saved} />
                <MiniStat label="Views" value={customer.stats.views} />
                <MiniStat label="Calls" value={customer.stats.calls} />
                <MiniStat label="WhatsApp" value={customer.stats.whatsapp} />
                <MiniStat label="Map" value={customer.stats.maps} />
                <MiniStat label="Leads" value={customer.stats.callbackRequests} />
            </div>

            <div className="mt-3 rounded-2xl bg-[#FFF8EF] p-2.5 text-sm text-slate-600">
                <CustomerPreferenceSummary customer={customer} compact />
            </div>

            <button
                type="button"
                onClick={onOpen}
                className="mt-3 w-full rounded-2xl bg-[#1E5B4F] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#123C35]"
            >
                View customer details
            </button>
        </article>
    );
}

function MiniStat({ label, value }) {
    return (
        <div className="rounded-xl bg-[#F6F1E8] p-2 text-center sm:rounded-2xl">
            <p className="text-sm font-bold text-[#1F2933] sm:text-base">{value}</p>
            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                {label}
            </p>
        </div>
    );
}

function CustomerDetailsModal({ customer, deleting, onClose, onDelete }) {
    return (
        <div className="fixed inset-0 z-[999] flex items-end justify-center overflow-x-hidden bg-[#070B1F]/50 px-2 pb-2 sm:items-center sm:p-4">
            <div className="max-h-[94dvh] w-full max-w-5xl overflow-y-auto rounded-t-[1.4rem] bg-white shadow-2xl sm:max-h-[92vh] sm:rounded-[1.7rem]">
                <div className="sticky top-0 z-10 border-b border-[#E8DFD2] bg-[#FFF8EF] px-4 py-3 sm:px-5 sm:py-4">
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-xs font-bold uppercase tracking-wide text-[#1E5B4F]">
                                Customer profile
                            </p>

                            <h2 className="mt-1 text-xl font-bold text-[#1F2933] sm:text-2xl">
                                {customer.fullName || "Student"}
                            </h2>

                            <p className="mt-1 break-all text-sm text-slate-500">
                                {[normalizeDisplayText(customer.email || "No email"), normalizeDisplayText(customer.phone || "No phone")].filter(Boolean).join(` ${DOT} `)}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            className="shrink-0 rounded-2xl border border-[#E8DFD2] bg-white px-3 py-2 text-sm font-bold text-slate-700 sm:px-4"
                        >
                            Close
                        </button>
                    </div>
                </div>

                <div className="grid gap-3 p-3 sm:gap-5 sm:p-5 lg:grid-cols-[0.9fr_1.1fr]">
                    <section className="rounded-[1.25rem] border border-[#E8DFD2] bg-white p-3 sm:rounded-[1.5rem] sm:p-4">
                        <h3 className="text-base font-bold text-[#1F2933] sm:text-lg">
                            Preferences
                        </h3>

                        <CustomerPreferenceSummary customer={customer} />
                    </section>

                    <section className="rounded-[1.25rem] border border-[#E8DFD2] bg-white p-3 sm:rounded-[1.5rem] sm:p-4">
                        <h3 className="text-base font-bold text-[#1F2933] sm:text-lg">
                            Activity summary
                        </h3>

                        <div className="mt-3 grid grid-cols-3 gap-2">
                            <MiniStat label="Saved" value={customer.stats.saved} />
                            <MiniStat label="Views" value={customer.stats.views} />
                            <MiniStat label="Calls" value={customer.stats.calls} />
                            <MiniStat label="WhatsApp" value={customer.stats.whatsapp} />
                            <MiniStat label="Map" value={customer.stats.maps} />
                            <MiniStat label="Leads" value={customer.stats.callbackRequests} />
                        </div>
                    </section>

                    <section className="rounded-[1.25rem] border border-[#E8DFD2] bg-white p-3 sm:rounded-[1.5rem] sm:p-4 lg:col-span-2">
                        <h3 className="flex items-center gap-2 text-base font-bold text-[#1F2933] sm:text-lg">
                            <Heart size={19} />
                            Saved listings
                        </h3>

                        <div className="mt-3 grid gap-2 sm:mt-4 sm:gap-3">
                            {customer.savedListings.length === 0 ? (
                                <p className="text-sm text-slate-500">No saved listings.</p>
                            ) : (
                                customer.savedListings.map((item) => (
                                    <SmallListingRow key={item.id} item={item} />
                                ))
                            )}
                        </div>
                    </section>

                    <section className="rounded-[1.25rem] border border-[#E8DFD2] bg-white p-3 sm:rounded-[1.5rem] sm:p-4 lg:col-span-2">
                        <h3 className="flex items-center gap-2 text-base font-bold text-[#1F2933] sm:text-lg">
                            <Eye size={19} />
                            Recent activity
                        </h3>

                        <div className="mt-3 grid gap-2 sm:mt-4 sm:gap-3">
                            {customer.analyticsEvents.length === 0 ? (
                                <p className="text-sm text-slate-500">No activity yet.</p>
                            ) : (
                                customer.analyticsEvents.slice(0, 20).map((event) => (
                                    <ActivityRow key={event.id} event={event} />
                                ))
                            )}
                        </div>
                    </section>

                    <section className="rounded-[1.25rem] border border-[#E8DFD2] bg-white p-3 sm:rounded-[1.5rem] sm:p-4 lg:col-span-2">
                        <h3 className="text-base font-bold text-[#1F2933] sm:text-lg">
                            Consented callback leads
                        </h3>

                        <div className="mt-4 grid gap-3 md:grid-cols-2">
                            {customer.callbackLeads.length === 0 ? (
                                <p className="text-sm text-slate-500">
                                    No callback requests yet.
                                </p>
                            ) : (
                                customer.callbackLeads.map((lead) => (
                                    <LeadCard key={lead.id} lead={lead} />
                                ))
                            )}
                        </div>
                    </section>
                    <section className="rounded-[1.25rem] border border-red-200 bg-red-50 p-3 sm:rounded-[1.5rem] sm:p-4 lg:col-span-2">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0">
                                <h3 className="text-lg font-bold text-red-900">
                                    Delete customer
                                </h3>
                                <p className="mt-1 text-sm leading-6 text-red-700">
                                    Removes this student profile, saved listings, leads, and activity logs. Listings, owners, and admin accounts are not deleted.
                                </p>
                            </div>

                            <button
                                type="button"
                                disabled={deleting}
                                onClick={() => onDelete(customer)}
                                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-red-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {deleting ? (
                                    <Loader2 className="animate-spin" size={17} />
                                ) : (
                                    <Trash2 size={17} />
                                )}
                                {deleting ? "Deleting..." : "Delete customer"}
                            </button>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
}

function CustomerPreferenceSummary({ customer, compact = false }) {
    const rows = compact
        ? getCustomerCardPreferenceRows(customer)
        : getPreferenceRows(customer);

    if (compact) {
        return (
            <div className="grid grid-cols-2 gap-2">
                {rows.map((row) => (
                    <div key={row.label} className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                            {row.label}
                        </p>
                        <p className="mt-0.5 line-clamp-2 break-words text-xs font-bold leading-4 text-[#1F2933]">
                            {row.value}
                        </p>
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="mt-3 grid gap-2 text-sm sm:mt-4 sm:gap-3">
            {rows.map((row) => (
                <InfoRow key={row.label} label={row.label} value={row.value} />
            ))}
        </div>
    );
}

function InfoRow({ label, value }) {
    return (
        <div className="flex flex-col gap-1 rounded-2xl bg-[#FFF8EF] px-3 py-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3 sm:px-4 sm:py-3">
            <p className="text-slate-500">{label}</p>
            <p className="break-words font-bold text-[#1F2933] sm:text-right">{value}</p>
        </div>
    );
}

function SmallListingRow({ item }) {
    const listingName = normalizeDisplayText(
        item.listingName || item.propertyName || item.listingTitle || "Saved listing"
    );
    const area = normalizeDisplayText(item.area || item.listingArea || item.location || "");
    const rentText = item.rent || item.rent === 0 ? `${RUPEE}${item.rent}` : "";
    const subtitle = [area, rentText].filter(Boolean).join(` ${DOT} `);

    return (
        <div className="flex items-center gap-3 rounded-2xl bg-[#FFF8EF] p-2.5 sm:p-3">
            {item.image ? (
                <img
                    src={item.image}
                    alt={listingName}
                    className="h-12 w-14 rounded-xl object-cover"
                />
            ) : (
                <div className="h-12 w-14 rounded-xl bg-[#F6F1E8]" />
            )}

            <div className="min-w-0">
                <p className="line-clamp-1 text-sm font-bold text-[#1F2933]">
                    {listingName}
                </p>
                {subtitle && (
                    <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
                )}
            </div>
        </div>
    );
}

function ActivityRow({ event }) {
    const eventType = normalizeActivityType(event.eventType);
    const subtitle = getActivitySubtitle(event);
    const iconMap = {
        listing_view: Eye,
        view_details: Eye,
        view_listing: Eye,
        listing_viewed: Eye,
        save: Heart,
        save_listing: Heart,
        listing_saved: Heart,
        unsave_listing: Heart,
        share_click: Share2,
        listing_share: Share2,
        call_click: Phone,
        phone_click: Phone,
        whatsapp_click: MessageCircle,
        map_click: MapPin,
        callback_request: Phone,
        contact_request: Phone,
        report_listing: Eye,
    };
    const ActivityIcon = iconMap[eventType] || Eye;

    return (
        <div className="flex items-start gap-2.5 rounded-2xl bg-[#FFF8EF] p-2.5 sm:gap-3 sm:p-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#1E5B4F]">
                <ActivityIcon size={16} />
            </div>

            <div className="min-w-0">
                <p className="text-sm font-bold text-[#1F2933]">
                    {getActivityLabel(event.eventType)}
                </p>
                {subtitle && (
                    <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                        {subtitle}
                    </p>
                )}
            </div>
        </div>
    );
}

function LeadCard({ lead }) {
    const listingName = normalizeDisplayText(lead.listingName || "Listing");
    const listingArea = normalizeDisplayText(lead.listingArea || lead.area || "");
    const rentText =
        lead.listingRent || lead.listingRent === 0 ? `${RUPEE}${lead.listingRent}` : "";
    const subtitle = [listingArea, rentText].filter(Boolean).join(` ${DOT} `);

    return (
        <div className="rounded-2xl border border-[#E8DFD2] bg-[#FFF8EF] p-3 sm:p-4">
            <p className="text-sm font-bold text-[#1F2933]">
                {listingName}
            </p>

            {subtitle && (
                <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
            )}

            <div className="mt-3 grid gap-2 text-sm">
                <p>
                    <span className="font-bold text-[#1F2933]">Phone:</span>{" "}
                    {lead.studentPhone}
                </p>
                <p>
                    <span className="font-bold text-[#1F2933]">Status:</span>{" "}
                    {lead.status}
                </p>
            </div>
        </div>
    );
}

export default AdminCustomers;


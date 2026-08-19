import { useEffect, useState } from "react";
import {
  MapPin,
  ArrowRight,
  Search,
  ShieldCheck,
  MessageCircle,
  IndianRupee,
  Camera,
  Home,
  Users,
  Clock,
  Star,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import mascot from "../../assets/mascot.png";
import logo from "../../assets/campusstay-logo.jpeg";
import hero from "../../assets/jist-hero.png";
import jist from "../../assets/jist.png";
import jec from "../../assets/jec.png";
import ayush from "../../assets/ayush.png";
import kaziranga from "../../assets/kaziranga.png";
import jistLogo from "../../assets/jist-logo.png";

export default function LandingPage() {
  const colleges = [
    { name: "JIST", image: jist },
    { name: "JEC", image: jec },
    { name: "AYUSH Pharmacy", image: ayush },
    { name: "Kaziranga ITI", image: kaziranga },
  ];

  const infinite = [...colleges, ...colleges];

  const [active, setActive] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActive((p) => (p + 1) % colleges.length);
    }, 3500);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="bg-white text-slate-900">

      {/* HERO */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 pt-8 pb-12">

        <div className="grid lg:grid-cols-2 gap-12 items-center">

          <div>

            <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-2 text-blue-700 text-sm font-medium border border-blue-100">
              <MapPin size={16} />
              Starting in Jorhat, Assam
            </div>

            <h1 className="mt-8 text-5xl lg:text-6xl font-extrabold leading-tight tracking-tight">
              Find a verified stay
              <br />
              near <span className="text-blue-600">your campus.</span>
            </h1>

            <p className="mt-6 text-lg text-slate-600 leading-8 max-w-xl">
              CampusStay helps students find safe, verified PGs and rooms with
              real photos and direct owner contact.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">

              <button className="bg-blue-600 hover:bg-blue-700 transition px-6 py-4 rounded-xl text-white font-semibold flex items-center gap-2 shadow-lg shadow-blue-200">
                Explore Stays
                <ArrowRight size={18} />
              </button>

              <button className="border border-slate-200 hover:border-blue-200 hover:bg-blue-50 transition px-6 py-4 rounded-xl font-semibold text-slate-700 flex items-center gap-2">
                How it Works
                <ArrowRight size={18} />
              </button>

            </div>

            <div className="mt-10 flex items-center gap-4">

              <div className="flex -space-x-3">
                {[1, 2, 3, 4].map((n) => (
                  <img
                    key={n}
                    src={`https://i.pravatar.cc/100?img=${n + 10}`}
                    className="w-11 h-11 rounded-full border-2 border-white shadow-sm"
                  />
                ))}
              </div>

              <div>
                <p className="font-semibold text-slate-900">
                  Trusted by JIST students
                </p>
                <p className="text-slate-500 text-sm">
                  50+ students already found their stay
                </p>
              </div>

            </div>

          </div>

          <div className="relative">

            <img
              src={hero}
              className="rounded-[28px] h-[540px] object-cover w-full shadow-2xl shadow-slate-300/40"
            />

            <div className="absolute bottom-8 left-8 bg-white rounded-2xl p-5 shadow-xl flex gap-4 max-w-sm border border-slate-100">

              <img src={jistLogo} className="w-16 h-16 object-contain" />

              <div>
                <h3 className="font-bold leading-6">
                  Jorhat Institute of Science and Technology (JIST)
                </h3>
                <p className="text-blue-600 text-sm font-semibold mt-1">
                  Our first launch area
                </p>
              </div>

            </div>

            <img
              src={mascot}
              className="absolute bottom-4 right-4 w-44 drop-shadow-xl"
            />

          </div>

        </div>

      </section>

      {/* CAMPUS INFINITE SCROLL */}
      <section className="overflow-hidden pb-10">

        <div className="flex animate-[scroll_22s_linear_infinite] gap-4 w-max px-6">

          {infinite.map((c, i) => (
            <div
              key={i}
              className="relative w-48 h-32 rounded-2xl overflow-hidden flex-shrink-0 group"
            >
              <img
                src={c.image}
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

              <p className="absolute bottom-3 left-3 text-white font-bold text-sm">
                {c.name}
              </p>
            </div>
          ))}

        </div>

      </section>

      {/* FEATURES */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 pb-16">

        <div className="grid grid-cols-2 lg:grid-cols-4 bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">

          {[
            {
              icon: ShieldCheck,
              title: "Verified Listings",
              text: "Every listing is reviewed before it goes live.",
            },
            {
              icon: IndianRupee,
              title: "Zero Broker Fee",
              text: "Students don't pay brokerage fees.",
            },
            {
              icon: MessageCircle,
              title: "Direct Contact",
              text: "Call or WhatsApp owners directly.",
            },
            {
              icon: Camera,
              title: "Real Photos",
              text: "See rooms before deciding.",
            },
          ].map((item, i) => (
            <div
              key={i}
              className="p-8 border-r last:border-r-0 border-slate-100"
            >
              <item.icon className="text-blue-600" size={34} />

              <h3 className="mt-5 font-bold">{item.title}</h3>

              <p className="mt-2 text-sm text-slate-500 leading-6">
                {item.text}
              </p>
            </div>
          ))}

        </div>

      </section>

      {/* EXPLORE BY COLLEGE */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 pb-20">

        <div className="flex justify-between items-center mb-8">

          <h2 className="text-3xl font-bold">Explore by College</h2>

          <div className="flex gap-2">
            <button
              onClick={() =>
                setActive((active - 1 + colleges.length) % colleges.length)
              }
              className="w-11 h-11 rounded-full border hover:bg-slate-50"
            >
              <ChevronLeft className="mx-auto" />
            </button>

            <button
              onClick={() => setActive((active + 1) % colleges.length)}
              className="w-11 h-11 rounded-full border hover:bg-slate-50"
            >
              <ChevronRight className="mx-auto" />
            </button>
          </div>

        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">

          {colleges.map((c, i) => (
            <div
              key={i}
              className={`rounded-3xl overflow-hidden bg-white border transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
                active === i ? "ring-2 ring-blue-200" : ""
              }`}
            >
              <img src={c.image} className="h-48 w-full object-cover" />

              <div className="p-6">

                <h3 className="font-bold text-xl">{c.name}</h3>

                <p className="mt-2 text-blue-600 text-sm font-semibold">
                  ● Live Now
                </p>

              </div>
            </div>
          ))}

        </div>

      </section>

      {/* HOW IT WORKS */}
      <section className="max-w-6xl mx-auto px-6 pb-20">

        <h2 className="text-3xl font-bold text-center mb-14">
          How CampusStay Works
        </h2>

        <div className="grid md:grid-cols-3 gap-10 relative">

          <div className="hidden md:block absolute left-1/3 right-1/3 top-10 border-t-2 border-dashed border-blue-200" />

          {[
            {
              icon: Search,
              title: "Search",
              text: "Pick your college and filter by budget, food, and room type.",
            },
            {
              icon: ShieldCheck,
              title: "Compare",
              text: "Compare verified rooms, photos, rent, and facilities.",
            },
            {
              icon: MessageCircle,
              title: "Connect",
              text: "Contact the owner directly and book your stay.",
            },
          ].map((s, i) => (
            <div key={i} className="text-center relative">

              <div className="mx-auto w-20 h-20 rounded-full bg-blue-50 flex items-center justify-center shadow-sm border border-blue-100 relative">

                <div className="absolute -top-3 -left-2 w-8 h-8 rounded-full bg-blue-600 text-white text-sm font-bold flex items-center justify-center">
                  {i + 1}
                </div>

                <s.icon size={36} className="text-blue-600" />

              </div>

              <h3 className="mt-6 text-xl font-bold">{s.title}</h3>

              <p className="mt-3 text-slate-500 leading-7">{s.text}</p>

            </div>
          ))}

        </div>

      </section>

      {/* STATS */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 pb-20">

        <div className="grid grid-cols-2 lg:grid-cols-4 bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">

          {[
            { icon: Home, value: "50+", label: "Verified Stays" },
            { icon: Users, value: "30+", label: "PG Owners" },
            { icon: ShieldCheck, value: "100%", label: "Verified" },
            { icon: Clock, value: "24h", label: "Avg. Review Time" },
          ].map((s, i) => (
            <div key={i} className="p-8 text-center border-r last:border-r-0">

              <s.icon size={36} className="mx-auto text-blue-600" />

              <h3 className="mt-4 text-3xl font-bold">{s.value}</h3>

              <p className="text-slate-500">{s.label}</p>

            </div>
          ))}

        </div>

      </section>

      {/* OWNER CTA */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 pb-20">

        <div className="relative rounded-[28px] overflow-hidden bg-gradient-to-r from-[#021b5f] via-[#062a82] to-[#06368f] p-8 lg:p-10 flex flex-col lg:flex-row items-center justify-between">

          <div className="flex gap-5 items-center">

            <div className="w-20 h-20 rounded-full bg-white/10 flex items-center justify-center">
              <Home className="text-white" size={42} />
            </div>

            <div>

              <h3 className="text-white text-3xl font-bold">
                Have vacant rooms in your PG?
              </h3>

              <p className="text-blue-100 mt-2 max-w-lg">
                List your property on CampusStay and connect directly with
                verified students looking for accommodation.
              </p>

            </div>

          </div>

          <button className="mt-8 lg:mt-0 bg-white text-blue-700 font-bold px-6 py-4 rounded-xl shadow-lg hover:scale-105 transition flex items-center gap-2">
            List Your Property
            <ArrowRight size={18} />
          </button>

          <img
            src={mascot}
            className="absolute right-4 bottom-2 w-28 lg:w-32"
          />

        </div>

      </section>

      {/* TESTIMONIALS */}
      <section className="max-w-6xl mx-auto px-6 pb-20">

        <h2 className="text-3xl font-bold text-center mb-10">
          What Students Say
        </h2>

        <div className="grid md:grid-cols-2 gap-8">

          {[
            {
              name: "Rahul Sharma",
              college: "JIST Student",
              text: "Found a PG near Sotai in 10 minutes. Photos matched the real room.",
            },
            {
              name: "Priya Deka",
              college: "AYUSH Pharmacy Student",
              text: "Booked directly through WhatsApp without any hassle.",
            },
          ].map((t, i) => (
            <div
              key={i}
              className="rounded-3xl border border-slate-100 bg-white p-8 shadow-sm hover:shadow-lg transition"
            >
              <div className="flex text-amber-400 gap-1 mb-5">
                {[...Array(5)].map((_, j) => (
                  <Star key={j} fill="currentColor" size={20} />
                ))}
              </div>

              <p className="text-slate-600 leading-7">“{t.text}”</p>

              <div className="mt-6 flex items-center gap-3">
                <img
                  src={`https://i.pravatar.cc/100?img=${i + 30}`}
                  className="w-12 h-12 rounded-full"
                />

                <div>
                  <h4 className="font-bold">{t.name}</h4>
                  <p className="text-sm text-slate-500">{t.college}</p>
                </div>
              </div>

            </div>
          ))}

        </div>

      </section>

      {/* FINAL CTA */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 pb-12">

        <div className="rounded-[30px] bg-gradient-to-r from-slate-50 to-blue-50 border border-slate-100 p-8 flex flex-col lg:flex-row items-center justify-between">

          <div className="flex gap-5 items-center">

            <img src={mascot} className="w-24" />

            <div>

              <h3 className="text-3xl font-bold">
                Ready to find your room?
              </h3>

              <p className="text-slate-500 mt-2">
                Check updated seats and real photos near your campus today.
              </p>

            </div>

          </div>

          <button className="mt-6 lg:mt-0 bg-blue-600 hover:bg-blue-700 transition text-white px-7 py-4 rounded-xl font-semibold flex items-center gap-2 shadow-lg shadow-blue-200">
            Explore Stays
            <ArrowRight size={18} />
          </button>

        </div>

      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-100">

        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-8 flex flex-col lg:flex-row justify-between items-center gap-6">

          <div className="flex items-center gap-3">

            <img src={logo} className="w-11 h-11 rounded-full" />

            <span className="font-bold text-lg">CampusStay</span>

          </div>

          <div className="flex gap-8 text-slate-500 text-sm">

            <span>Home</span>
            <span>Browse Stays</span>
            <span>For Owners</span>
            <span>Check Status</span>
            <span>About</span>

          </div>

          <p className="text-sm text-slate-400">
            © 2026 CampusStay. All rights reserved.
          </p>

        </div>

      </footer>

      <style>{`
        @keyframes scroll {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }
      `}</style>

    </div>
  );
}
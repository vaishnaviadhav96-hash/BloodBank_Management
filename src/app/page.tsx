import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Droplet,
  Search,
  HeartHandshake,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Clock,
  BrainCircuit,
  Activity,
  PhoneCall,
  MapPin,
  ArrowRight,
  Sparkles,
  User,
  Send,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { HeroBloodIllustration } from "@/components/BloodIllustration";
import { EmergencyStripForm } from "@/components/EmergencyStripForm";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { SAMPLE_BLOOD_BANKS } from "@/data/mockData";
import { BLOOD_GROUPS } from "@/lib/utils";

const steps = [
  {
    step: "01",
    title: "Search or Request",
    description:
      "Patients or hospitals search for required blood groups by city or submit an emergency request in seconds.",
    icon: Search,
  },
  {
    step: "02",
    title: "AI Smart Matching",
    description:
      "Our network identifies nearest verified blood banks and eligible donors while factoring in regional demand.",
    icon: BrainCircuit,
  },
  {
    step: "03",
    title: "Instant Confirmation",
    description:
      "Blood banks confirm unit availability and dispatch readiness, reducing critical emergency wait times.",
    icon: CheckCircle2,
  },
  {
    step: "04",
    title: "Safe Transfusion & Tracking",
    description:
      "Every unit is tracked end-to-end with verified donor records and post-request status updates.",
    icon: HeartHandshake,
  },
];

const features = [
  {
    title: "AI Demand Prediction",
    description:
      "Forecasts regional blood group shortages ahead of time using historical trends and seasonal demand patterns.",
    icon: BrainCircuit,
  },
  {
    title: "24/7 Emergency Dispatch",
    description:
      "Priority routing for critical trauma and ICU cases so hospitals connect with available stock immediately.",
    icon: Clock,
  },
  {
    title: "Verified Blood Banks",
    description:
      "Every partner blood bank and hospital undergoes strict verification for safe, compliant transfusion standards.",
    icon: ShieldCheck,
  },
  {
    title: "Unified Donor Network",
    description:
      "Tracks donor eligibility windows automatically and notifies compatible donors when urgent shortages arise.",
    icon: Activity,
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#1E293B]">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200/70 bg-white">
          <Image
            src="/assets/Pastel Blood Donation Healthcare Background.webp"
            alt="Pastel blood donation healthcare background"
            fill
            priority
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-white/75 backdrop-blur-[1px]" />
          <div className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <Badge variant="primary" className="mb-4 px-3 py-1 text-xs">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI-Powered Emergency Healthcare Network
                </Badge>
                <h1 className="text-4xl font-extrabold tracking-tight text-[#1E293B] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
                  Every Drop Counts,{" "}
                  <span className="text-[#C62828]">Every Second Matters.</span>
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                  An intelligent blood availability network connecting donors, hospitals
                  and blood banks during critical emergencies.
                </p>

                {/* Primary Hero CTAs */}
                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <Link href="/find-blood">
                    <Button variant="primary" size="lg">
                      <Search className="h-4.5 w-4.5" />
                      Find Blood Now
                    </Button>
                  </Link>
                  <Link href="/register?role=donor">
                    <Button variant="outline" size="lg">
                      <HeartHandshake className="h-4.5 w-4.5 text-[#C62828]" />
                      Become a Donor
                    </Button>
                  </Link>
                  <Link href="/emergency-request">
                    <Button variant="danger" size="lg">
                      <AlertCircle className="h-4.5 w-4.5" />
                      Emergency Request
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <HeroBloodIllustration />
              </div>
            </div>
          </div>
        </section>

        {/* About Our Platform */}
        <section
          id="about"
          className="relative overflow-hidden border-b border-rose-100/70 bg-white py-20"
        >
          <Image
            src="/assets/Pastel Blood Donation Healthcare Background.webp"
            alt="Soft pastel healthcare background"
            fill
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-white/75 backdrop-blur-[1px]" />

          {/* Ambient animated background accents */}
          <div className="pointer-events-none absolute -left-16 top-16 h-64 w-64 rounded-full bg-rose-200/25 blur-3xl animate-pulse" />
          <div className="pointer-events-none absolute -right-16 bottom-16 h-64 w-64 rounded-full bg-red-200/25 blur-3xl animate-pulse" />

          <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <span className="inline-flex items-center gap-2 rounded-full border border-rose-200/80 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-[#C62828]">
                  <Activity className="h-3.5 w-3.5" />
                  About Our Platform
                </span>

                <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-[#1E293B] sm:text-4xl sm:leading-[1.18]">
                  Bridging Critical Gaps in{" "}
                  <span className="relative inline-block text-[#C62828]">
                    Emergency Blood Supply
                    <svg
                      viewBox="0 0 280 14"
                      className="mt-1 w-full h-3 text-[#C62828]"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M3 10C75 2 185 2 277 8"
                        stroke="currentColor"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </h2>

                <p className="mt-5 text-base leading-relaxed text-slate-600">
                  During medical emergencies, fragmented communication between hospitals,
                  blood banks, and voluntary donors creates delays. VitalDrop AI ensures
                  a seamless and reliable workflow by connecting donors, blood banks, and
                  hospitals in real-time.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-7">
                {/* Card 1: Instant Availability Lookup */}
                <Card hoverable className="border-rose-100/80 bg-white/95 shadow-md shadow-rose-100/40">
                  <CardContent className="flex items-center gap-4 p-5">
                    <div className="flex shrink-0 items-center pr-4 border-r border-slate-100">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-50">
                        <svg viewBox="0 0 40 40" className="h-8 w-8" aria-hidden="true">
                          <path
                            d="M17 6C17 6 9 15.2 9 21.5A8 8 0 0 0 25 21.5C25 15.2 17 6 17 6Z"
                            fill="#C62828"
                          />
                          <circle cx="26.5" cy="27.5" r="6.5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.5" />
                          <path
                            d="M26.5 24.5V27.5L28.5 28.8"
                            stroke="#FFFFFF"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            fill="none"
                          />
                        </svg>
                      </div>
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#1E293B]">
                        Instant Availability Lookup
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        Find nearby blood banks &amp; donors with real-time stock levels.
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Card 2: Predictive Shortage Alerts */}
                <Card hoverable className="border-rose-100/80 bg-white/95 shadow-md shadow-rose-100/40">
                  <CardContent className="flex items-center gap-4 p-5">
                    <div className="flex shrink-0 items-center pr-4 border-r border-slate-100">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-50">
                        <svg viewBox="0 0 40 40" className="h-8 w-8" aria-hidden="true">
                          <path
                            d="M20 8a1.8 1.8 0 0 1 1.8 1.8v.6a7.5 7.5 0 0 1 5.7 7.3v5.3l2.2 2.6a1 1 0 0 1-.8 1.6H11.1a1 1 0 0 1-.8-1.6l2.2-2.6v-5.3a7.5 7.5 0 0 1 5.7-7.3v-.6A1.8 1.8 0 0 1 20 8Z"
                            fill="#C62828"
                          />
                          <path
                            d="M20 29c-1.4 0-2.5 1-2.5 2.2 0 1.4 2.5 3.3 2.5 3.3s2.5-1.9 2.5-3.3c0-1.2-1.1-2.2-2.5-2.2Z"
                            fill="#DC2626"
                          />
                          <path d="M9 15c0-2.5 1.4-4.8 3.5-6" stroke="#FCA5A5" strokeWidth="1.8" strokeLinecap="round" fill="none" />
                          <path d="M31 15c0-2.5-1.4-4.8-3.5-6" stroke="#FCA5A5" strokeWidth="1.8" strokeLinecap="round" fill="none" />
                        </svg>
                      </div>
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#1E293B]">
                        Predictive Shortage Alerts
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        Get early alerts for potential blood shortages.
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Card 3: Priority Emergency Requests */}
                <Card hoverable className="border-rose-100/80 bg-white/95 shadow-md shadow-rose-100/40">
                  <CardContent className="flex items-center gap-4 p-5">
                    <div className="flex shrink-0 items-center pr-4 border-r border-slate-100">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-50">
                        <svg viewBox="0 0 40 40" className="h-8 w-8" aria-hidden="true">
                          <rect x="7" y="15" width="17" height="12" rx="2.5" fill="#C62828" />
                          <path d="M24 18h5.5l3.5 4.2V27h-9V18Z" fill="#DC2626" />
                          <rect x="25.5" y="19.5" width="4.2" height="3" rx="0.8" fill="#FFFFFF" />
                          <path d="M15.5 18.2v5.6M12.7 21h5.6" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
                          <circle cx="13" cy="28" r="2.8" fill="#1E293B" />
                          <circle cx="13" cy="28" r="1.2" fill="#FFFFFF" />
                          <circle cx="28" cy="28" r="2.8" fill="#1E293B" />
                          <circle cx="28" cy="28" r="1.2" fill="#FFFFFF" />
                          <path d="M15 11.5h3v2.5h-3z" fill="#EF4444" />
                          <path d="M16.5 8v2M12.5 9.5l1.4 1.4M20.5 9.5l-1.4 1.4" stroke="#EF4444" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                      </div>
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#1E293B]">
                        Priority Emergency Requests
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        Request blood for critical cases with higher priority.
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Card 4: Role-Based Portals */}
                <Card hoverable className="border-rose-100/80 bg-white/95 shadow-md shadow-rose-100/40">
                  <CardContent className="flex items-center gap-4 p-5">
                    <div className="flex shrink-0 items-center pr-4 border-r border-slate-100">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-50">
                        <svg viewBox="0 0 40 40" className="h-8 w-8" aria-hidden="true">
                          <path
                            d="M20 7L10 11.5v8c0 6.5 4.3 12.2 10 13.8 5.7-1.6 10-7.3 10-13.8v-8L20 7Z"
                            fill="#C62828"
                          />
                          <path
                            d="M20 14.5v9M15.5 19h9"
                            stroke="#FFFFFF"
                            strokeWidth="2.8"
                            strokeLinecap="round"
                          />
                        </svg>
                      </div>
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-[#1E293B]">
                        Role-Based Portals
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        Tailored experience for Patients, Donors, Blood Banks and System
                        Administrators.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="relative overflow-hidden border-y border-rose-100/80 bg-white py-20"
        >
          <Image
            src="/assets/Pastel Blood Donation Healthcare Background.webp"
            alt="Soft pastel healthcare workflow background"
            fill
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-white/75 backdrop-blur-[1px]" />

          {/* Ambient animated background accents */}
          <div className="pointer-events-none absolute -left-16 top-16 h-64 w-64 rounded-full bg-rose-200/25 blur-3xl animate-pulse" />
          <div className="pointer-events-none absolute -right-16 bottom-16 h-64 w-64 rounded-full bg-red-200/25 blur-3xl animate-pulse" />

          <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-rose-200/80 bg-rose-50 px-4 py-1.5 text-xs font-semibold text-[#C62828] shadow-xs">
                <Activity className="h-3.5 w-3.5" />
                Simple 4-Step Workflow
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#1E293B] sm:text-4xl">
                How <span className="text-[#C62828]">VitalDrop AI</span> Works
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Designed for speed and clarity when every minute matters.
              </p>
              <div className="mx-auto mt-4 h-1 w-12 rounded-full bg-[#C62828]" />
            </div>

            <div className="relative mt-14">
              {/* Connecting line behind cards on desktop */}
              <div className="pointer-events-none absolute left-0 right-0 top-1/2 hidden -translate-y-1/2 lg:block">
                <div className="mx-auto h-px w-[82%] bg-rose-200" />
              </div>

              <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
                {steps.map((item, idx) => (
                  <div key={item.step} className="relative flex flex-col">
                    {/* Top Numbered Circle */}
                    <div className="z-10 mx-auto -mb-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#C62828] text-xs font-bold text-white shadow-md ring-4 ring-white">
                      {item.step}
                    </div>

                    <Card
                      hoverable
                      className="relative flex-1 border-rose-100/90 bg-white/95 pt-6 text-center shadow-md shadow-rose-100/40"
                    >
                      <CardContent className="flex h-full flex-col items-center px-5 pb-6 pt-3">
                        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-rose-50">
                          {idx === 0 && (
                            <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden="true">
                              <path
                                d="M20 7C20 7 10 18.5 10 26.5A10 10 0 0 0 30 26.5C30 18.5 20 7 20 7Z"
                                fill="#C62828"
                              />
                              <circle cx="30" cy="29" r="7.5" fill="#FFFFFF" stroke="#B91C1C" strokeWidth="2.5" />
                              <path
                                d="M35.5 34.5L41 40"
                                stroke="#991B1B"
                                strokeWidth="3.2"
                                strokeLinecap="round"
                              />
                            </svg>
                          )}
                          {idx === 1 && (
                            <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden="true">
                              <path
                                d="M18 10V15M24 8V15M30 10V15M18 33V38M24 33V40M30 33V38M10 18H15M8 24H15M10 30H15M33 18H38M33 24H40M33 30H38"
                                stroke="#DC2626"
                                strokeWidth="2"
                                strokeLinecap="round"
                              />
                              <circle cx="18" cy="9" r="1.5" fill="#C62828" />
                              <circle cx="24" cy="7.5" r="1.5" fill="#C62828" />
                              <circle cx="30" cy="9" r="1.5" fill="#C62828" />
                              <circle cx="18" cy="39" r="1.5" fill="#C62828" />
                              <circle cx="24" cy="40.5" r="1.5" fill="#C62828" />
                              <circle cx="30" cy="39" r="1.5" fill="#C62828" />
                              <circle cx="9" cy="18" r="1.5" fill="#C62828" />
                              <circle cx="7.5" cy="24" r="1.5" fill="#C62828" />
                              <circle cx="9" cy="30" r="1.5" fill="#C62828" />
                              <circle cx="39" cy="18" r="1.5" fill="#C62828" />
                              <circle cx="40.5" cy="24" r="1.5" fill="#C62828" />
                              <circle cx="39" cy="30" r="1.5" fill="#C62828" />
                              <rect x="15" y="15" width="18" height="18" rx="4" fill="#C62828" />
                              <text
                                x="24"
                                y="28"
                                textAnchor="middle"
                                fontSize="11"
                                fontWeight="800"
                                fill="#FFFFFF"
                              >
                                AI
                              </text>
                            </svg>
                          )}
                          {idx === 2 && (
                            <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden="true">
                              <rect x="14" y="11" width="20" height="26" rx="4" fill="#C62828" />
                              <rect x="19" y="7" width="10" height="4" rx="1.5" fill="#991B1B" />
                              <rect x="17" y="14" width="14" height="20" rx="2" fill="#DC2626" />
                              <path
                                d="M24 19V29M19 24H29"
                                stroke="#FFFFFF"
                                strokeWidth="3"
                                strokeLinecap="round"
                              />
                              <path
                                d="M24 37V42"
                                stroke="#991B1B"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                              />
                            </svg>
                          )}
                          {idx === 3 && (
                            <svg viewBox="0 0 48 48" className="h-12 w-12" aria-hidden="true">
                              <path
                                d="M24 7L11 12.5V22.5C11 31.2 16.6 38.8 24 41C31.4 38.8 37 31.2 37 22.5V12.5L24 7Z"
                                fill="#C62828"
                              />
                              <path
                                d="M18.5 24.5L22.2 28.2L30 20"
                                stroke="#FFFFFF"
                                strokeWidth="3.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                fill="none"
                              />
                            </svg>
                          )}
                        </div>

                        <h3 className="mt-5 text-base font-bold text-[#1E293B]">
                          {item.title}
                        </h3>
                        <p className="mt-2 text-xs leading-relaxed text-slate-500">
                          {item.description}
                        </p>
                        <div className="mt-auto pt-4">
                          <div className="mx-auto h-0.5 w-8 rounded-full bg-rose-200" />
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Blood Groups Quick Search */}
        <section className="relative overflow-hidden border-b border-rose-100/70 bg-white py-20">
          <Image
            src="/assets/Pastel Blood Donation Healthcare Background.webp"
            alt="Soft pastel healthcare blood group background"
            fill
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-white/75 backdrop-blur-[1px]" />

          {/* Ambient animated background accents */}
          <div className="pointer-events-none absolute -left-16 top-16 h-64 w-64 rounded-full bg-rose-200/25 blur-3xl animate-pulse" />
          <div className="pointer-events-none absolute -right-16 bottom-16 h-64 w-64 rounded-full bg-red-200/25 blur-3xl animate-pulse" />

          <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-extrabold tracking-tight text-[#1E293B] sm:text-4xl">
                Check Availability by{" "}
                <span className="text-[#C62828]">Blood Group</span>
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Select a blood group to search matching blood banks across cities.
              </p>
              <div className="mx-auto mt-4 h-1 w-12 rounded-full bg-[#C62828]" />
            </div>

            {/* 2-Row Staggered Hexagonal Grid */}
            <div className="mt-12 space-y-5 sm:space-y-6">
              {/* Row 1: A+, A-, B+, B- */}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6 lg:gap-7 lg:pr-14">
                {BLOOD_GROUPS.slice(0, 4).map((group, idx) => (
                  <Link
                    key={group}
                    href={`/find-blood?group=${encodeURIComponent(group)}`}
                    style={{ animationDelay: `${idx * 0.35}s` }}
                    className="animate-float-slow group relative mx-auto flex h-52 w-full max-w-[240px] flex-col items-center justify-center transition-all duration-300 ease-out hover:-translate-y-3 hover:scale-[1.06] sm:h-56 sm:max-w-[270px]"
                  >
                    <svg
                      viewBox="0 0 200 176"
                      className="animate-hex-glow absolute inset-0 h-full w-full transition-all duration-300 group-hover:drop-shadow-2xl"
                      aria-hidden="true"
                    >
                      <path
                        d="M54 8 H146 Q154 8 158 15 L192 78 Q196 88 192 98 L158 161 Q154 168 146 168 H54 Q46 168 42 161 L8 98 Q4 88 8 78 L42 15 Q46 8 54 8 Z"
                        fill="#FFFFFF"
                        stroke="#FECACA"
                        strokeWidth="2.5"
                        className="transition-colors duration-300 group-hover:fill-[#FFFBFB] group-hover:stroke-[#C62828]"
                      />
                    </svg>
                    <div className="relative z-10 flex flex-col items-center text-center">
                      <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-rose-50 transition-all duration-300 group-hover:bg-red-100 group-hover:scale-110">
                        <span className="animate-spin-slow pointer-events-none absolute -inset-1 rounded-full border border-dashed border-red-300/80 opacity-60 group-hover:opacity-100 group-hover:border-[#C62828]" />
                        <span className="pointer-events-none absolute inset-0 rounded-full bg-red-300/35 opacity-0 group-hover:animate-ping group-hover:opacity-100" />
                        <Droplet className="relative h-8 w-8 fill-[#C62828] text-[#C62828] transition-transform duration-300 group-hover:scale-110 group-hover:-translate-y-0.5" />
                      </div>
                      <span className="mt-3 text-3xl font-extrabold text-[#1E293B] transition-colors duration-300 group-hover:text-[#C62828]">
                        {group}
                      </span>
                      <span className="mt-1 text-xs font-semibold text-slate-500 transition-colors duration-300 group-hover:text-[#C62828]">
                        Search units →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>

              {/* Row 2: AB+, AB-, O+, O- */}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6 lg:gap-7 lg:pl-14">
                {BLOOD_GROUPS.slice(4, 8).map((group, idx) => (
                  <Link
                    key={group}
                    href={`/find-blood?group=${encodeURIComponent(group)}`}
                    style={{ animationDelay: `${(idx + 4) * 0.35}s` }}
                    className="animate-float-slow group relative mx-auto flex h-52 w-full max-w-[240px] flex-col items-center justify-center transition-all duration-300 ease-out hover:-translate-y-3 hover:scale-[1.06] sm:h-56 sm:max-w-[270px]"
                  >
                    <svg
                      viewBox="0 0 200 176"
                      className="animate-hex-glow absolute inset-0 h-full w-full transition-all duration-300 group-hover:drop-shadow-2xl"
                      aria-hidden="true"
                    >
                      <path
                        d="M54 8 H146 Q154 8 158 15 L192 78 Q196 88 192 98 L158 161 Q154 168 146 168 H54 Q46 168 42 161 L8 98 Q4 88 8 78 L42 15 Q46 8 54 8 Z"
                        fill="#FFFFFF"
                        stroke="#FECACA"
                        strokeWidth="2.5"
                        className="transition-colors duration-300 group-hover:fill-[#FFFBFB] group-hover:stroke-[#C62828]"
                      />
                    </svg>
                    <div className="relative z-10 flex flex-col items-center text-center">
                      <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-rose-50 transition-all duration-300 group-hover:bg-red-100 group-hover:scale-110">
                        <span className="animate-spin-slow pointer-events-none absolute -inset-1 rounded-full border border-dashed border-red-300/80 opacity-60 group-hover:opacity-100 group-hover:border-[#C62828]" />
                        <span className="pointer-events-none absolute inset-0 rounded-full bg-red-300/35 opacity-0 group-hover:animate-ping group-hover:opacity-100" />
                        <Droplet className="relative h-8 w-8 fill-[#C62828] text-[#C62828] transition-transform duration-300 group-hover:scale-110 group-hover:-translate-y-0.5" />
                      </div>
                      <span className="mt-3 text-3xl font-extrabold text-[#1E293B] transition-colors duration-300 group-hover:text-[#C62828]">
                        {group}
                      </span>
                      <span className="mt-1 text-xs font-semibold text-slate-500 transition-colors duration-300 group-hover:text-[#C62828]">
                        Search units →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-10 text-center">
              <Link
                href="/find-blood"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#C62828] hover:underline"
              >
                View full search directory
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Featured Blood Banks */}
        <section
          id="blood-banks"
          className="relative overflow-hidden border-y border-rose-100/80 bg-white py-20"
        >
          <Image
            src="/assets/Pastel Blood Donation Healthcare Background.webp"
            alt="Soft pastel healthcare blood banks background"
            fill
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-white/75 backdrop-blur-[1px]" />

          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-rose-200/80 bg-rose-50 px-4 py-1.5 text-xs font-semibold text-[#C62828] shadow-xs">
                <Droplet className="h-3.5 w-3.5 fill-[#C62828]" />
                Blood Bank Network
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#1E293B] sm:text-4xl">
                Featured <span className="text-[#C62828]">Blood Banks</span>
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Connect with verified blood centres across the city.
              </p>
              <div className="mx-auto mt-4 h-1 w-12 rounded-full bg-[#C62828]" />
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {SAMPLE_BLOOD_BANKS.slice(0, 3).map((bank, idx) => (
                <Card
                  key={bank.id}
                  hoverable
                  className="flex flex-col justify-between border-rose-100/90 bg-white/95 shadow-md shadow-rose-100/40"
                >
                  <CardContent className="flex h-full flex-col justify-between p-6">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 shrink-0">
                          {idx === 0 && (
                            <svg viewBox="0 0 44 44" className="h-10 w-10" aria-hidden="true">
                              <path
                                d="M22 6C22 6 11 18.5 11 26.5A11 11 0 0 0 33 26.5C33 18.5 22 6 22 6Z"
                                fill="#C62828"
                              />
                              <path
                                d="M22 21V31M17 26H27"
                                stroke="#FFFFFF"
                                strokeWidth="3"
                                strokeLinecap="round"
                              />
                            </svg>
                          )}
                          {idx === 1 && (
                            <svg viewBox="0 0 44 44" className="h-10 w-10" aria-hidden="true">
                              <path
                                d="M22 6C22 6 11 18.5 11 26.5A11 11 0 0 0 33 26.5C33 18.5 22 6 22 6Z"
                                fill="#C62828"
                              />
                              <path
                                d="M22 31.5s-5-3.3-5-6.6a2.8 2.8 0 0 1 5-1.7 2.8 2.8 0 0 1 5 1.7c0 3.3-5 6.6-5 6.6Z"
                                fill="#FFFFFF"
                              />
                            </svg>
                          )}
                          {idx === 2 && (
                            <svg viewBox="0 0 44 44" className="h-10 w-10" aria-hidden="true">
                              <rect x="14" y="10" width="16" height="26" rx="2" fill="#C62828" />
                              <rect x="7" y="18" width="7" height="18" rx="1.5" fill="#DC2626" />
                              <rect x="30" y="18" width="7" height="18" rx="1.5" fill="#DC2626" />
                              <path
                                d="M22 15.5V22.5M18.5 19H25.5"
                                stroke="#FFFFFF"
                                strokeWidth="2.6"
                                strokeLinecap="round"
                              />
                              <rect x="19" y="27" width="6" height="9" rx="1" fill="#FFFFFF" />
                            </svg>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs font-medium text-[#16A34A]">
                          <CheckCircle2 className="h-3.5 w-3.5 fill-[#16A34A] text-white" />
                          Verified Centre
                        </span>
                      </div>

                      <h3 className="mt-5 text-lg font-bold text-[#1E293B]">
                        {bank.name}
                      </h3>

                      <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-4 text-sm text-slate-600">
                        <p className="flex items-start gap-2.5">
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C62828]" />
                          <span>{bank.address}</span>
                        </p>
                        <p className="flex items-center gap-2.5">
                          <PhoneCall className="h-4 w-4 shrink-0 text-[#C62828]" />
                          <span>{bank.phone}</span>
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 flex justify-center pt-2">
                      <Link href={`/find-blood?city=${encodeURIComponent(bank.city)}`}>
                        <span className="inline-flex items-center gap-2 rounded-full border border-[#C62828]/50 bg-white px-6 py-2 text-sm font-semibold text-[#C62828] transition-all hover:bg-[#C62828] hover:text-white">
                          View Details
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Why Choose Us & 24/7 Emergency Support */}
        <section className="relative overflow-hidden border-t border-rose-100/70 bg-white py-20">
          <Image
            src="/assets/Pastel Blood Donation Healthcare Background.webp"
            alt="Soft pastel healthcare background"
            fill
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-white/75 backdrop-blur-[1px]" />

          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-rose-200/80 bg-rose-50 px-4 py-1.5 text-xs font-semibold text-[#C62828] shadow-xs">
                <Sparkles className="h-3.5 w-3.5" />
                Why Choose VitalDrop AI
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#1E293B] sm:text-4xl">
                Built for Modern{" "}
                <span className="text-[#C62828]">Emergency Healthcare</span>
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Combining clean hospital-grade workflows with AI-driven demand intelligence.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              {features.map((feat, idx) => {
                const hrefs = [
                  "/ai-prediction",
                  "/emergency-request",
                  "/find-blood",
                  "/register?role=donor",
                ];
                return (
                  <Card
                    key={feat.title}
                    hoverable
                    style={{ animationDelay: `${idx * 0.35}s` }}
                    className="animate-float-slow group flex flex-col justify-between border-rose-100/90 bg-white/95 shadow-md shadow-rose-100/40 transition-all duration-300 hover:-translate-y-2 hover:border-[#C62828]/40 hover:shadow-xl"
                  >
                    <CardContent className="flex h-full flex-col justify-between p-6">
                      <div>
                        <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-[#C62828] transition-transform duration-300 group-hover:scale-110 group-hover:bg-red-100">
                          {idx === 0 && (
                            <svg viewBox="0 0 40 40" className="h-8 w-8" fill="none" aria-hidden="true">
                              <path
                                d="M19 10c-3.5 0-6 2.3-6 5.5 0 1 .3 1.9.8 2.7-1.4.8-2.3 2.3-2.3 4 0 2.5 1.8 4.5 4.2 4.8.6 1.8 2.2 3 4.3 3V10h-1Z"
                                stroke="#C62828"
                                strokeWidth="2.2"
                                strokeLinejoin="round"
                              />
                              <path
                                d="M21 10c3.5 0 6 2.3 6 5.5 0 1-.3 1.9-.8 2.7 1.4.8 2.3 2.3 2.3 4 0 2.5-1.8 4.5-4.2 4.8-.6 1.8-2.2 3-4.3 3V10h1Z"
                                stroke="#C62828"
                                strokeWidth="2.2"
                                strokeLinejoin="round"
                              />
                              <circle cx="15.5" cy="17.5" r="1.4" fill="#C62828" />
                              <circle cx="24.5" cy="17.5" r="1.4" fill="#C62828" />
                              <circle cx="15.5" cy="23.5" r="1.4" fill="#C62828" />
                              <circle cx="24.5" cy="23.5" r="1.4" fill="#C62828" />
                            </svg>
                          )}
                          {idx === 1 && (
                            <svg viewBox="0 0 40 40" className="h-8 w-8" fill="none" aria-hidden="true">
                              <path d="M5 16h4M4 20h5M6 24h3" stroke="#C62828" strokeWidth="2" strokeLinecap="round" />
                              <rect x="10" y="13" width="15" height="12" rx="2.5" fill="#C62828" />
                              <path d="M25 16h5l3.5 4v5H25v-9Z" fill="#DC2626" />
                              <rect x="26.5" y="17.5" width="3.8" height="2.8" rx="0.6" fill="#FFFFFF" />
                              <path d="M17.5 16v6M14.5 19h6" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
                              <circle cx="15" cy="26.5" r="2.5" fill="#1E293B" />
                              <circle cx="15" cy="26.5" r="1" fill="#FFFFFF" />
                              <circle cx="29" cy="26.5" r="2.5" fill="#1E293B" />
                              <circle cx="29" cy="26.5" r="1" fill="#FFFFFF" />
                            </svg>
                          )}
                          {idx === 2 && (
                            <svg viewBox="0 0 40 40" className="h-8 w-8" fill="none" aria-hidden="true">
                              <path
                                d="M20 7L10 11.5v8c0 6.5 4.3 12.2 10 13.8 5.7-1.6 10-7.3 10-13.8v-8L20 7Z"
                                stroke="#C62828"
                                strokeWidth="2.5"
                                fill="#FFFFFF"
                              />
                              <path
                                d="M20 13.5s-4.5 5.2-4.5 8.5a4.5 4.5 0 0 0 9 0c0-3.3-4.5-8.5-4.5-8.5Z"
                                fill="#C62828"
                              />
                            </svg>
                          )}
                          {idx === 3 && (
                            <svg viewBox="0 0 40 40" className="h-8 w-8" fill="none" aria-hidden="true">
                              <path
                                d="M20 14v5m0 0l-6.5 5m6.5-5l6.5 5"
                                stroke="#C62828"
                                strokeWidth="2"
                                strokeLinecap="round"
                              />
                              <circle cx="20" cy="11" r="3.5" fill="#C62828" />
                              <circle cx="12" cy="26" r="3.5" fill="#C62828" />
                              <circle cx="28" cy="26" r="3.5" fill="#C62828" />
                              <circle cx="20" cy="19.5" r="2.5" fill="#DC2626" />
                            </svg>
                          )}
                        </div>
                        <h3 className="mt-5 text-base font-bold text-[#1E293B] transition-colors group-hover:text-[#C62828]">
                          {feat.title}
                        </h3>
                        <p className="mt-2 text-xs leading-relaxed text-slate-500">
                          {feat.description}
                        </p>
                      </div>

                      <div className="mt-6 flex items-center justify-between pt-2">
                        <div className="h-1 w-12 rounded-full bg-rose-100 overflow-hidden">
                          <div className="h-full w-7 rounded-full bg-[#C62828] transition-all duration-300 group-hover:w-12" />
                        </div>
                        <Link
                          href={hrefs[idx] || "/find-blood"}
                          aria-label={`Explore ${feat.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-50 text-[#C62828] transition-all duration-300 group-hover:bg-[#C62828] group-hover:text-white"
                        >
                          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* 24/7 Emergency Support Banner */}
            <div className="relative mt-14 overflow-hidden rounded-3xl border border-rose-200/90 bg-gradient-to-r from-[#FFE4E8] via-[#FFF9FA] to-[#FFE4E8] px-6 py-8 shadow-xl shadow-rose-200/40 sm:px-10 sm:py-10">
              <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
                <div className="flex items-start gap-5">
                  <div className="relative hidden sm:flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-rose-200/80 bg-white shadow-sm">
                    <Droplet className="h-9 w-9 fill-[#C62828] text-[#C62828]" />
                  </div>
                  <div className="max-w-xl">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-white/90 px-3.5 py-1 text-xs font-semibold text-[#C62828] shadow-xs">
                      <Clock className="h-3.5 w-3.5" />
                      24/7 Emergency Support
                    </span>
                    <h3 className="mt-3 text-2xl font-extrabold tracking-tight text-[#1E293B] sm:text-3xl">
                      Need <span className="text-[#C62828]">Blood Urgently</span> for a
                      Patient or Hospital?
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      Submit a priority emergency request to alert nearby verified blood
                      banks and compatible donors immediately.
                    </p>
                  </div>
                </div>

                <EmergencyStripForm />
              </div>
            </div>
          </div>
        </section>

        {/* Meet Our Team */}
        <section className="relative overflow-hidden border-t border-rose-100/70 bg-white py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-rose-200/80 bg-rose-50 px-4 py-1.5 text-xs font-semibold text-[#C62828] shadow-xs">
                <HeartHandshake className="h-3.5 w-3.5" />
                Project Team
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#1E293B] sm:text-4xl">
                Meet <span className="text-[#C62828]">Our Team</span>
              </h2>
              <p className="mt-3 text-base text-slate-600">
                The Computer Engineering team behind VitalDrop AI.
              </p>
              <div className="mx-auto mt-4 h-1 w-12 rounded-full bg-[#C62828]" />
            </div>

            <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
              {[
                {
                  name: "Adhav Vaishnavi",
                  role: "UI/UX Developer",
                  image: "/team/member1-v2.jpg",
                },
                {
                  name: "Birari Vishal",
                  role: "Backend Developer",
                  image: "/team/member2.jpg",
                },
                {
                  name: "Gundgal Pratiksha",
                  role: "UI/UX Developer",
                  image: "/team/member3.jpg",
                },
                {
                  name: "Shinde Omkar",
                  role: "Backend Developer",
                  image: "/team/member4.jpg",
                },
              ].map((member, idx) => (
                <Card
                  key={member.name}
                  hoverable
                  style={{ animationDelay: `${idx * 0.35}s` }}
                  className="animate-float-slow group border-rose-100/90 bg-white text-center shadow-md shadow-rose-100/40 transition-all duration-300 hover:-translate-y-2 hover:border-[#C62828]/40 hover:shadow-xl"
                >
                  <CardContent className="flex flex-col items-center p-6">
                    <div className="relative flex h-28 w-28 items-center justify-center">
                      <span className="animate-spin-slow pointer-events-none absolute -inset-1.5 rounded-full border border-dashed border-rose-300 opacity-60 transition-opacity duration-300 group-hover:border-[#C62828] group-hover:opacity-100" />
                      <span className="pointer-events-none absolute inset-0 rounded-full bg-rose-300/30 opacity-0 group-hover:animate-ping group-hover:opacity-100" />
                      <div className="relative h-28 w-28 overflow-hidden rounded-full border-4 border-rose-100 shadow-sm transition-all duration-300 group-hover:border-[#C62828]/70 group-hover:scale-105">
                        <Image
                          src={member.image}
                          alt=""
                          fill
                          sizes="112px"
                          className="object-cover object-top"
                        />
                      </div>
                    </div>
                    <h3 className="mt-5 text-lg font-bold text-[#1E293B] transition-colors duration-300 group-hover:text-[#C62828]">
                      {member.name}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-slate-500">
                      {member.role}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

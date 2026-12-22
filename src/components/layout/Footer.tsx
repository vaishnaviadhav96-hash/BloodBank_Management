import React from "react";
import Link from "next/link";
import Image from "next/image";
import { PhoneCall, Mail, MapPin } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-6 sm:gap-8 lg:grid-cols-4">
          {/* Brand */}
          <div className="col-span-2 lg:col-span-1">
            <Link href="/" className="inline-flex items-center">
              <Image
                src="/images/vitaldrop-navbar-logo.png"
                alt="VitalDrop AI - Emergency Blood Network"
                width={220}
                height={60}
                className="h-10 w-auto object-contain object-left sm:h-12"
              />
            </Link>
            <p className="mt-1 text-sm leading-relaxed text-slate-500">
              AI Emergency Blood Availability Network with Demand Prediction — connecting
              voluntary donors, hospitals, and verified blood banks in critical moments.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-sm font-semibold text-[#1E293B]">Platform</h4>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li>
                <Link href="/find-blood" className="hover:text-[#C62828] transition-colors">
                  Find Blood Availability
                </Link>
              </li>
              <li>
                <Link href="/emergency-request" className="hover:text-[#C62828] transition-colors">
                  Emergency Blood Request
                </Link>
              </li>
              <li>
                <Link href="/ai-prediction" className="hover:text-[#C62828] transition-colors">
                  AI Demand Prediction
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-[#C62828] transition-colors">
                  Become a Donor
                </Link>
              </li>
            </ul>
          </div>

          {/* Portals */}
          <div>
            <h4 className="text-sm font-semibold text-[#1E293B]">Role Dashboards</h4>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li>
                <Link href="/dashboard" className="hover:text-[#C62828] transition-colors">
                  User / Patient Dashboard
                </Link>
              </li>
              <li>
                <Link href="/donor" className="hover:text-[#C62828] transition-colors">
                  Donor Dashboard
                </Link>
              </li>
              <li>
                <Link href="/blood-bank" className="hover:text-[#C62828] transition-colors">
                  Blood Bank Inventory
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-[#C62828] transition-colors">
                  Admin Control Panel
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="col-span-2 lg:col-span-1">
            <h4 className="text-sm font-semibold text-[#1E293B]">Emergency & Contact</h4>
            <ul className="mt-3 space-y-3 text-sm">
              <li className="flex items-center gap-2.5">
                <PhoneCall className="h-4 w-4 text-[#C62828] shrink-0" />
                <span>24/7 Helpline: 1800-102-BLOOD (Demo)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-[#C62828] shrink-0" />
                <span>support@vitaldrop-ai.demo</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-[#C62828] shrink-0 mt-0.5" />
                <span>Department of Computer Engineering, Final Year Capstone Project</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}

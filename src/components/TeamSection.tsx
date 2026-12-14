"use client";

import React, { useState } from "react";
import Image from "next/image";
import { HeartHandshake } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";

interface TeamMember {
  name: string;
  role: string;
  image: string;
  bio: string;
}

const TEAM_MEMBERS: TeamMember[] = [
  {
    name: "Adhav Vaishnavi",
    role: "UI/UX Developer",
    image: "/team/member1-v2.jpg",
    bio: "Designed the healthcare SaaS interface, responsive layouts, and user-centered emergency workflows for VitalDrop AI.",
  },
  {
    name: "Birari Vishal",
    role: "Backend Developer",
    image: "/team/member2.jpg",
    bio: "Architected core API workflows, blood request routing logic, and system integration services.",
  },
  {
    name: "Gundgal Pratiksha",
    role: "SQL Developer",
    image: "/team/member3.jpg",
    bio: "Designed relational database schemas, inventory tracking queries, and data integrity constraints.",
  },
  {
    name: "Shinde Omkar",
    role: "Backend Developer",
    image: "/team/member4.jpg",
    bio: "Developed backend services, demand prediction data pipelines, and blood bank inventory endpoints.",
  },
];

export function TeamSection() {
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);

  return (
    <section className="relative overflow-hidden border-t border-rose-100/70 bg-white py-20">
      <Image
        src="/assets/Pastel Blood Donation Healthcare Background.webp"
        alt="Soft pastel healthcare team background"
        fill
        className="object-cover object-center opacity-45"
      />
      <div className="absolute inset-0 bg-white/55" />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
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
          {TEAM_MEMBERS.map((member, idx) => (
            <button
              key={member.name}
              type="button"
              onClick={() => setSelectedMember(member)}
              style={{ animationDelay: `${idx * 0.35}s` }}
              className="animate-float-slow group text-left cursor-pointer focus:outline-none"
            >
              <Card
                hoverable
                className="h-full border-rose-100/90 bg-white text-center shadow-md shadow-rose-100/40 transition-all duration-300 group-hover:-translate-y-2 group-hover:border-[#C62828]/40 group-hover:shadow-xl"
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
            </button>
          ))}
        </div>
      </div>

      <Modal
        isOpen={selectedMember !== null}
        onClose={() => setSelectedMember(null)}
        title={selectedMember?.name || ""}
      >
        {selectedMember && (
          <div className="flex flex-col items-center text-center">
            <div className="relative h-28 w-28 overflow-hidden rounded-full border-4 border-rose-100 shadow-md">
              <Image
                src={selectedMember.image}
                alt=""
                fill
                sizes="112px"
                className="object-cover object-top"
              />
            </div>
            <h4 className="mt-4 text-xl font-bold text-[#1E293B]">
              {selectedMember.name}
            </h4>
            <Badge variant="primary" className="mt-2">
              {selectedMember.role}
            </Badge>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              {selectedMember.bio}
            </p>
          </div>
        )}
      </Modal>
    </section>
  );
}

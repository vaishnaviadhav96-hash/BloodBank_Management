"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Mail, Lock, Eye, EyeOff, ArrowLeft, ShieldCheck } from "lucide-react";
import { AuthSplitIllustration } from "@/components/BloodIllustration";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Alert } from "@/components/ui/Alert";
import { validateEmail } from "@/lib/utils";
import { getSupabaseClient } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [statusMessage, setStatusMessage] = useState<{
    type: "info" | "warning" | "success";
    text: string;
  } | null>(null);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const supabase = getSupabaseClient();
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) return;

        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", session.user.id)
          .single();

        const role = profile?.role;
        if (role === "admin") {
          router.replace("/admin-dashboard");
        } else if (role === "blood_bank") {
          router.replace("/blood-bank-dashboard");
        } else if (role === "donor") {
          router.replace("/donor-dashboard");
        } else if (role === "hospital") {
          router.replace("/hospital-dashboard");
        } else {
          router.replace("/user-dashboard");
        }
      } catch {
        // Ignore if Supabase is not configured
      }
    };
    checkSession();
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { email?: string; password?: string } = {};

    if (!validateEmail(email)) {
      nextErrors.email = "Please enter a valid email address.";
    }
    if (password.trim().length < 6) {
      nextErrors.password = "Password must be at least 6 characters.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    setStatusMessage(null);

    try {
      const supabase = getSupabaseClient();
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) throw authError;
      if (!authData.user) {
        throw new Error("Login failed: no user returned.");
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", authData.user.id)
        .single();

      if (profileError) throw profileError;

      const role = profile?.role;
      if (role === "hospital" || role === "blood_bank") {
        const table = role === "hospital" ? "hospitals" : "blood_banks";
        const { data: org, error: orgError } = await supabase
          .from(table)
          .select("verification_status, verification_remark, is_blocked")
          .eq("user_id", authData.user.id)
          .single();

        if (orgError) throw orgError;

        if (org?.is_blocked) {
          await supabase.auth.signOut();
          setStatusMessage({
            type: "warning",
            text: "Your account has been blocked due to 3 invalid registration attempts.",
          });
          return;
        }

        if (role === "blood_bank" && org?.verification_status === "rejected") {
          await supabase.auth.signOut();
          setStatusMessage({
            type: "warning",
            text: org.verification_remark
              ? `Invalid credentials: ${org.verification_remark}`
              : "Invalid credentials.",
          });
          return;
        }

        if (role === "blood_bank" && org?.verification_status !== "approved") {
          await supabase.auth.signOut();
          setStatusMessage({
            type: "info",
            text: "Your registration is pending admin verification.",
          });
          return;
        }
      }

      if (role === "admin") {
        router.push("/admin-dashboard");
      } else if (role === "blood_bank") {
        router.push("/blood-bank-dashboard");
      } else if (role === "donor") {
        router.push("/donor-dashboard");
      } else if (role === "hospital") {
        router.push("/hospital-dashboard");
      } else {
        router.push("/user-dashboard");
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
            ? String((err as { message: unknown }).message)
            : "Invalid email or password.";
      setStatusMessage({ type: "warning", text: message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-12 bg-[#F8FAFC]">
      {/* Left Split Screen: Healthcare Branding & Quote */}
      <div className="relative flex flex-col justify-between bg-[#C62828] p-8 text-white lg:col-span-6 lg:p-14">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-red-100 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
          <div className="mt-10 flex items-center gap-3">
            <Image
              src="/images/vitaldrop-logo.jpg"
              alt="VitalDrop AI Logo"
              width={44}
              height={44}
              className="h-11 w-11 rounded-xl object-cover shadow-sm"
            />
            <div>
              <h1 className="text-2xl font-bold tracking-tight">VitalDrop AI</h1>
              <p className="text-xs uppercase tracking-wider text-red-100">
                Emergency Blood Availability Network
              </p>
            </div>
          </div>
        </div>

        <div className="my-10 flex flex-col items-start gap-8">
          <AuthSplitIllustration />
          <div className="max-w-md">
            <blockquote className="text-xl font-semibold leading-snug sm:text-2xl">
              &ldquo;The blood you donate gives someone another chance at life. One unit can
              save up to three lives.&rdquo;
            </blockquote>
            <p className="mt-3 text-sm text-red-100">
              Connecting verified donors, hospitals, and blood banks with AI-assisted
              demand forecasting.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-red-100">
          <ShieldCheck className="h-4 w-4" />
          <span>Healthcare-grade UI • Final-Year Computer Engineering Project</span>
        </div>
      </div>

      {/* Right Split Screen: Login Form */}
      <div className="flex items-center justify-center p-6 sm:p-10 lg:col-span-6 lg:p-16">
        <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 shadow-sm">
          <div>
            <h2 className="text-2xl font-bold text-[#1E293B]">Welcome back</h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Sign in to access your donor, hospital, or blood bank portal.
            </p>
          </div>

          {statusMessage && (
            <Alert
              variant={statusMessage.type}
              description={statusMessage.text}
              className="mt-5"
              onDismiss={() => setStatusMessage(null)}
            />
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <Input
              label="Email Address"
              type="email"
              name="email"
              placeholder="you@hospital.org"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
              leftIcon={<Mail className="h-4 w-4" />}
              required
            />

            <Input
              label="Password"
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              leftIcon={<Lock className="h-4 w-4" />}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              }
              required
            />

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#C62828] focus:ring-[#C62828]"
                />
                Remember me
              </label>

              <button
                type="button"
                onClick={() =>
                  setStatusMessage({
                    type: "info",
                    text: "Password recovery will be available once backend authentication is connected.",
                  })
                }
                className="text-sm font-medium text-[#C62828] hover:underline cursor-pointer"
              >
                Forgot password?
              </button>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full mt-2"
              isLoading={isSubmitting}
            >
              Login to Portal
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="font-semibold text-[#C62828] hover:underline">
              Register now
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

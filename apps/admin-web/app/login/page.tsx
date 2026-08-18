"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CalendarCheck2,
  Headphones,
  LoaderCircle,
  MapPinned,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { Button, TextField } from "@/components/ui/primitives";
import { api, ApiError } from "@/lib/api";
import {
  DEFAULT_ADMIN_MOBILE,
  isValidIndianMobile,
  normalizeAuthSession,
  normalizeMobile,
} from "@/lib/auth";
import { isRecord } from "@/lib/utils";

type LoginStep = "mobile" | "otp";

export default function LoginPage() {
  const router = useRouter();
  const { ready, session, signIn } = useAuth();
  const [step, setStep] = useState<LoginStep>("mobile");
  const [mobile, setMobile] = useState(DEFAULT_ADMIN_MOBILE);
  const [otp, setOtp] = useState("");
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (ready && session) router.replace("/dashboard");
  }, [ready, router, session]);

  async function requestOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const normalized = normalizeMobile(mobile);
    if (!isValidIndianMobile(normalized)) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    setLoading(true);
    setDevOtp(null);
    try {
      const result = await api.post<unknown>("/auth/otp/request", {
        mobile: normalized,
        actorType: "SYSTEM_USER",
        purpose: "LOGIN",
      });
      const returnedOtp =
        isRecord(result) && typeof result.developmentOtp === "string"
          ? result.developmentOtp
          : null;
      setDevOtp(returnedOtp);
      setStep("otp");
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "OTP could not be requested. Check the API connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!/^\d{6}$/.test(otp)) {
      setError("Enter the 6-digit OTP.");
      return;
    }
    setLoading(true);
    try {
      const result = await api.post<unknown>("/auth/otp/verify", {
        mobile: normalizeMobile(mobile),
        otp,
        actorType: "SYSTEM_USER",
        purpose: "LOGIN",
      });
      const nextSession = normalizeAuthSession(result);
      if (!nextSession) throw new ApiError("The login response is incomplete.", 502, "INVALID_RESPONSE");
      signIn(nextSession);
      router.replace("/dashboard");
    } catch (verifyError) {
      setError(
        verifyError instanceof ApiError
          ? verifyError.message
          : "The OTP could not be verified. Request a new code and try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-dvh bg-white lg:grid lg:grid-cols-[minmax(26rem,0.92fr)_1.08fr]">
      <section className="relative hidden min-h-dvh overflow-hidden bg-ink p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="absolute -right-40 -top-40 h-[32rem] w-[32rem] rounded-full border border-white/10" />
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10" />
        <div className="absolute bottom-0 left-0 h-56 w-56 bg-brand-500/15 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-12 w-32 items-center justify-center overflow-hidden rounded-[14px] bg-white px-2.5 shadow-lg">
            <Image src="/brand/whyx-wordmark.png" alt="WhyX" width={920} height={330} className="h-auto w-full" priority />
          </div>
          <div>
            <p className="font-heading text-sm font-bold uppercase tracking-[0.08em]">Operations</p>
            <p className="font-mono text-[8px] uppercase tracking-[0.16em] text-blue-200">Control room</p>
          </div>
        </div>

        <div className="relative max-w-xl py-16">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-signal-500">
            Mysuru service control
          </p>
          <h1 className="mt-5 text-balance text-5xl font-extrabold leading-[1.03] tracking-[-0.055em] xl:text-6xl">
            Every service visit, moving in one direction.
          </h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-blue-100/75">
            Coordinate bookings, professionals, quotations and money from a single operational view built for the team behind the work.
          </p>

          <div className="mt-10 grid grid-cols-2 gap-3">
            {[
              { icon: CalendarCheck2, label: "Booking control", value: "Live queues" },
              { icon: MapPinned, label: "Serviceability", value: "Pincode level" },
              { icon: Headphones, label: "Customer care", value: "Full context" },
              { icon: ShieldCheck, label: "Admin access", value: "Role governed" },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-white/10 bg-white/[0.055] p-4 backdrop-blur-sm">
                <item.icon className="h-5 w-5 text-signal-500" aria-hidden="true" />
                <p className="mt-5 text-sm font-bold">{item.label}</p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.11em] text-blue-200/70">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-blue-100/50">WhyX internal systems · Asia/Kolkata</p>
      </section>

      <section className="flex min-h-dvh items-center justify-center bg-canvas px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-28 items-center justify-center overflow-hidden rounded-[12px] border border-slate-200 bg-white px-2 shadow-sm">
              <Image src="/brand/whyx-wordmark.png" alt="WhyX" width={920} height={330} className="h-auto w-full" priority />
            </div>
            <div>
              <p className="font-heading font-extrabold tracking-[-0.03em] text-ink">Operations</p>
              <p className="text-xs text-slate-500">Internal access</p>
            </div>
          </div>

          <div className="rounded-[1.4rem] border border-slate-200 bg-white p-6 shadow-panel sm:p-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
              {step === "mobile" ? (
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              ) : (
                <BadgeCheck className="h-6 w-6" aria-hidden="true" />
              )}
            </div>
            <h2 className="mt-5 text-2xl font-extrabold tracking-[-0.04em] text-ink">
              {step === "mobile" ? "Sign in to operations" : "Verify your mobile"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {step === "mobile"
                ? "Use the mobile number assigned to your WhyX admin account."
                : `Enter the code sent to +91 ${normalizeMobile(mobile)}.`}
            </p>

            {step === "mobile" ? (
              <form className="mt-7 space-y-5" onSubmit={requestOtp} noValidate>
                <TextField
                  id="mobile"
                  label="Mobile number"
                  inputMode="numeric"
                  autoComplete="tel"
                  value={mobile}
                  onChange={(event) => setMobile(event.target.value.replace(/\D/g, "").slice(0, 10))}
                  placeholder="10-digit mobile number"
                  error={error || undefined}
                  required
                />
                <Button className="w-full" type="submit" loading={loading} icon={<ArrowRight className="h-4 w-4" />}>
                  Send OTP
                </Button>
              </form>
            ) : (
              <form className="mt-7 space-y-5" onSubmit={verifyOtp} noValidate>
                {devOtp ? (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4" role="status">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-amber-800">
                          Development OTP
                        </p>
                        <p className="mt-1 font-mono text-xl font-bold tracking-[0.25em] text-ink">{devOtp}</p>
                      </div>
                      {loading ? <LoaderCircle className="h-5 w-5 animate-spin text-amber-700" aria-hidden="true" /> : null}
                    </div>
                    <p className="mt-2 text-xs leading-5 text-amber-800">
                      Returned by the live API only when its development OTP flags are enabled.
                    </p>
                  </div>
                ) : null}
                <TextField
                  id="otp"
                  label="One-time password"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={otp}
                  onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="6-digit code"
                  error={error || undefined}
                  className="font-mono text-lg tracking-[0.28em]"
                  required
                />
                <Button className="w-full" type="submit" loading={loading} icon={<ArrowRight className="h-4 w-4" />}>
                  Verify and continue
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    setStep("mobile");
                    setOtp("");
                    setError("");
                    setDevOtp(null);
                  }}
                  className="mx-auto flex cursor-pointer items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Change mobile number
                </button>
              </form>
            )}
          </div>
          <p className="mt-5 text-center text-xs leading-5 text-slate-500">
            Access is logged and governed by your assigned role and permissions.
          </p>
        </div>
      </section>
    </main>
  );
}

import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { canSeeCoachingNotes, getCurrentUser, hasManagerAccess } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { onboardingParts } from "@/lib/onboarding/content";
import { getTrainerOnboardingState, effectivePartStatus, partCompletionFraction } from "@/lib/onboarding/progress";
import { signOut } from "../admin/actions";
import { ViewProvider } from "./components/ViewProvider";
import { ViewToggle } from "./components/ViewToggle";
import { PartsNav, type PartNavItem } from "./components/PartsNav";

export default async function OnboardingLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");

  if (!user.profile) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-5 text-center">
        <h1 className="text-lg font-bold text-neutral-900">Account not set up yet</h1>
        <p className="mt-3 text-sm text-neutral-600">
          You&rsquo;re signed in as {user.email}, but there&rsquo;s no manager or trainer profile linked
          to this account yet.
        </p>
        <form action={signOut} className="mt-6">
          <button type="submit" className="text-sm font-semibold text-neutral-900 underline">
            Sign out
          </button>
        </form>
      </main>
    );
  }

  const isManager = hasManagerAccess(user.profile.role);
  // Only the manager has anything to switch between. For everyone else the
  // coaching notes and worked examples are stripped server side in
  // [part]/page.tsx, so the toggle would flip between an identical pair of
  // views. It stays for the manager, who uses PT view to see what the trainer
  // sees.
  const showViewToggle = canSeeCoachingNotes(user.profile.role);
  const supabase = await createClient();
  const state = await getTrainerOnboardingState(supabase, user.profile.trainer_id);

  const navItems: PartNavItem[] = onboardingParts.map((part) => ({
    number: part.number,
    title: part.title,
    status: effectivePartStatus(part.number, state),
    fraction: partCompletionFraction(part.number, state),
    pending: part.pending,
  }));

  return (
    <ViewProvider defaultView={isManager ? "manager" : "pt"}>
      <div className="onboarding-scope">
        <header
          className="sticky top-0 z-40 backdrop-blur-xl"
          style={{ background: "var(--ob-header-bg)", borderBottom: "1px solid var(--ob-border)" }}
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 whitespace-nowrap px-4 py-3 sm:px-6 sm:py-3.5">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              {/* The way back to the lead board. It used to be a text link
                  hidden below sm, which left phones with only the browser's
                  back button. */}
              <Link
                href="/admin"
                aria-label="Back to dashboard"
                className="-ml-1.5 flex h-9 shrink-0 items-center gap-1 rounded-full pl-1.5 pr-2 text-[13px] font-medium transition-colors hover:bg-[var(--ob-surface-raised)] sm:pr-3"
                style={{ color: "var(--ob-text-secondary)" }}
              >
                <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden>
                  <path
                    d="M12.5 4.5L7 10l5.5 5.5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="hidden sm:inline">Dashboard</span>
              </Link>
              <span className="hidden h-4 w-px shrink-0 sm:block" style={{ background: "var(--ob-border)" }} aria-hidden />
              <Link href="/onboarding" className="flex min-w-0 items-center gap-2.5" aria-label="PT Workbook home">
                {/* The scope follows the phone's light or dark setting, so the
                    logo swaps with it rather than vanishing on black. */}
                <Image
                  src="/brand/fitaz-gym-logo.svg"
                  alt="Fitaz Gym"
                  width={107}
                  height={14}
                  priority
                  className="shrink-0 dark:hidden"
                />
                <Image
                  src="/brand/fitaz-gym-logo-white.svg"
                  alt="Fitaz Gym"
                  width={107}
                  height={14}
                  priority
                  className="hidden shrink-0 dark:block"
                />
                <span className="hidden h-3.5 w-px shrink-0 sm:block" style={{ background: "var(--ob-border)" }} aria-hidden />
                <span className="hidden text-[14px] font-semibold tracking-tight sm:inline">PT Workbook</span>
              </Link>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              {showViewToggle && <ViewToggle />}
              <span className="hidden text-[13px] lg:block" style={{ color: "var(--ob-text-secondary)" }}>
                {user.profile.full_name ?? user.email}
              </span>
              <form action={signOut}>
                <button type="submit" className="text-[13px] font-medium" style={{ color: "var(--ob-text-secondary)" }}>
                  Sign out
                </button>
              </form>
            </div>
          </div>
        </header>

        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-8 md:flex-row md:py-10">
          <PartsNav items={navItems} />
          <main className="min-w-0 flex-1 pb-24">{children}</main>
        </div>
      </div>
    </ViewProvider>
  );
}

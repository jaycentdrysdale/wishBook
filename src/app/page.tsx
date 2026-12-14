import { io } from "next/cache";
import { redirect } from "next/navigation";
import { getOwnerSession } from "@/lib/session";
import { emailIsLive } from "@/lib/mail";
import { todayISO } from "@/lib/dates";
import { CalendarHeart, KeyRound, Tags } from "lucide-react";
import { Logo } from "@/components/logo";
import { Confetti, GiftArt } from "@/components/decor";
import { SignInForm } from "./sign-in-form";

// Every page here is personal to the signed-in visitor, so it renders per request.
export const instant = false;

export default async function Home({ searchParams }: PageProps<"/">) {
  await io();
  const session = await getOwnerSession();
  if (session) redirect("/dashboard");
  const params = await searchParams;
  const mode = params.new ? "create" : "signin";
  const year = todayISO().slice(0, 4);

  const features = [
    { icon: CalendarHeart, text: "Pick the dates the list is open", tile: "bg-marigold-400 text-forest-950" },
    { icon: Tags, text: "Set up to 5 price tiers", tile: "bg-lagoon-500 text-white" },
    { icon: KeyRound, text: "Everyone gets a personal code", tile: "bg-cranberry-500 text-white" },
  ];

  return (
    <main className="flex min-h-dvh flex-col md:flex-row">
      <section className="glow-panel relative overflow-hidden rounded-b-[32px] px-6 pt-[max(env(safe-area-inset-top),24px)] pb-8 text-white md:flex md:w-[52%] md:flex-col md:justify-between md:rounded-none md:px-12 md:py-12">
        <Confetti opacity={0.55} />
        <div className="relative">
          <Logo tone="light" />
        </div>

        <div className="relative mt-6 flex items-center gap-4 md:mt-0 md:block md:max-w-lg">
          <GiftArt className="h-24 w-24 shrink-0 animate-float md:mb-8 md:h-40 md:w-40" />
          <div>
            <h1 className="font-display text-[28px] leading-[1.1] font-bold md:text-5xl">
              One shared{" "}
              <span className="relative inline-block whitespace-nowrap text-marigold-300">
                wish list
                <svg aria-hidden viewBox="0 0 120 10" className="absolute -bottom-1.5 left-0 h-2.5 w-full md:-bottom-2" preserveAspectRatio="none">
                  <path d="M2 6 q 10 -6 20 0 t 20 0 t 20 0 t 20 0 t 20 0 t 16 0" fill="none" stroke="#f5b83d" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </span>{" "}
              for everyone.
            </h1>
            <p className="mt-3 hidden text-lg text-white/80 md:mt-5 md:block">
              Gather the whole crew&apos;s wishes in one cheerful place. No passwords to remember.
            </p>
          </div>
        </div>

        <ul className="relative hidden space-y-3 md:block">
          {features.map(({ icon: Icon, text, tile }) => (
            <li key={text} className="flex items-center gap-3 text-white/90">
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tile}`}>
                <Icon className="h-[18px] w-[18px]" />
              </span>
              {text}
            </li>
          ))}
          <li className="pt-4 text-sm text-white/50">Made for families, friends and every group · {year}</li>
        </ul>
      </section>

      <section className="flex flex-1 items-start justify-center px-5 py-8 md:items-center md:px-12">
        <div className="card w-full max-w-md animate-rise p-6 sm:p-8">
          <SignInForm mode={mode} devMail={!emailIsLive()} />
        </div>
      </section>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { Confetti, GiftArt } from "@/components/decor";
import { CodeInput } from "@/components/code-input";
import { Logo } from "@/components/logo";
import { enterAccessCode } from "../actions/member";

export function JoinCard({
  listId,
  listName,
  initialCode,
}: {
  listId?: string;
  listName?: string;
  initialCode?: string;
}) {
  const [code, setCode] = useState((initialCode ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5));
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const autoTried = useRef(false);

  const submit = (value = code) =>
    start(async () => {
      setError(null);
      const res = await enterAccessCode({ code: value, listId });
      if (res && !res.ok) setError(res.error);
    });

  // The invite link carries the code: open the list straight away.
  useEffect(() => {
    if (!autoTried.current && code.length === 5) {
      autoTried.current = true;
      submit(code);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="glow-panel-alt relative flex min-h-dvh flex-col overflow-hidden px-4 pt-[max(env(safe-area-inset-top),20px)] pb-10 sm:px-10">
      <Confetti opacity={0.6} />
      <div className="relative py-2">
        <Logo tone="light" />
      </div>
      <div className="relative flex flex-1 items-center justify-center pt-16 pb-8">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="relative w-full max-w-md animate-rise rounded-[28px] bg-paper px-6 pt-16 pb-8 text-center shadow-[0_30px_60px_-20px_rgba(0,0,0,0.5)] sm:px-8"
        >
          <GiftArt className="absolute -top-14 left-1/2 h-28 w-28 -translate-x-1/2 animate-float" />
          {listName ? (
            <>
              <p className="eyebrow text-cranberry-500">You&apos;re invited to</p>
              <h1 className="mt-1.5 font-display text-[26px] leading-tight font-bold text-forest-900">{listName}</h1>
            </>
          ) : (
            <h1 className="font-display text-[26px] font-bold text-forest-900">Open your wish list</h1>
          )}
          <p className="mx-auto mt-3 max-w-xs text-slate-500">
            Pop in the 5-character code from your invite email and start wishing.
          </p>
          <div className="mt-6">
            <CodeInput
              length={5}
              size="lg"
              value={code}
              onChange={setCode}
              onComplete={(v) => submit(v)}
              autoFocus={!initialCode}
              disabled={pending}
              label="Access code"
            />
          </div>
          {error && <p className="mt-4 text-sm text-berry-600" role="alert">{error}</p>}
          <button type="submit" className="btn-festive mt-6 w-full py-3.5 text-base" disabled={pending || code.length !== 5}>
            {pending && <Loader2 className="h-4 w-4 animate-spin" />} Open the wish list
          </button>
          <p className="mt-4 text-xs text-slate-400">The link in your email fills this in for you.</p>
          <p className="mt-6 text-xs text-slate-400">
            Organizing a list?{" "}
            <Link href="/" className="font-medium text-forest-700 hover:underline">
              Owner sign-in
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}

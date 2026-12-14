"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { ArrowLeft, Mail, Loader2 } from "lucide-react";
import { requestSignInCode, verifySignInCode } from "./actions/auth";
import { CodeInput } from "@/components/code-input";

export function SignInForm({ mode, devMail }: { mode: "signin" | "create"; devMail: boolean }) {
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [listName, setListName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [noAccount, setNoAccount] = useState(false);
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(0);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (step !== "code") return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [step]);

  const sendCode = () =>
    start(async () => {
      setError(null);
      setNoAccount(false);
      const res = await requestSignInCode({ email, mode });
      if (!res.ok) {
        setError(res.error);
        setNoAccount(Boolean(res.noAccount));
        return;
      }
      setEmail(res.email);
      setResendAt(res.resendAt);
      setNow(Date.now());
      setCode("");
      setStep("code");
    });

  const verify = (value = code) =>
    start(async () => {
      setError(null);
      const res = await verifySignInCode({ email, code: value, listName });
      if (res && !res.ok) setError(res.error);
    });

  const wait = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const waitLabel = `${Math.floor(wait / 60)}:${String(wait % 60).padStart(2, "0")}`;

  if (step === "code") {
    return (
      <div>
        <button
          type="button"
          onClick={() => {
            setStep("email");
            setError(null);
          }}
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-4 w-4" /> Use a different email
        </button>
        <p className="eyebrow text-cranberry-500">Almost there</p>
        <h2 className="mt-1 font-display text-3xl font-bold text-forest-900">Check your email 📬</h2>
        <p className="mt-2 text-slate-500">
          We sent a 6-digit code to <span className="font-medium text-slate-900">{email}</span>. It expires in 10
          minutes.
        </p>
        <form
          className="mt-7"
          onSubmit={(e) => {
            e.preventDefault();
            verify();
          }}
        >
          <CodeInput
            length={6}
            numeric
            autoFocus
            value={code}
            onChange={setCode}
            onComplete={(v) => verify(v)}
            label="Sign-in code"
            disabled={pending}
          />
          {error && <p className="mt-4 text-sm text-berry-600" role="alert">{error}</p>}
          <button type="submit" className="btn-primary mt-6 w-full" disabled={pending || code.length !== 6}>
            {pending && <Loader2 className="h-4 w-4 animate-spin" />} Sign in
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-slate-500">
          Didn&apos;t get it?{" "}
          <button
            type="button"
            className="font-semibold text-forest-700 hover:underline disabled:text-slate-400 disabled:no-underline"
            disabled={wait > 0 || pending}
            onClick={sendCode}
          >
            Resend code
          </button>
          {wait > 0 && <span className="text-slate-400"> (available in {waitLabel})</span>}
        </p>
        {devMail && <DevMailHint />}
      </div>
    );
  }

  return (
    <div>
      <p className="eyebrow text-cranberry-500">{mode === "create" ? "Let's get started" : "Welcome back"}</p>
      <h2 className="mt-1 font-display text-3xl font-bold text-forest-900">
        {mode === "create" ? "Create a wish list 🎁" : "Sign in"}
      </h2>
      <p className="mt-2 text-slate-500">
        {mode === "create"
          ? "Name your list and enter your email. We'll email you a 6-digit code to finish."
          : "Enter the email on your account. We'll email you a 6-digit sign-in code."}
      </p>
      <form
        className="mt-7 space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          sendCode();
        }}
      >
        {mode === "create" && (
          <div>
            <label className="label" htmlFor="listName">Wish list name</label>
            <input
              id="listName"
              className="input"
              placeholder="e.g. Maple Street Gift Exchange 2026"
              value={listName}
              maxLength={80}
              onChange={(e) => setListName(e.target.value)}
              required
            />
          </div>
        )}
        <div>
          <label className="label" htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            className="input"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus
          />
        </div>
        {error && (
          <p className="text-sm text-berry-600" role="alert">
            {error}{" "}
            {noAccount && (
              <Link href="/?new=1" className="font-semibold text-forest-700 underline">
                Create a wish list
              </Link>
            )}
          </p>
        )}
        <button type="submit" className="btn-primary w-full py-3" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />} Email me a code
        </button>
      </form>

      {mode === "signin" ? (
        <>
          <div className="mt-7 rounded-2xl border-2 border-dashed border-marigold-300 bg-marigold-50 px-4 py-3.5 text-sm text-slate-600">
            <span className="font-medium text-slate-800">Invited member?</span> Use the link in your invite email, or{" "}
            <Link href="/join" className="font-semibold text-forest-700 hover:underline">
              enter your access code
            </Link>
            .
          </div>
          <p className="mt-6 text-center text-sm text-slate-500">
            New here?{" "}
            <Link href="/?new=1" className="font-semibold text-forest-700 hover:underline">
              Create a wish list
            </Link>
          </p>
        </>
      ) : (
        <p className="mt-6 text-center text-sm text-slate-500">
          Already have a wish list?{" "}
          <Link href="/" className="font-semibold text-forest-700 hover:underline">
            Sign in
          </Link>
        </p>
      )}
      {devMail && <DevMailHint />}
    </div>
  );
}

function DevMailHint() {
  return (
    <p className="mt-7 rounded-xl bg-lagoon-50 px-3 py-2 text-xs text-lagoon-700">
      Local mode: emails aren&apos;t really sent. Read them in the{" "}
      <a href="/dev/mail" target="_blank" className="font-semibold underline">
        dev mailbox
      </a>{" "}
      or in the terminal running the app.
    </p>
  );
}

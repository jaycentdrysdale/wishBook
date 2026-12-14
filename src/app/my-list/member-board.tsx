"use client";

import { useState, useTransition } from "react";
import {
  CalendarClock,
  Check,
  Clock,
  ExternalLink,
  FileText,
  Gift as GiftIcon,
  Link2,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { Category, Gift } from "@/lib/data";
import type { ListWindow } from "@/lib/dates";
import { plural, shortDate } from "@/lib/dates";
import { firstName, initials, money, possessive, priceRange } from "@/lib/format";
import { Logo } from "@/components/logo";
import { Confetti, GiftArt, Sparkle } from "@/components/decor";
import { accentAt, accentFor, type Accent } from "@/lib/accents";
import { addGift, deleteGift, updateGift } from "../actions/member";
import { memberSignOut } from "../actions/auth";

const MAX = 3;

type Editing = { mode: "add"; categoryId: string } | { mode: "edit"; giftId: string } | null;

export function MemberBoard({
  member,
  list,
  window: win,
  categories,
  gifts,
}: {
  member: { name: string };
  list: { name: string; opensOn: string; closesOn: string };
  window: ListWindow;
  categories: Category[];
  gifts: Gift[];
}) {
  const [editing, setEditing] = useState<Editing>(null);
  const canEdit = win.phase === "open";
  const total = categories.length * MAX;
  const added = gifts.length;
  const byCategory = (id: string) => gifts.filter((g) => g.categoryId === id);
  const first = firstName(member.name);
  const firstVisit = added === 0 && canEdit;

  const pill =
    win.phase === "open"
      ? { text: `Open until ${shortDate(list.closesOn)}`, short: `Until ${shortDate(list.closesOn)}`, cls: "border-mint-200 bg-mint-50 text-forest-800" }
      : win.phase === "upcoming"
        ? { text: `Opens ${shortDate(list.opensOn)}`, short: `Opens ${shortDate(list.opensOn)}`, cls: "border-amber-200 bg-amber-50 text-amber-800" }
        : { text: `Closed ${shortDate(list.closesOn)}`, short: "Closed", cls: "border-slate-200 bg-slate-100 text-slate-600" };

  const done = total > 0 && added >= total;
  const progress = (
    <section className="card overflow-hidden p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-ink">Your progress</h2>
        {done && <span className="animate-pop text-sm font-bold text-leaf-700">All done! 🎉</span>}
      </div>
      <p className="mt-2 text-slate-500">
        <span className="mr-1 font-display text-5xl font-bold text-forest-900">{added}</span> of {total} gifts added
      </p>
      {/* One colored segment per category, filled as gifts are added. */}
      <div className="mt-3 flex gap-1.5">
        {categories.map((c, i) => {
          const n = byCategory(c.id).length;
          return (
            <div key={c.id} className="h-3 flex-1 overflow-hidden rounded-full bg-black/5">
              <div
                className={`h-full rounded-full transition-all duration-500 ${accentAt(i).solid}`}
                style={{ width: `${Math.round((n / MAX) * 100)}%` }}
              />
            </div>
          );
        })}
        {categories.length === 0 && <div className="h-3 flex-1 rounded-full bg-black/5" />}
      </div>
      <ul className="mt-5 hidden space-y-2.5 text-sm lg:block">
        {categories.map((c, i) => {
          const n = byCategory(c.id).length;
          return (
            <li key={c.id} className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-slate-600">
                <span className={`h-2.5 w-2.5 rounded-full ${accentAt(i).solid}`} /> {c.name}
              </span>
              <span className={n >= MAX ? `font-bold ${accentAt(i).text}` : "text-slate-400"}>
                {n >= MAX ? "✓ " : ""}
                {n}/{MAX}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );

  const tips = (
    <section className="card relative overflow-hidden bg-marigold-50 p-5 sm:p-6">
      <Sparkle className="absolute top-4 right-4 h-6 w-6 animate-wiggle" />
      <h2 className="font-bold text-ink">Wishing tips</h2>
      <ul className="mt-3 space-y-2.5 text-sm text-slate-700">
        <li className="flex gap-2"><span aria-hidden>💸</span> Pick gifts that fit each category&apos;s price range.</li>
        <li className="flex gap-2"><span aria-hidden>📏</span> Notes help with sizes, colors or models.</li>
        <li className="flex gap-2"><span aria-hidden>🔗</span> A link shows exactly which item you mean.</li>
      </ul>
    </section>
  );

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-line bg-paper/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Logo tone="solid" />
          <div className="flex items-center gap-2.5 sm:gap-3">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold whitespace-nowrap ${pill.cls}`}>
              <Clock className="h-3.5 w-3.5" /> <span className="hidden sm:inline">{pill.text}</span>
              <span className="sm:hidden">{pill.short}</span>
            </span>
            <span className="hidden text-sm font-semibold text-slate-600 sm:inline">{member.name}</span>
            <details className="relative">
              <summary
                className={`flex h-9 w-9 -rotate-[4deg] cursor-pointer list-none items-center justify-center rounded-xl text-sm font-extrabold transition hover:rotate-0 [&::-webkit-details-marker]:hidden ${accentFor(member.name).solid} ${accentFor(member.name).fg}`}
                aria-label="Account"
              >
                {initials(member.name)}
              </summary>
              <div className="absolute right-0 mt-2 w-44 animate-pop rounded-2xl border border-line bg-paper py-1.5 shadow-xl">
                <p className="truncate px-3.5 py-2 text-xs text-slate-500">{member.name}</p>
                <form action={memberSignOut}>
                  <button className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-sm text-slate-700 hover:bg-black/5">
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </form>
              </div>
            </details>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 pb-[max(env(safe-area-inset-bottom),40px)] sm:px-6 sm:pt-8">
        {firstVisit ? (
          <section className="glow-hero relative animate-rise overflow-hidden rounded-[28px] px-5 py-7 text-white sm:px-9 sm:py-10">
            <Confetti opacity={0.6} />
            <GiftArt className="absolute top-3 -right-3 h-20 w-20 animate-float sm:top-6 sm:right-8 sm:h-40 sm:w-40" />
            <div className="relative max-w-2xl pr-14 sm:pr-40">
              <p className="eyebrow text-marigold-300">{list.name}</p>
              <h1 className="mt-2 font-display text-[34px] leading-tight font-bold sm:text-5xl">
                Welcome, {first}! <span className="inline-block animate-wiggle">👋</span>
              </h1>
              <p className="mt-3 text-white/85 sm:text-lg">
                The organizer has set up {plural(categories.length, "gift category", "gift categories")}. Add up to 3
                gifts in each one. Give each a name, and add notes, a link or a price if it helps.
              </p>
            </div>
            <div className="relative mt-6 flex flex-col gap-2 text-sm sm:flex-row sm:gap-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3 py-1.5 backdrop-blur">
                <CalendarClock className="h-4 w-4 text-marigold-300" /> Add gifts until{" "}
                <strong>{shortDate(list.closesOn)}</strong> ({win.days === 0 ? "last day" : `${plural(win.days, "day")} left`})
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3 py-1.5 backdrop-blur">
                <Sparkles className="h-4 w-4 text-marigold-300" /> You can edit anytime before then
              </span>
            </div>
          </section>
        ) : (
          <section className="animate-rise">
            <p className="eyebrow text-cranberry-500">{list.name}</p>
            <h1 className="mt-1.5 font-display text-[34px] leading-tight font-bold text-forest-900 sm:text-[42px]">
              {possessive(first)} wish list <Sparkle className="h-6 w-6 animate-wiggle sm:h-7 sm:w-7" />
            </h1>
            <p className="mt-2 text-slate-500">
              {win.phase === "open"
                ? `Up to 3 gifts per category. You can edit until the list closes on ${shortDate(list.closesOn)}.`
                : win.phase === "upcoming"
                  ? `The list opens on ${shortDate(list.opensOn)}. You can add gifts from then until ${shortDate(list.closesOn)}.`
                  : `The list closed on ${shortDate(list.closesOn)}. Your gifts are saved, but they can't be changed now.`}
            </p>
          </section>
        )}
        <div className="mt-6 grid gap-5 sm:mt-8 lg:grid-cols-[1fr_300px] lg:gap-6">
          <div className="lg:hidden">{progress}</div>

          <div className="space-y-5">
            {categories.length === 0 && (
              <div className="card p-8 text-center text-slate-500">
                The organizer hasn&apos;t set up any gift categories yet. Check back soon.
              </div>
            )}
            {categories.map((c, i) => (
              <CategoryCard
                key={c.id}
                accent={accentAt(i)}
                category={c}
                gifts={byCategory(c.id)}
                canEdit={canEdit}
                editing={editing}
                setEditing={setEditing}
              />
            ))}
          </div>

          <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
            <div className="hidden lg:block">{progress}</div>
            {tips}
          </aside>
        </div>
      </main>
    </div>
  );
}

function Segments({ n, accent }: { n: number; accent: Accent }) {
  return (
    <span className="flex items-center gap-1" aria-hidden>
      {Array.from({ length: MAX }, (_, i) => (
        <span
          key={i}
          className={`h-2 w-6 rounded-full transition-colors duration-300 ${i < n ? accent.solid : "bg-black/8"}`}
        />
      ))}
    </span>
  );
}

function CategoryCard({
  accent,
  category,
  gifts,
  canEdit,
  editing,
  setEditing,
}: {
  accent: Accent;
  category: Category;
  gifts: Gift[];
  canEdit: boolean;
  editing: Editing;
  setEditing: (e: Editing) => void;
}) {
  const full = gifts.length >= MAX;
  const adding = editing?.mode === "add" && editing.categoryId === category.id;
  const left = MAX - gifts.length;

  return (
    <section className="card relative animate-rise overflow-hidden p-4 pt-5 sm:p-5 sm:pt-6">
      <span aria-hidden className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${accent.ribbon}`} />
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className={`flex h-9 w-9 -rotate-6 items-center justify-center rounded-xl ${accent.solid} ${accent.fg}`}>
            <GiftIcon className="h-[18px] w-[18px]" />
          </span>
          <h2 className="font-display text-xl font-bold text-ink">{category.name}</h2>
          <span className={`chip ${accent.soft} ${accent.text}`}>{priceRange(category.minPrice, category.maxPrice)}</span>
        </div>
        <span className={`flex items-center gap-2 text-sm font-semibold ${full ? accent.text : "text-slate-500"}`}>
          <Segments n={gifts.length} accent={accent} /> {gifts.length} of {MAX}
        </span>
      </div>

      <div className="mt-4 space-y-2.5">
        {gifts.map((g) =>
          editing?.mode === "edit" && editing.giftId === g.id ? (
            <GiftForm key={g.id} gift={g} onClose={() => setEditing(null)} />
          ) : (
            <GiftRow
              key={g.id}
              gift={g}
              accent={accent}
              canEdit={canEdit}
              onEdit={() => setEditing({ mode: "edit", giftId: g.id })}
            />
          ),
        )}

        {canEdit && full && (
          <p className={`flex animate-pop items-start gap-2 rounded-2xl px-4 py-3 text-sm font-semibold ${accent.soft} ${accent.text}`}>
            <span aria-hidden>🎉</span> Category complete! That&apos;s the max of 3. Remove one to swap it out.
          </p>
        )}

        {canEdit && !full && adding && <GiftForm categoryId={category.id} onClose={() => setEditing(null)} />}

        {canEdit && !full && !adding && (
          <button
            type="button"
            onClick={() => setEditing({ mode: "add", categoryId: category.id })}
            className={`group flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-4 text-sm text-slate-600 transition hover:-translate-y-0.5 hover:bg-white ${accent.border} bg-white/60`}
          >
            <span className={`flex h-6 w-6 items-center justify-center rounded-full transition group-hover:rotate-90 ${accent.solid} ${accent.fg}`}>
              <Plus className="h-4 w-4" />
            </span>
            <span className="font-bold text-ink">Add a gift</span>
            <span className="text-slate-400">({plural(left, "spot")} left)</span>
          </button>
        )}

        {!canEdit && gifts.length === 0 && <p className="text-sm text-slate-400">No gifts added.</p>}
      </div>
    </section>
  );
}

function GiftRow({
  gift,
  accent,
  canEdit,
  onEdit,
}: {
  gift: Gift;
  accent: Accent;
  canEdit: boolean;
  onEdit: () => void;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const remove = () => {
    if (!window.confirm(`Remove "${gift.name}" from your list?`)) return;
    start(async () => {
      const res = await deleteGift(gift.id);
      if (!res.ok) setError(res.error);
    });
  };

  return (
    <div
      className={`animate-pop rounded-2xl border border-line bg-white px-4 py-3.5 transition hover:shadow-[0_6px_18px_-12px_rgba(31,42,36,0.35)] ${pending ? "opacity-50" : ""}`}
    >
      <div className="flex items-start gap-3">
        <span className={`mt-0.5 hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:flex ${accent.soft} ${accent.text}`}>
          <GiftIcon className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold break-words text-ink">{gift.name}</p>
          {(gift.notes || gift.url) && (
            <div className="mt-1 flex flex-col gap-1 text-sm sm:flex-row sm:flex-wrap sm:gap-x-4">
              {gift.notes && (
                <span className="inline-flex items-start gap-1.5 text-slate-500">
                  <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span className="break-words">{gift.notes}</span>
                </span>
              )}
              {gift.url && (
                <a
                  href={gift.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-lagoon-700 hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> View item
                </a>
              )}
            </div>
          )}
        </div>
        {gift.price !== null && (
          <span className="shrink-0 rounded-lg bg-cream px-2 py-0.5 font-bold text-ink">{money(gift.price)}</span>
        )}
        {canEdit && (
          <div className="-mr-2 -mt-1 flex shrink-0 items-center">
            <button
              type="button"
              onClick={onEdit}
              className="rounded-xl p-2.5 text-slate-500 transition hover:bg-black/5 hover:text-ink"
              aria-label={`Edit ${gift.name}`}
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={remove}
              disabled={pending}
              className="rounded-xl p-2.5 text-cranberry-500 transition hover:bg-cranberry-50"
              aria-label={`Remove ${gift.name}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
      {error && <p className="mt-2 text-sm text-cranberry-600">{error}</p>}
    </div>
  );
}
function GiftForm({
  gift,
  categoryId,
  onClose,
}: {
  gift?: Gift;
  categoryId?: string;
  onClose: () => void;
}) {
  const [name, setName] = useState(gift?.name ?? "");
  const [notes, setNotes] = useState(gift?.notes ?? "");
  const [url, setUrl] = useState(gift?.url ?? "");
  const [price, setPrice] = useState(gift?.price != null ? String(gift.price) : "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const submit = () =>
    start(async () => {
      setError(null);
      const fields = { name, notes, url, price };
      const res = gift ? await updateGift({ ...fields, id: gift.id }) : await addGift({ ...fields, categoryId: categoryId! });
      if (res.ok) onClose();
      else setError(res.error);
    });

  const optional = <span className="font-normal text-slate-400">(optional)</span>;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="animate-pop rounded-2xl border-2 border-forest-700 bg-mint-50 p-4 ring-4 ring-mint-100 sm:p-5"
    >
      <label className="label" htmlFor="gift-name">Gift name</label>
      <input
        id="gift-name"
        className="input"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="e.g. Cozy scarf"
        maxLength={120}
        required
        autoFocus
      />
      <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_1fr_130px]">
        <div>
          <label className="label" htmlFor="gift-notes">Notes {optional}</label>
          <input
            id="gift-notes"
            className="input"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Size, color, model…"
            maxLength={300}
          />
        </div>
        <div>
          <label className="label" htmlFor="gift-url">Link {optional}</label>
          <div className="relative">
            <Link2 className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="gift-url"
              className="input pl-9"
              type="url"
              inputMode="url"
              autoCapitalize="off"
              autoCorrect="off"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onBlur={() => {
                const v = url.trim();
                if (v && !/^[a-z][a-z0-9+.-]*:/i.test(v)) setUrl(`https://${v}`);
              }}
              placeholder="https://"
            />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="gift-price">Price {optional}</label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">$</span>
            <input
              id="gift-price"
              className="input pl-7"
              inputMode="decimal"
              value={price}
              onChange={(e) => setPrice(e.target.value.replace(/[^0-9.]/g, ""))}
            />
          </div>
        </div>
      </div>
      {error && <p className="mt-3 text-sm text-berry-600" role="alert">{error}</p>}
      <div className="mt-5 flex flex-col gap-3 sm:flex-row-reverse sm:justify-start">
        <button type="submit" className="btn-primary py-3 sm:py-2.5" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Save gift
        </button>
        <button type="button" className="btn-secondary py-3 sm:py-2.5" onClick={onClose} disabled={pending}>
          Cancel
        </button>
      </div>
    </form>
  );
}

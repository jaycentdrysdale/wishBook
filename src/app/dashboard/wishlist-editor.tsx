"use client";

import { useState, useTransition } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Gift,
  PenLine,
  Users,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { saveWishlist } from "../actions/owner";
import type { Category, Wishlist } from "@/lib/data";
import { accentAt } from "@/lib/accents";
import { Sparkle } from "@/components/decor";
import type { ListWindow } from "@/lib/dates";
import { longDate, shortDate, plural } from "@/lib/dates";

const MAX_CATEGORIES = 5;
const ORDINALS = ["1st", "2nd", "3rd", "4th", "5th"];

type Row = {
  key: string;
  id?: string;
  name: string;
  minPrice: string;
  maxPrice: string;
  active: boolean;
  giftCount: number;
};

let keySeq = 0;
const nextKey = () => `new-${++keySeq}`;

function priceToString(n: number | null): string {
  return n === null ? "" : String(n);
}

export function WishlistEditor({
  list,
  ownerEmail,
  categories,
  stats,
  window: win,
}: {
  list: Wishlist;
  ownerEmail: string;
  categories: (Category & { giftCount: number })[];
  stats: { members: number; items: number };
  window: ListWindow;
}) {
  const [name, setName] = useState(list.name);
  const [email, setEmail] = useState(ownerEmail);
  const [opensOn, setOpensOn] = useState(list.opensOn);
  const [closesOn, setClosesOn] = useState(list.closesOn);
  const [rows, setRows] = useState<Row[]>(() =>
    categories.map((c) => ({
      key: c.id,
      id: c.id,
      name: c.name,
      minPrice: priceToString(c.minPrice),
      maxPrice: priceToString(c.maxPrice),
      active: c.active,
      giftCount: c.giftCount,
    })),
  );
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const touch = () => {
    setDirty(true);
    setNotice(null);
  };

  const updateRow = (key: string, patch: Partial<Row>) => {
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
    touch();
  };

  const addRow = () => {
    if (rows.length >= MAX_CATEGORIES) return;
    setRows((rs) => [...rs, { key: nextKey(), name: "", minPrice: "", maxPrice: "", active: true, giftCount: 0 }]);
    touch();
  };

  const removeRow = (row: Row) => {
    if (
      row.giftCount > 0 &&
      !window.confirm(
        `"${row.name || "This category"}" has ${plural(row.giftCount, "gift")} from members. They'll be deleted when you save. Remove it?`,
      )
    ) {
      return;
    }
    setRows((rs) => rs.filter((r) => r.key !== row.key));
    touch();
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= rows.length || from === to) return;
    setRows((rs) => {
      const copy = [...rs];
      const [item] = copy.splice(from, 1);
      copy.splice(to, 0, item);
      return copy;
    });
    touch();
  };

  const save = () =>
    start(async () => {
      setNotice(null);
      const res = await saveWishlist({
        name,
        email,
        opensOn,
        closesOn,
        categories: rows.map((r) => ({
          id: r.id,
          name: r.name,
          minPrice: r.minPrice,
          maxPrice: r.maxPrice,
          active: r.active,
        })),
      });
      if (res.ok) {
        const ids = res.ids ?? [];
        setRows((rs) => rs.map((r, i) => (ids[i] ? { ...r, id: ids[i] } : r)));
        setDirty(false);
        setNotice({ kind: "ok", text: res.message ?? "Saved." });
      } else {
        setNotice({ kind: "error", text: res.error });
      }
    });

  const phaseBadge =
    win.phase === "open"
      ? { text: "Open", cls: "bg-mint-50 text-forest-800 border-mint-200", dot: "bg-forest-700" }
      : win.phase === "upcoming"
        ? { text: "Not open yet", cls: "bg-amber-50 text-amber-800 border-amber-200", dot: "bg-amber-500" }
        : { text: "Closed", cls: "bg-slate-100 text-slate-600 border-slate-200", dot: "bg-slate-400" };

  const windowLine =
    win.phase === "open"
      ? win.days === 0
        ? "Last day to add items"
        : `${plural(win.days, "day")} left to add items`
      : win.phase === "upcoming"
        ? `Opens in ${plural(win.days, "day")}`
        : `Closed on ${shortDate(list.closesOn)}`;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="mx-auto max-w-6xl"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="eyebrow text-cranberry-500">Organizer</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-forest-900 sm:text-4xl">
            Your wish list <Sparkle className="ml-1 h-6 w-6 animate-wiggle align-baseline" />
          </h1>
          <p className="mt-1.5 text-slate-500">
            One list per account. Its name is what members see. Members can add items while the list is open.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {dirty && !pending && <span className="text-sm text-slate-500">Unsaved changes</span>}
          <button type="submit" className="btn-primary shrink-0" disabled={pending}>
            {pending && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
          </button>
        </div>
      </div>

      {notice && (
        <p
          role="status"
          className={`mt-4 rounded-lg px-4 py-2.5 text-sm ${
            notice.kind === "ok" ? "bg-mint-50 text-forest-800" : "bg-berry-50 text-berry-600"
          }`}
        >
          {notice.text}
        </p>
      )}

      <div className="mt-7 grid gap-6 lg:grid-cols-[1fr_340px]">
        <section className="card p-6">
          <SectionTitle icon={PenLine} tile="bg-marigold-100 text-marigold-700">Details</SectionTitle>
          <div className="mt-5 space-y-5">
            <div>
              <label className="label" htmlFor="wl-name">Wish list name</label>
              <input
                id="wl-name"
                className="input"
                value={name}
                maxLength={80}
                required
                onChange={(e) => {
                  setName(e.target.value);
                  touch();
                }}
              />
            </div>
            <div>
              <label className="label" htmlFor="wl-email">Account owner email</label>
              <input
                id="wl-email"
                type="email"
                className="input"
                value={email}
                required
                onChange={(e) => {
                  setEmail(e.target.value);
                  touch();
                }}
              />
              <p className="mt-1.5 text-xs text-slate-500">Sign-in codes are sent here. No password is stored.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <div>
                <label className="label" htmlFor="wl-opens">Opens on</label>
                <input
                  id="wl-opens"
                  type="date"
                  className="input"
                  value={opensOn}
                  required
                  onChange={(e) => {
                    setOpensOn(e.target.value);
                    touch();
                  }}
                />
              </div>
              <div>
                <label className="label" htmlFor="wl-closes">Closes on</label>
                <input
                  id="wl-closes"
                  type="date"
                  className="input"
                  value={closesOn}
                  min={opensOn}
                  required
                  onChange={(e) => {
                    setClosesOn(e.target.value);
                    touch();
                  }}
                />
              </div>
            </div>
          </div>
        </section>

        <section className="card p-6">
          <div className="flex items-center justify-between">
            <SectionTitle icon={CalendarDays} tile="bg-lagoon-100 text-lagoon-700">Status</SectionTitle>
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${phaseBadge.cls}`}>
              <span className={`h-2 w-2 rounded-full ${phaseBadge.dot}`} /> {phaseBadge.text}
            </span>
          </div>
          <div className="mt-5 flex items-start gap-3 rounded-2xl bg-gradient-to-br from-mint-50 to-lagoon-50 p-4">
            <CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-forest-700" />
            <div className="text-sm">
              <p className="font-semibold text-slate-900">
                {shortDate(list.opensOn)} – {longDate(list.closesOn)}
              </p>
              <p className="text-slate-600">{windowLine}</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Stat label="Members" value={stats.members} icon={Users} tile="bg-plum-100 text-plum-700" />
            <Stat label="Items added" value={stats.items} icon={Gift} tile="bg-cranberry-100 text-cranberry-600" />
          </div>
        </section>
      </div>

      <section className="card mt-6 p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <SectionTitle icon={Gift} tile="bg-cranberry-100 text-cranberry-600">Gift categories</SectionTitle>
            <p className="mt-1 text-sm text-slate-500">Up to 5 tiers, each with its own color. Inactive categories are hidden from members.</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-500">
              {rows.length} of {MAX_CATEGORIES} used
            </span>
            <button type="button" className="btn-secondary" onClick={addRow} disabled={rows.length >= MAX_CATEGORIES}>
              <Plus className="h-4 w-4" /> Add category
            </button>
          </div>
        </div>

        <div className="mt-5 overflow-hidden rounded-2xl border border-line bg-white">
          <div className="hidden grid-cols-[32px_1fr_130px_130px_130px_40px] gap-4 bg-cream px-4 py-2.5 text-xs font-bold tracking-wide text-slate-500 uppercase md:grid">
            <span />
            <span>Name</span>
            <span>Min price</span>
            <span>Max price</span>
            <span>Active</span>
            <span />
          </div>

          {rows.length === 0 && (
            <p className="px-4 py-8 text-center text-sm text-slate-500">
              No categories yet. Add one so members can start adding gifts.
            </p>
          )}

          {rows.map((row, index) => (
            <div
              key={row.key}
              draggable={dragIndex === index}
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", String(index));
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const from = Number(e.dataTransfer.getData("text/plain"));
                if (!Number.isNaN(from)) move(from, index);
                setDragIndex(null);
              }}
              onDragEnd={() => setDragIndex(null)}
              className={`relative grid grid-cols-[1fr_1fr] gap-3 border-t border-line p-4 first:border-t-0 md:grid-cols-[32px_1fr_130px_130px_130px_40px] md:items-center md:gap-4 md:border-t md:py-3 ${
                row.active ? "" : "bg-slate-50/70"
              }`}
            >
              <span
                className="hidden cursor-grab items-center justify-center md:flex"
                onPointerDown={() => setDragIndex(index)}
                onPointerUp={() => setDragIndex(null)}
                title="Drag to reorder"
              >
                <span className={`h-3.5 w-3.5 rounded-full ${accentAt(index).solid} ring-4 ring-white`} />
              </span>

              <div className="col-span-2 md:col-span-1">
                <span className={`absolute inset-y-0 left-0 w-1 ${accentAt(index).solid} md:hidden`} />
                <label className="label md:sr-only" htmlFor={`cat-name-${row.key}`}>Name</label>
                <input
                  id={`cat-name-${row.key}`}
                  className="input"
                  placeholder="e.g. Stocking Stuffers"
                  value={row.name}
                  maxLength={40}
                  onChange={(e) => updateRow(row.key, { name: e.target.value })}
                />
              </div>
              <PriceInput
                id={`cat-min-${row.key}`}
                label="Min price"
                value={row.minPrice}
                onChange={(v) => updateRow(row.key, { minPrice: v })}
              />
              <PriceInput
                id={`cat-max-${row.key}`}
                label="Max price"
                value={row.maxPrice}
                onChange={(v) => updateRow(row.key, { maxPrice: v })}
              />

              <label className="flex cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={row.active}
                  onChange={(e) => updateRow(row.key, { active: e.target.checked })}
                />
                <span className="relative h-6 w-11 rounded-full bg-slate-200 transition peer-checked:bg-leaf-500 peer-focus-visible:ring-3 peer-focus-visible:ring-mint-200 after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
                <span className="text-sm text-slate-500">{row.active ? "Active" : "Inactive"}</span>
              </label>

              <div className="flex items-center justify-end gap-1">
                <button
                  type="button"
                  className="rounded-md p-2 text-slate-400 hover:bg-slate-100 md:hidden"
                  onClick={() => move(index, index - 1)}
                  disabled={index === 0}
                  aria-label="Move up"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  className="rounded-md p-2 text-slate-400 hover:bg-slate-100 md:hidden"
                  onClick={() => move(index, index + 1)}
                  disabled={index === rows.length - 1}
                  aria-label="Move down"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  className="rounded-md p-2 text-berry-500 hover:bg-berry-50"
                  onClick={() => removeRow(row)}
                  aria-label={`Delete ${row.name || "category"}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}

          {rows.length < MAX_CATEGORIES && (
            <button
              type="button"
              onClick={addRow}
              className="flex w-full items-center gap-2 border-t-2 border-dashed border-line px-4 py-3.5 text-sm font-semibold text-slate-500 transition hover:bg-mint-50 hover:text-forest-700"
            >
              <Plus className="h-4 w-4" /> Add a {ORDINALS[rows.length]} category
            </button>
          )}
        </div>

        <div className="mt-5 flex justify-end md:hidden">
          <button type="submit" className="btn-primary w-full" disabled={pending}>
            {pending && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
          </button>
        </div>
      </section>
    </form>
  );
}

function Stat({
  label,
  value,
  icon: Icon,
  tile,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  tile: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-white p-3.5">
      <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tile}`}>
        <Icon className="h-4 w-4" />
      </span>
      <p className="mt-2 text-sm text-slate-500">{label}</p>
      <p className="font-display text-3xl font-bold text-ink">{value}</p>
    </div>
  );
}

function SectionTitle({
  icon: Icon,
  tile,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  tile: string;
  children: React.ReactNode;
}) {
  return (
    <h2 className="flex items-center gap-2.5 text-lg font-bold text-ink">
      <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tile}`}>
        <Icon className="h-4 w-4" />
      </span>
      {children}
    </h2>
  );
}

function PriceInput({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="label md:sr-only" htmlFor={id}>{label}</label>
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">$</span>
        <input
          id={id}
          className="input pl-7"
          inputMode="decimal"
          placeholder="0"
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/[^0-9.]/g, ""))}
        />
      </div>
    </div>
  );
}

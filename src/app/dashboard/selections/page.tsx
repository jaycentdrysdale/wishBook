import { io } from "next/cache";
import { redirect } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { getOwnerSession } from "@/lib/session";
import { getCategories, getGiftsForWishlist, getMembers, getWishlistByOwner } from "@/lib/data";
import { listWindow, longDate, plural, shortDate } from "@/lib/dates";
import { initials, money, priceRange } from "@/lib/format";
import { accentAt, accentFor } from "@/lib/accents";
import { PrintButton } from "./print-button";

// Every page here is personal to the signed-in visitor, so it renders per request.
export const instant = false;

export default async function SelectionsPage() {
  await io();
  const session = await getOwnerSession();
  if (!session) redirect("/");
  const list = await getWishlistByOwner(session.ownerId);
  if (!list) redirect("/dashboard");

  const [categories, members, gifts] = await Promise.all([
    getCategories(list.id),
    getMembers(list.id),
    getGiftsForWishlist(list.id),
  ]);
  const win = listWindow(list.opensOn, list.closesOn);
  const withGifts = members.filter((m) => gifts.some((g) => g.memberId === m.id)).length;
  const total = gifts.reduce((sum, g) => sum + (g.price ?? 0), 0);

  const status =
    win.phase === "open"
      ? `Open until ${longDate(list.closesOn)}. Members can still change their selections.`
      : win.phase === "upcoming"
        ? `Opens ${longDate(list.opensOn)}.`
        : `Closed on ${longDate(list.closesOn)}. These selections are final.`;

  return (
    <div className="mx-auto max-w-5xl print:max-w-none">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="eyebrow text-cranberry-500 print:text-black">{list.name}</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-forest-900 sm:text-4xl print:text-black">Member selections</h1>
          <p className="mt-1.5 text-slate-500 print:text-slate-700">
            {shortDate(list.opensOn)} – {longDate(list.closesOn)}. {status}
          </p>
        </div>
        <PrintButton disabled={gifts.length === 0} />
      </div>

      <div className="mt-6 grid grid-cols-3 gap-3 print:mt-4">
        <Stat label="Gifts selected" value={String(gifts.length)} tone="border-t-cranberry-500" />
        <Stat label="Members with gifts" value={`${withGifts} of ${members.length}`} tone="border-t-lagoon-500" />
        <Stat label="Total of listed prices" value={money(total) || "$0"} tone="border-t-marigold-400" />
      </div>

      {members.length === 0 ? (
        <p className="card mt-6 p-10 text-center text-slate-500">No members yet. Add members to start collecting wishes.</p>
      ) : (
        <div className="mt-6 space-y-5 print:mt-5 print:space-y-4">
          {members.map((m) => {
            const mine = gifts.filter((g) => g.memberId === m.id);
            return (
              <section key={m.id} className="card break-inside-avoid p-5 sm:p-6 print:rounded-none print:border-slate-300 print:p-4 print:bg-white print:shadow-none">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3 print:border-slate-300">
                  <div className="flex items-center gap-3">
                    <span className={`flex h-10 w-10 -rotate-[4deg] items-center justify-center rounded-2xl text-sm font-extrabold print:hidden ${accentFor(m.name).solid} ${accentFor(m.name).fg}`}>
                      {initials(m.name)}
                    </span>
                    <div>
                      <h2 className="text-lg font-semibold text-slate-900">{m.name}</h2>
                      <p className="text-sm text-slate-500">
                        {m.email}
                        {m.phone ? ` · ${m.phone}` : ""}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm text-slate-500">{plural(mine.length, "gift")}</span>
                </div>

                {mine.length === 0 ? (
                  <p className="pt-3 text-sm text-slate-400 italic">
                    {m.status === "joined" ? "Hasn't added any gifts yet." : "Hasn't opened the list yet."}
                  </p>
                ) : (
                  <div className="space-y-4 pt-4">
                    {categories
                      .filter((c) => mine.some((g) => g.categoryId === c.id))
                      .map((c) => (
                        <div key={c.id} className="break-inside-avoid">
                          <h3 className="flex flex-wrap items-center gap-2 text-sm font-bold text-ink">
                            <span className={`h-2.5 w-2.5 rounded-full print:hidden ${accentAt(categories.indexOf(c)).solid}`} />
                            {c.name}
                            <span className={`chip print:border print:border-slate-300 print:bg-white ${accentAt(categories.indexOf(c)).soft} ${accentAt(categories.indexOf(c)).text}`}>{priceRange(c.minPrice, c.maxPrice)}</span>
                            {!c.active && <span className="text-xs font-normal text-slate-400">(inactive category, hidden from members)</span>}
                          </h3>
                          <ol className="mt-2 divide-y divide-line/70 rounded-2xl border border-line bg-white print:divide-slate-300 print:rounded-none print:border-slate-300">
                            {mine
                              .filter((g) => g.categoryId === c.id)
                              .map((g) => (
                                <li key={g.id} className="flex items-start gap-4 px-4 py-2.5 print:px-3 print:py-2">
                                  <div className="min-w-0 flex-1">
                                    <p className="font-medium break-words text-slate-900">{g.name}</p>
                                    {g.notes && <p className="text-sm break-words text-slate-500 print:text-slate-700">{g.notes}</p>}
                                    {g.url && (
                                      <>
                                        <a
                                          href={g.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-1 text-sm font-medium text-forest-700 hover:underline print:hidden"
                                        >
                                          <ExternalLink className="h-3.5 w-3.5" /> View item
                                        </a>
                                        <p className="hidden text-xs break-all text-slate-600 print:block">{g.url}</p>
                                      </>
                                    )}
                                  </div>
                                  <span className="shrink-0 font-semibold text-slate-800">
                                    {g.price !== null ? money(g.price) : <span className="font-normal text-slate-400">—</span>}
                                  </span>
                                </li>
                              ))}
                          </ol>
                        </div>
                      ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className={`card border-t-4 p-3.5 sm:p-4 print:rounded-none print:border-slate-300 print:bg-white print:shadow-none ${tone}`}>
      <p className="text-xs text-slate-500 sm:text-sm">{label}</p>
      <p className="mt-0.5 font-display text-2xl font-bold text-ink sm:text-3xl">{value}</p>
    </div>
  );
}

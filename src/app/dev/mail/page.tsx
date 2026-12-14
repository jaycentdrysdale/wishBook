import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { all } from "@/lib/db";
import { devToolsEnabled } from "@/lib/dev";
import { emailIsLive } from "@/lib/mail";
import { Logo } from "@/components/logo";
import { clearOutbox, devSignInMember, devSignInOwner, loadDemoData } from "../../actions/dev";

type Mail = { id: string; to_email: string; subject: string; text_body: string; html_body: string; created_at: string };

// Every page here is personal to the signed-in visitor, so it renders per request.
export const instant = false;

export default async function DevMailPage() {
  await connection();
  if (!devToolsEnabled()) notFound();

  const [mails, owners, members] = await Promise.all([
    all<Mail>("SELECT * FROM wb_outbox ORDER BY created_at DESC LIMIT 50"),
    all<{ id: string; email: string; list_name: string | null }>(
      "SELECT o.id, o.email, w.name AS list_name FROM wb_owners o LEFT JOIN wb_wishlists w ON w.owner_id = o.id ORDER BY o.created_at",
    ),
    all<{ id: string; name: string; access_code: string; wishlist_id: string; list_name: string }>(
      "SELECT m.id, m.name, m.access_code, m.wishlist_id, w.name AS list_name FROM wb_members m JOIN wb_wishlists w ON w.id = m.wishlist_id ORDER BY w.name, m.created_at",
    ),
  ]);

  return (
    <div className="min-h-dvh">
      <header className="bg-forest-900 px-6 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <Logo tone="light" />
          <span className="rounded-full bg-amber-300 px-3 py-1 text-xs font-bold text-amber-950">DEV TOOLS</span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
        <section className="card p-6">
          <h1 className="font-display text-2xl font-bold text-forest-900">Local testing</h1>
          <p className="mt-1 text-sm text-slate-500">
            This page only exists in local development. Email delivery is{" "}
            <strong>{emailIsLive() ? "live (Resend)" : "stubbed: messages land in the mailbox below"}</strong>.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <form action={loadDemoData}>
              <button className="btn-primary">Load demo data</button>
            </form>
            <Link href="/" className="btn-secondary">Owner sign-in page</Link>
            <Link href="/join" className="btn-secondary">Member code page</Link>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Demo data creates owner@example.com with &quot;Maple Street Gift Exchange&quot;, 4 categories, 4 members and some
            gifts. Loading it again resets it.
          </p>

          {owners.length > 0 && (
            <div className="mt-6">
              <h2 className="text-sm font-semibold text-slate-800">Skip the code: sign in as an owner</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {owners.map((o) => (
                  <form key={o.id} action={devSignInOwner.bind(null, o.email)}>
                    <button className="btn-secondary py-1.5 text-xs">
                      {o.email}
                      {o.list_name ? ` · ${o.list_name}` : ""}
                    </button>
                  </form>
                ))}
              </div>
            </div>
          )}

          {members.length > 0 && (
            <div className="mt-6">
              <h2 className="text-sm font-semibold text-slate-800">Open a member&apos;s page</h2>
              <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
                {members.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-sm">
                    <span>
                      <span className="font-medium">{m.name}</span>{" "}
                      <span className="text-slate-400">· {m.list_name}</span>
                    </span>
                    <span className="flex items-center gap-3">
                      <a className="font-mono text-forest-700 hover:underline" href={`/join/${m.wishlist_id}?code=${m.access_code}`}>
                        invite link ({m.access_code})
                      </a>
                      <form action={devSignInMember.bind(null, m.id)}>
                        <button className="btn-secondary py-1 text-xs">Open as {m.name.split(" ")[0]}</button>
                      </form>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-forest-900">Dev mailbox</h2>
            {mails.length > 0 && (
              <form action={clearOutbox}>
                <button className="btn-ghost text-xs">Clear</button>
              </form>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500">Newest first. Refresh the page to see new mail.</p>
          {mails.length === 0 ? (
            <p className="card mt-4 p-8 text-center text-sm text-slate-500">No mail yet.</p>
          ) : (
            <div className="mt-4 space-y-4">
              {mails.map((m) => (
                <details key={m.id} className="card overflow-hidden" open={m === mails[0]}>
                  <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 px-5 py-3.5">
                    <span>
                      <span className="font-medium text-slate-900">{m.subject}</span>
                      <span className="ml-2 text-sm text-slate-500">to {m.to_email}</span>
                    </span>
                    <span className="text-xs text-slate-400">{new Date(m.created_at).toLocaleString()}</span>
                  </summary>
                  <iframe
                    title={m.subject}
                    srcDoc={m.html_body}
                    sandbox="allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
                    className="h-[420px] w-full border-t border-slate-200"
                  />
                </details>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

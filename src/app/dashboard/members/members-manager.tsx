"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  Check,
  Link2,
  Loader2,
  Mail,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  X,
} from "lucide-react";
import type { Member } from "@/lib/data";
import { generateAccessCode } from "@/lib/codes";
import { initials } from "@/lib/format";
import { accentFor } from "@/lib/accents";
import { GiftArt } from "@/components/decor";
import {
  addMember,
  regenerateMemberCode,
  removeMember,
  sendAllInvites,
  sendInvite,
  updateMember,
  type ActionResult,
} from "../../actions/owner";

type Row = Member & { giftCount: number };
type Notice = { kind: "ok" | "error"; text: string } | null;

const STATUS: Record<Member["status"], { label: string; cls: string }> = {
  joined: { label: "🎉 Joined", cls: "border-leaf-100 bg-leaf-50 text-leaf-700" },
  invited: { label: "✉️ Invited", cls: "border-marigold-100 bg-marigold-50 text-marigold-700" },
  not_sent: { label: "Not sent", cls: "border-line bg-cream text-slate-600" },
};

export function MembersManager({ listId, members }: { listId: string; members: Row[] }) {
  const [notice, setNotice] = useState<Notice>(null);
  const [modal, setModal] = useState<{ mode: "add" } | { mode: "edit"; member: Row } | null>(null);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const runAction = (fn: () => Promise<ActionResult>) =>
    start(async () => {
      setMenuFor(null);
      const res = await fn();
      setNotice(res.ok ? { kind: "ok", text: res.message ?? "Done." } : { kind: "error", text: res.error });
    });

  const copyLink = async (m: Row) => {
    setMenuFor(null);
    const link = `${window.location.origin}/join/${listId}?code=${m.accessCode}`;
    try {
      await navigator.clipboard.writeText(link);
      setNotice({ kind: "ok", text: `Invite link for ${m.name} copied.` });
    } catch {
      window.prompt("Copy this invite link:", link);
    }
  };

  const confirmRemove = (m: Row) => {
    setMenuFor(null);
    const gifts = m.giftCount ? ` Their ${m.giftCount} gift${m.giftCount === 1 ? "" : "s"} will be deleted too.` : "";
    if (window.confirm(`Remove ${m.name} from the wish list?${gifts}`)) runAction(() => removeMember(m.id));
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="eyebrow text-cranberry-500">The crew</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-forest-900 sm:text-4xl">Members</h1>
          <p className="mt-1.5 text-slate-500">
            Each member gets a personal 5-character access code and a link to the list.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            className="btn-secondary flex-1 sm:flex-none"
            disabled={pending || members.length === 0}
            onClick={() => runAction(sendAllInvites)}
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Send all invites
          </button>
          <button type="button" className="btn-primary flex-1 sm:flex-none" onClick={() => setModal({ mode: "add" })}>
            <Plus className="h-4 w-4" /> Add member
          </button>
        </div>
      </div>

      {notice && (
        <p
          role="status"
          className={`mt-5 flex items-start justify-between gap-3 rounded-lg px-4 py-2.5 text-sm ${
            notice.kind === "ok" ? "bg-mint-50 text-forest-800" : "bg-berry-50 text-berry-600"
          }`}
        >
          {notice.text}
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss">
            <X className="h-4 w-4" />
          </button>
        </p>
      )}

      <div className="card mt-7">
        {members.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <GiftArt className="mx-auto mb-3 h-20 w-20" />
            <p className="font-display text-xl font-bold text-ink">No members yet</p>
            <p className="mt-1 text-sm text-slate-500">Add the people who should share their wishes.</p>
            <button type="button" className="btn-primary mt-5" onClick={() => setModal({ mode: "add" })}>
              <Plus className="h-4 w-4" /> Add member
            </button>
          </div>
        ) : (
          <>
            <div className="hidden grid-cols-[1.4fr_1.4fr_1fr_110px_110px_44px] gap-4 rounded-t-[22px] border-b border-line bg-cream px-6 py-3 text-xs font-bold tracking-wide text-slate-500 uppercase xl:grid">
              <span>Name</span>
              <span>Email</span>
              <span>Phone</span>
              <span>Code</span>
              <span>Status</span>
              <span />
            </div>
            <ul>
              {members.map((m) => (
                <li
                  key={m.id}
                  className="relative grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 border-b border-line/70 px-4 py-4 transition last:border-b-0 hover:bg-white sm:px-6 xl:grid-cols-[1.4fr_1.4fr_1fr_110px_110px_44px] xl:items-center xl:gap-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-sm font-extrabold ${accentFor(m.name).solid} ${accentFor(m.name).fg} rotate-[-4deg]`}>
                      {initials(m.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900">{m.name}</p>
                      <p className="truncate text-sm text-slate-500 xl:hidden">{m.email}</p>
                    </div>
                  </div>
                  <span className="hidden truncate text-slate-600 xl:block">{m.email}</span>
                  <span className="col-span-2 text-sm text-slate-600 xl:col-span-1 xl:text-base">
                    {m.phone || <span className="text-slate-400">—</span>}
                  </span>
                  <span className="order-first col-start-2 row-start-1 flex items-center gap-2 xl:order-none xl:col-auto xl:row-auto">
                    <code className="rounded-lg bg-forest-900 px-2.5 py-1 font-mono text-sm font-bold tracking-[0.25em] text-marigold-300 shadow-[0_2px_0_var(--color-forest-950)]">
                      {m.accessCode}
                    </code>
                  </span>
                  <span>
                    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS[m.status].cls}`}>
                      {STATUS[m.status].label}
                    </span>
                    {m.giftCount > 0 && (
                      <span className="ml-2 text-xs text-slate-500 xl:mt-1 xl:ml-0 xl:block">
                        {m.giftCount} gift{m.giftCount === 1 ? "" : "s"}
                      </span>
                    )}
                  </span>
                  <div className="relative justify-self-end">
                    <button
                      type="button"
                      className="rounded-md p-2 text-slate-500 hover:bg-slate-100"
                      aria-label={`Actions for ${m.name}`}
                      aria-expanded={menuFor === m.id}
                      onClick={() => setMenuFor(menuFor === m.id ? null : m.id)}
                    >
                      <MoreHorizontal className="h-5 w-5" />
                    </button>
                    {menuFor === m.id && (
                      <RowMenu onClose={() => setMenuFor(null)}>
                        <MenuItem icon={Mail} onClick={() => runAction(() => sendInvite(m.id))}>
                          {m.status === "not_sent" ? "Send invite" : "Resend invite"}
                        </MenuItem>
                        <MenuItem icon={Link2} onClick={() => copyLink(m)}>
                          Copy invite link
                        </MenuItem>
                        <MenuItem
                          icon={RefreshCw}
                          onClick={() => {
                            if (window.confirm(`Give ${m.name} a new access code? Their old code will stop working.`)) {
                              runAction(() => regenerateMemberCode(m.id));
                            } else setMenuFor(null);
                          }}
                        >
                          Regenerate code
                        </MenuItem>
                        <MenuItem
                          icon={Pencil}
                          onClick={() => {
                            setMenuFor(null);
                            setModal({ mode: "edit", member: m });
                          }}
                        >
                          Edit
                        </MenuItem>
                        <MenuItem icon={Trash2} danger onClick={() => confirmRemove(m)}>
                          Remove
                        </MenuItem>
                      </RowMenu>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      {members.length > 0 && (
        <p className="mt-4 text-sm text-slate-500">Row menu: resend invite, copy link, regenerate code, edit, remove.</p>
      )}

      {modal && (
        <MemberModal
          member={modal.mode === "edit" ? modal.member : null}
          onClose={() => setModal(null)}
          onDone={(text) => {
            setModal(null);
            setNotice({ kind: "ok", text });
          }}
          onPartialError={(text) => {
            setModal(null);
            setNotice({ kind: "error", text });
          }}
        />
      )}
    </div>
  );
}

function RowMenu({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);
  return (
    <div
      ref={ref}
      role="menu"
      className="absolute top-full right-0 z-20 mt-1 w-52 overflow-hidden rounded-2xl border border-line bg-paper py-1.5 shadow-xl"
    >
      {children}
    </div>
  );
}

function MenuItem({
  icon: Icon,
  children,
  onClick,
  danger,
}: {
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm hover:bg-slate-50 ${
        danger ? "text-berry-600" : "text-slate-700"
      }`}
    >
      <Icon className="h-4 w-4" /> {children}
    </button>
  );
}

function MemberModal({
  member,
  onClose,
  onDone,
  onPartialError,
}: {
  member: Row | null;
  onClose: () => void;
  onDone: (text: string) => void;
  onPartialError: (text: string) => void;
}) {
  const [name, setName] = useState(member?.name ?? "");
  const [email, setEmail] = useState(member?.email ?? "");
  const [phone, setPhone] = useState(member?.phone ?? "");
  const [code, setCode] = useState(member?.accessCode ?? generateAccessCode());
  const [sendNow, setSendNow] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = () =>
    start(async () => {
      setError(null);
      const input = { name, email, phone, accessCode: code };
      const res = member ? await updateMember({ ...input, id: member.id }) : await addMember({ ...input, sendNow });
      if (res.ok) onDone(res.message ?? "Saved.");
      else if (!member && res.error.includes("was added")) onPartialError(res.error);
      else setError(res.error);
    });

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="member-modal-title"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="max-h-[92dvh] w-full max-w-lg animate-rise overflow-y-auto rounded-t-[28px] border-t-8 border-cranberry-500 bg-paper p-6 pb-[max(env(safe-area-inset-bottom),24px)] shadow-xl sm:rounded-2xl sm:pb-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="member-modal-title" className="font-display text-[26px] font-bold text-forest-900">
              {member ? "Edit member" : "Add a member"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {member
                ? "Changing the code signs them out until they use the new one."
                : "We'll email them their code and a link to the wish list."}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 space-y-4">
          <div>
            <label className="label" htmlFor="m-name">Full name</label>
            <input id="m-name" className="input" value={name} onChange={(e) => setName(e.target.value)} required autoFocus maxLength={60} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="m-email">Email</label>
              <input id="m-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div>
              <label className="label" htmlFor="m-phone">Phone</label>
              <input id="m-phone" type="tel" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={30} />
            </div>
          </div>
          <div>
            <span className="label">Access code</span>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex gap-2" aria-label={`Access code ${code.split("").join(" ")}`}>
                {code.split("").map((ch, i) => (
                  <span
                    key={`${code}-${i}`}
                    style={{ animationDelay: `${i * 40}ms` }}
                    className="flex h-12 w-10 animate-pop items-center justify-center rounded-xl bg-forest-900 font-mono text-lg font-bold text-marigold-300 shadow-[0_3px_0_var(--color-forest-950)]"
                  >
                    {ch}
                  </span>
                ))}
              </div>
              <button type="button" className="btn-secondary" onClick={() => setCode(generateAccessCode())}>
                <RefreshCw className="h-4 w-4" /> Regenerate
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Auto-generated, unique, letters and numbers. Lookalikes (0/O, 1/I) are excluded.
            </p>
          </div>
          {!member && (
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={sendNow}
                onChange={(e) => setSendNow(e.target.checked)}
                className="h-4 w-4 rounded accent-forest-700"
              />
              Email the invite now
            </label>
          )}
        </div>

        {error && <p className="mt-4 text-sm text-berry-600" role="alert">{error}</p>}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={pending}>
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : member ? (
              <Check className="h-4 w-4" />
            ) : sendNow ? (
              <Mail className="h-4 w-4" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            {member ? "Save member" : sendNow ? "Add and send invite" : "Add member"}
          </button>
        </div>
      </form>
    </div>
  );
}

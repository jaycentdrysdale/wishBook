import "server-only";
import { headers } from "next/headers";
import { run } from "./db";
import { newId } from "./codes";

/**
 * Email delivery.
 *
 * - If RESEND_API_KEY is set, mail is sent through Resend (https://resend.com).
 * - Otherwise (local development) mail is NOT sent: it is printed to the terminal
 *   and saved to the dev mailbox, which you can read at /dev/mail.
 */

export type Mail = { to: string; subject: string; text: string; html: string };

export function emailIsLive(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

export async function sendMail(mail: Mail): Promise<void> {
  if (emailIsLive()) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "Wishbook <onboarding@resend.dev>",
        to: [mail.to],
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(`Email could not be sent (${res.status}). ${detail}`.trim());
    }
    return;
  }

  if (process.env.VERCEL && process.env.ENABLE_DEV_TOOLS !== "true") {
    // Without this, sign-in codes would silently go to a mailbox nobody can read.
    throw new Error("Email is not set up. Add RESEND_API_KEY (and EMAIL_FROM) in the Vercel project settings.");
  }

  await run(
    "INSERT INTO wb_outbox (id, to_email, subject, text_body, html_body, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    [newId(), mail.to, mail.subject, mail.text, mail.html, new Date().toISOString()],
  );
  console.log(
    `\n[wishbook dev mail] To: ${mail.to}\nSubject: ${mail.subject}\n${mail.text}\n(also visible at /dev/mail)\n`,
  );
}

/** Base URL of the running app, for links in emails. */
export async function appUrl(): Promise<string> {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const proto =
    h.get("x-forwarded-proto") || (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function layout(inner: string): string {
  return `<!doctype html><html><body style="margin:0;background:#f9f7f3;font-family:Arial,Helvetica,sans-serif;color:#1e293b">
<div style="max-width:480px;margin:0 auto;padding:32px 20px">
<div style="font-family:Georgia,serif;font-weight:bold;font-size:20px;color:#0f3724;margin-bottom:20px">🎁 Wishbook</div>
<div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:28px">${inner}</div>
</div></body></html>`;
}

export function signInCodeEmail(to: string, code: string): Mail {
  return {
    to,
    subject: `${code} is your Wishbook sign-in code`,
    text: `Your Wishbook sign-in code is ${code}\n\nIt expires in 10 minutes. If you didn't ask for it, you can ignore this email.`,
    html: layout(`<p style="margin:0 0 12px;font-size:15px">Your sign-in code is</p>
<p style="margin:0 0 16px;font-size:32px;letter-spacing:8px;font-weight:bold;color:#0f3724">${esc(code)}</p>
<p style="margin:0;font-size:13px;color:#64748b">It expires in 10 minutes. If you didn't ask for it, you can ignore this email.</p>`),
  };
}

export function inviteEmail(opts: {
  to: string;
  memberName: string;
  listName: string;
  code: string;
  link: string;
  closesOn: string;
}): Mail {
  const { to, memberName, listName, code, link, closesOn } = opts;
  return {
    to,
    subject: `You're invited to ${listName}`,
    text: `Hi ${memberName},\n\nYou're invited to add your wishes to "${listName}" on Wishbook.\n\nOpen your list: ${link}\nYour access code: ${code}\n\nYou can add gifts until ${closesOn}.`,
    html: layout(`<p style="margin:0 0 4px;font-size:12px;font-weight:bold;letter-spacing:1px;color:#b42332;text-transform:uppercase">You're invited to</p>
<p style="margin:0 0 16px;font-family:Georgia,serif;font-size:22px;font-weight:bold;color:#0f3724">${esc(listName)}</p>
<p style="margin:0 0 16px;font-size:15px">Hi ${esc(memberName)}, add the gifts you'd love to receive. You can edit them until ${esc(closesOn)}.</p>
<p style="margin:0 0 6px;font-size:13px;color:#64748b">Your access code</p>
<p style="margin:0 0 20px;font-family:monospace;font-size:26px;letter-spacing:6px;font-weight:bold">${esc(code)}</p>
<a href="${esc(link)}" style="display:inline-block;background:#1f6b45;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:8px">Open the wish list</a>`),
  };
}

# Wishbook

One shared wish list for any group. An owner signs in with an emailed code (no passwords), sets the dates the list is open, defines up to 5 gift categories with price ranges, and invites members. Each member gets a personal 5-character access code and adds up to 3 gifts per category from their phone or computer.

Built with Next.js 16 (App Router, server actions), React 19, Tailwind CSS 4 and SQLite via libSQL locally, Azure SQL Database in production.

## Run it locally (Windows)

Needs Node.js 20 or newer (`node -v`).

```powershell
cd C:\DEVELOPMENT\ClaudeCode\wishBook
npm install
npm run dev
```

Open http://localhost:3000. No `.env` file is needed locally: the database file `wishbook.db` is created automatically in the project folder, and emails are captured instead of sent.

### Where the emails go locally

Sign-in codes and invites are not really emailed when `RESEND_API_KEY` is empty. Instead they are:

- printed in the terminal running `npm run dev`, and
- saved to the **dev mailbox** at http://localhost:3000/dev/mail (click an email to see it as the recipient would).

### Test the pages

**Fastest:** open http://localhost:3000/dev/mail and click **Load demo data**. That creates `owner@example.com` with the "Maple Street Gift Exchange" list, 4 categories, 4 members and some gifts. Then use the buttons on that page to open the owner dashboard or any member's page without typing codes.

**The real flows:**

1. **Owner sign-up:** go to http://localhost:3000, click *Create a wish list*, enter a list name and any email. Get the 6-digit code from the dev mailbox (or the terminal) and enter it.
2. **Wish list settings** (`/dashboard`): name, owner email, open/close dates, and up to 5 categories (name, min/max price, active toggle, drag to reorder). Click *Save changes*.
3. **Members** (`/dashboard/members`): *Add member* with name, email, phone and an auto-generated code. Leave *Email the invite now* ticked. The row menu (•••) can resend the invite, copy the invite link, regenerate the code, edit or remove.
4. **Member view:** open the invite in the dev mailbox and click *Open the wish list* (or use *Copy invite link*). The link fills in the code. You can also go to http://localhost:3000/join and type the code.
5. **Selections** (`/dashboard/selections`): every member's gifts grouped by category, viewable any time (open or closed). Click *Print* for a clean printout (or save as PDF from the print dialog).
6. **Adding gifts:** add up to 3 gifts per active category with optional notes, link and price. Edit or remove them until the list closes.

**On your iPhone:** while `npm run dev` is running, phones on the same Wi-Fi can open the "Network" address it prints (e.g. `http://192.168.1.x:3000`). Windows may ask to allow Node.js through the firewall. Invite links in emails use whatever address you opened the app with, so open the owner pages via the network address too if you want links that work on the phone. In a desktop browser, the device toolbar (F12, then Ctrl+Shift+M) also shows the iPhone layout.

**Owner sign-in codes:** 6 digits, valid for 10 minutes, 5 tries, resend after 30 seconds. Only a hash of the code is stored.

**Open period:** members can add or change gifts only between the open and close dates (inclusive). Before or after, they see a read-only page. Dates use the server's time zone unless `APP_TIME_ZONE` is set.

## Project layout

```
src/app/page.tsx                 Owner sign-in / create list (emailed code)
src/app/dashboard/               Owner pages: wish list settings, members
src/app/join/                    Member access-code page (/join and /join/<listId>?code=XXXXX)
src/app/my-list/                 Member gift page (mobile first)
src/app/dev/mail/                Local dev mailbox + demo data (disabled in production)
src/app/actions/                 Server actions (auth, owner, member, dev)
src/lib/db.ts                    Database client (SQLite locally, Azure SQL in production) and schema
src/lib/mail.ts                  Email sending (Resend) or dev capture, email templates
src/lib/session.ts               Signed, httpOnly session cookies for owners and members
```

## Deploying to Vercel (with Azure SQL Database)

1. Commit and push this folder to a private GitHub repository, then import it in Vercel (Add New > Project).
2. Database: an Azure SQL Database (an existing one is fine; every Wishbook table is named `wb_...`).
   - The login the app uses needs permission to read/write those tables, and to create them on first use.
     If it may not create tables, run `docs/azure-sql-schema.sql` once yourself.
   - Networking: Vercel has no fixed IP addresses, so the Azure SQL server's firewall must allow
     connections from anywhere (rule 0.0.0.0 to 255.255.255.255), unless you use Vercel's Static IPs add-on.
     Use a dedicated SQL login with a strong password, limited to this database.
3. Set environment variables in Vercel (see `.env.example`):
   - `AZURE_SQL_CONNECTION_STRING`: the ADO.NET connection string, with the real password filled in (required)
   - `SESSION_SECRET`: a long random string (required)
   - `RESEND_API_KEY` and `EMAIL_FROM`: from [Resend](https://resend.com), with your sending domain verified
   - `APP_TIME_ZONE`: e.g. `America/New_York`, so lists open and close on your local dates
4. Deploy (or Redeploy after changing variables). Tables are created on the first request.

Locally nothing changes: with no `AZURE_SQL_CONNECTION_STRING` the app uses the SQLite file `wishbook.db`.
To try the Azure database from your PC, put the same variable in `.env.local`.

## Scripts

- `npm run dev`: start the local dev server
- `npm run build` then `npm start`: production build, run locally
- `npm run lint`: lint

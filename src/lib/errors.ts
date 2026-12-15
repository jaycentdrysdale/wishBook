import "server-only";

/**
 * Turns an unexpected server error into a message the sign-in page can show.
 * In production Next.js hides the real error from the browser, so without this a
 * database or configuration problem just looks like "nothing happens".
 * The full error is always logged (Vercel: Project > Logs).
 */
export function friendlyServerError(err: unknown, where: string): string {
  console.error(`[wishbook] ${where} failed:`, err);
  const e = err as { message?: string; code?: string; name?: string };
  const text = `${e?.name ?? ""} ${e?.code ?? ""} ${e?.message ?? ""}`;

  if (/SESSION_SECRET/.test(text)) {
    return "The site isn't fully set up: SESSION_SECRET is missing in the Vercel environment variables.";
  }
  if (/No database is configured|AZURE_SQL_CONNECTION_STRING/.test(text)) {
    return "The site isn't fully set up: AZURE_SQL_CONNECTION_STRING is missing in the Vercel environment variables.";
  }
  if (/ELOGIN|Login failed/i.test(text)) {
    return "The database refused the login. Check the user name and password in AZURE_SQL_CONNECTION_STRING.";
  }
  if (/firewall|not allowed to access the server|Client with IP address/i.test(text)) {
    return "The Azure SQL firewall is blocking the site. Allow connections from Vercel in the server's Networking settings.";
  }
  if (/ConnectionError|ETIMEOUT|ESOCKET|ENOTFOUND|ECONNREFUSED|ECONNRESET|Failed to connect/i.test(text)) {
    return "The site can't reach the database. Check AZURE_SQL_CONNECTION_STRING and the Azure SQL firewall, then try again.";
  }
  if (/RequestError|EREQUEST|permission was denied|Invalid object name/i.test(text)) {
    return "The database returned an error (tables or permissions). Details are in the Vercel logs.";
  }
  return "Something went wrong on the server. Please try again; details are in the Vercel logs.";
}

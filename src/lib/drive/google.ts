// A small Google Drive client for the one job the portal does there: copy a
// verified document into the trainer's folder in the gym's shared drive.
//
// It signs in as a Google service account (the portal's own Google login),
// whose JSON key is in GOOGLE_SERVICE_ACCOUNT_KEY. That account must be a
// Content manager on the shared drive. Without the key, driveEnabled is false
// and nothing here is called. Server only: never import into the browser.

import { createSign } from "node:crypto";

const FOLDER_MIME = "application/vnd.google-apps.folder";
const API = "https://www.googleapis.com/drive/v3/files";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3/files";

/** The shared "PT's" folder every trainer's folder sits in. */
export const PT_ROOT_FOLDER_ID =
  process.env.GOOGLE_DRIVE_PT_FOLDER_ID || "1r_VpxHNI04ULlqK9J6HpfbnSD2Kw9iSO";

interface ServiceAccountKey {
  client_email: string;
  private_key: string;
}

function readKey(): ServiceAccountKey | null {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_KEY;
  if (!raw) return null;
  try {
    const key = JSON.parse(raw) as Partial<ServiceAccountKey>;
    if (!key.client_email || !key.private_key) return null;
    return { client_email: key.client_email, private_key: key.private_key };
  } catch {
    return null;
  }
}

export const driveEnabled = readKey() !== null;

const b64url = (s: string | Buffer) => Buffer.from(s).toString("base64url");

let cached: { token: string; expires: number } | null = null;

async function accessToken(): Promise<string> {
  if (cached && cached.expires > Date.now() + 60_000) return cached.token;
  const key = readKey();
  if (!key) throw new Error("Google Drive is not configured.");

  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(
    JSON.stringify({
      iss: key.client_email,
      scope: "https://www.googleapis.com/auth/drive",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  const signature = createSign("RSA-SHA256").update(`${header}.${claims}`).sign(key.private_key);
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${header}.${claims}.${b64url(signature)}`,
    }),
  });
  if (!res.ok) throw new Error(`Google sign-in failed (${res.status}): ${await res.text()}`);
  const body = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: body.access_token, expires: Date.now() + body.expires_in * 1000 };
  return body.access_token;
}

async function drive<T>(url: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { ...init.headers, Authorization: `Bearer ${await accessToken()}` },
  });
  if (!res.ok) throw new Error(`Google Drive ${res.status}: ${await res.text()}`);
  return (await res.json()) as T;
}

const quote = (s: string) => `'${s.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;

/** The id of the folder called `name` directly inside `parentId`, creating it if needed. */
export async function folderIn(parentId: string, name: string): Promise<string> {
  const q = `${quote(parentId)} in parents and name = ${quote(name)} and mimeType = '${FOLDER_MIME}' and trashed = false`;
  const params = new URLSearchParams({
    q,
    fields: "files(id)",
    supportsAllDrives: "true",
    includeItemsFromAllDrives: "true",
    corpora: "allDrives",
    pageSize: "1",
  });
  const found = await drive<{ files: { id: string }[] }>(`${API}?${params}`);
  if (found.files[0]) return found.files[0].id;

  const created = await drive<{ id: string }>(`${API}?supportsAllDrives=true&fields=id`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, mimeType: FOLDER_MIME, parents: [parentId] }),
  });
  return created.id;
}

/** Upload a file into a folder. Returns the new file's id. */
export async function uploadFile(
  parentId: string,
  name: string,
  mimeType: string,
  bytes: ArrayBuffer,
): Promise<string> {
  const boundary = `pt-portal-${crypto.randomUUID()}`;
  const meta = JSON.stringify({ name, parents: [parentId] });
  const body = new Blob([
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n`,
    `--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`,
    bytes,
    `\r\n--${boundary}--`,
  ]);
  const created = await drive<{ id: string }>(
    `${UPLOAD}?uploadType=multipart&supportsAllDrives=true&fields=id`,
    { method: "POST", headers: { "Content-Type": `multipart/related; boundary=${boundary}` }, body },
  );
  return created.id;
}

export const driveFileUrl = (id: string) => `https://drive.google.com/file/d/${id}/view`;

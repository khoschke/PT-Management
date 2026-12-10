import { createVerify, generateKeyPairSync } from "node:crypto";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

// No network: fetch is replaced, and the key is a throwaway made here.
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });

type Call = { url: string; init: RequestInit };
const calls: Call[] = [];

function respond(url: string): Response {
  if (url.startsWith("https://oauth2.googleapis.com/token"))
    return Response.json({ access_token: "token-1", expires_in: 3600 });
  if (url.includes("/drive/v3/files?") && url.includes("q=")) return Response.json({ files: [] });
  return Response.json({ id: "new-id" });
}

let google: typeof import("./google");

beforeAll(async () => {
  process.env.GOOGLE_SERVICE_ACCOUNT_KEY = JSON.stringify({
    client_email: "portal@example.iam.gserviceaccount.com",
    private_key: privateKey.export({ type: "pkcs8", format: "pem" }),
  });
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    calls.push({ url, init });
    return respond(url);
  });
  google = await import("./google");
});

afterEach(() => {
  calls.length = 0;
});

describe("Google Drive client", () => {
  it("is switched on by the key", () => {
    expect(google.driveEnabled).toBe(true);
  });

  it("signs in with a correctly signed token, then creates a missing folder in the shared drive", async () => {
    const id = await google.folderIn("parent-1", "Dylan Heycox");
    expect(id).toBe("new-id");

    const [signIn, search, create] = calls;
    const assertion = new URLSearchParams(String(signIn.init.body)).get("assertion")!;
    const [header, claims, signature] = assertion.split(".");
    const valid = createVerify("RSA-SHA256")
      .update(`${header}.${claims}`)
      .verify(publicKey, Buffer.from(signature, "base64url"));
    expect(valid).toBe(true);
    expect(JSON.parse(Buffer.from(claims, "base64url").toString()).iss).toBe(
      "portal@example.iam.gserviceaccount.com",
    );

    expect(new URL(search.url).searchParams.get("q")).toContain("name = 'Dylan Heycox'");
    expect(search.url).toContain("supportsAllDrives=true");
    expect(create.init.method).toBe("POST");
    expect(JSON.parse(String(create.init.body))).toMatchObject({ name: "Dylan Heycox", parents: ["parent-1"] });
    expect((create.init.headers as Record<string, string>).Authorization).toBe("Bearer token-1");
  });

  it("escapes quotes in a folder name", async () => {
    await google.folderIn("p", "Shaq O'Neal");
    const search = calls.find((c) => c.url.includes("q="))!;
    expect(new URL(search.url).searchParams.get("q")).toContain("name = 'Shaq O\\'Neal'");
  });

  it("uploads the file and its name together", async () => {
    const bytes = new TextEncoder().encode("%PDF-test").buffer;
    const id = await google.uploadFile("folder-9", "CPR - expires 1 June 2027.pdf", "application/pdf", bytes);
    expect(id).toBe("new-id");
    const upload = calls.find((c) => c.url.includes("uploadType=multipart"))!;
    const body = await (upload.init.body as Blob).text();
    expect(body).toContain('"name":"CPR - expires 1 June 2027.pdf"');
    expect(body).toContain('"parents":["folder-9"]');
    expect(body).toContain("%PDF-test");
  });
});

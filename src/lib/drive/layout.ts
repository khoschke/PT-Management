// Where a verified document is filed in the gym's Google Drive, and what the
// copy is called. Pure, so it is unit tested; the Drive calls live in
// google.ts and the job that ties them together in sync.ts.
//
// The layout under the shared "PT's" folder, agreed with the PT Manager
// (December 2026):
//
//   [Trainer name]
//     Contract
//     Certifications
//       Education       qualifications, courses, extra training
//       CPR First Aid
//       Insurance
//       Other           Blue Card and anything else filed as "Other"

/** Subfolders under the trainer's own folder, by document type key. */
const FOLDERS: Record<string, string[]> = {
  contract: ["Contract"],
  qualification: ["Certifications", "Education"],
  first_aid: ["Certifications", "CPR First Aid"],
  cpr: ["Certifications", "CPR First Aid"],
  insurance: ["Certifications", "Insurance"],
};

/** The subfolder path for a type. Anything without its own folder goes in Other. */
export function driveFolderPath(typeKey: string | null): string[] {
  return FOLDERS[typeKey ?? ""] ?? ["Certifications", "Other"];
}

/** Characters Drive allows but that make a mess of a file name. */
export function cleanName(name: string): string {
  return name
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 150);
}

function shortDate(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-AU", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export interface DriveNameInput {
  /** The labels of every document type this one file covers, in order. */
  labels: string[];
  /** The name a trainer gave an "Other" document, e.g. Blue Card. */
  customLabel: string | null;
  /** Expiry dates of the documents this file covers, ISO yyyy-mm-dd. */
  expiryDates: (string | null)[];
  /** The name of the file as it was uploaded, for its extension. */
  fileName: string;
  /** The day it was uploaded, ISO, to tell renewals apart. */
  uploadedOn: string;
}

/**
 * "CPR - expires 1 June 2027.pdf", "First Aid and CPR - expires 1 June 2025 and
 * 1 June 2027.pdf", "Blue Card - expires 3 March 2028.jpg", or "PT Contract -
 * uploaded 9 December 2026.pdf" when nothing expires.
 */
export function driveFileName(input: DriveNameInput): string {
  const labels = [...new Set(input.labels)];
  const what = input.customLabel?.trim() || labels.join(" and ") || "Document";
  const dates = [...new Set(input.expiryDates.filter((d): d is string => !!d))].sort();
  const when = dates.length
    ? `expires ${dates.map(shortDate).join(" and ")}`
    : `uploaded ${shortDate(input.uploadedOn)}`;
  const ext = /\.([a-z0-9]{1,5})$/i.exec(input.fileName)?.[1]?.toLowerCase();
  return cleanName(`${what} - ${when}`) + (ext ? `.${ext}` : "");
}

import { describe, expect, it } from "vitest";
import { cleanName, driveFileName, driveFolderPath } from "./layout";

describe("driveFolderPath", () => {
  it("files each standard type in its agreed folder", () => {
    expect(driveFolderPath("contract")).toEqual(["Contract"]);
    expect(driveFolderPath("qualification")).toEqual(["Certifications", "Education"]);
    expect(driveFolderPath("first_aid")).toEqual(["Certifications", "CPR First Aid"]);
    expect(driveFolderPath("cpr")).toEqual(["Certifications", "CPR First Aid"]);
    expect(driveFolderPath("insurance")).toEqual(["Certifications", "Insurance"]);
  });
  it("puts Other, and any type added later, in Other", () => {
    expect(driveFolderPath("other")).toEqual(["Certifications", "Other"]);
    expect(driveFolderPath("custom_123")).toEqual(["Certifications", "Other"]);
    expect(driveFolderPath(null)).toEqual(["Certifications", "Other"]);
  });
});

describe("driveFileName", () => {
  const base = { customLabel: null, uploadedOn: "2026-12-09" };
  it("names a document by what it is and when it expires", () => {
    expect(
      driveFileName({ ...base, labels: ["CPR"], expiryDates: ["2027-06-01"], fileName: "scan 01.PDF" }),
    ).toBe("CPR - expires 1 June 2027.pdf");
  });
  it("names one file covering First Aid and CPR with both dates", () => {
    expect(
      driveFileName({
        ...base,
        labels: ["First Aid", "CPR"],
        expiryDates: ["2029-06-01", "2027-06-01"],
        fileName: "cert.pdf",
      }),
    ).toBe("First Aid and CPR - expires 1 June 2027 and 1 June 2029.pdf");
  });
  it("uses the trainer's own name for an Other document", () => {
    expect(
      driveFileName({ ...base, labels: ["Other"], customLabel: "Blue Card", expiryDates: ["2028-03-03"], fileName: "x.jpg" }),
    ).toBe("Blue Card - expires 3 March 2028.jpg");
  });
  it("uses the upload date when nothing expires", () => {
    expect(
      driveFileName({ ...base, labels: ["PT Contract"], expiryDates: [null], fileName: "contract.pdf" }),
    ).toBe("PT Contract - uploaded 9 December 2026.pdf");
  });
  it("keeps slashes and colons out of the name", () => {
    expect(cleanName('Cert IV: Fitness / "PT"')).toBe("Cert IV Fitness PT");
  });
});

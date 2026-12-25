import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/extract/route";
import {
  extractDocumentWithSarvam,
  SarvamApiError,
} from "@/lib/extraction/sarvam-document";

vi.mock("@/lib/extraction/sarvam-document", async () => {
  const actual = await vi.importActual<
    typeof import("@/lib/extraction/sarvam-document")
  >("@/lib/extraction/sarvam-document");
  return {
    ...actual,
    extractDocumentWithSarvam: vi.fn(),
  };
});

const mockedExtract = vi.mocked(extractDocumentWithSarvam);
const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);

function buildRequest(formData: FormData): Request {
  return new Request("http://localhost:3000/api/extract", {
    method: "POST",
    body: formData,
  });
}

describe("POST /api/extract", () => {
  beforeEach(() => {
    mockedExtract.mockReset();
  });

  it("returns 400 when body is not multipart/form-data", async () => {
    const req = new Request("http://localhost:3000/api/extract", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ hello: "world" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 400 for invalid document type", async () => {
    const form = new FormData();
    form.append("type", "license");
    form.append("file", new File([PNG_BYTES], "doc.png", { type: "image/png" }));

    const res = await POST(buildRequest(form));
    expect(res.status).toBe(400);
  });

  it("returns 415 for unsupported file type", async () => {
    const form = new FormData();
    form.append("type", "pan");
    form.append("file", new File(["GIF89a"], "doc.gif", { type: "image/gif" }));

    const res = await POST(buildRequest(form));
    expect(res.status).toBe(415);
  });

  it("returns normalized ExtractionResponse for a valid document", async () => {
    mockedExtract.mockResolvedValueOnce({
      job_id: "job-abc",
      status: "completed",
      result: {
        name: "Rahul Kumar",
        father_name: "Ramesh Kumar",
        dob: "1998-05-12",
      },
      annotations: {
        name: { confidence: 0.96 },
        father_name: { confidence: 0.94 },
        dob: { confidence: 0.99 },
      },
    });

    const form = new FormData();
    form.append("type", "pan");
    form.append("file", new File([PNG_BYTES], "synthetic-pan.png", { type: "image/png" }));

    const res = await POST(buildRequest(form));
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body).toEqual({
      docs: [
        {
          type: "pan",
          name: "Rahul Kumar",
          fatherName: "Ramesh Kumar",
          dob: "1998-05-12",
          account: null,
          ifsc: null,
          doj: null,
          doe: null,
          extractionStatus: "success",
          confidence: 0.96,
        },
      ],
    });
    expect(mockedExtract).toHaveBeenCalledWith(
      expect.objectContaining({ docType: "pan", language: "en-IN" }),
    );
  });

  it("propagates safe error status and message from SarvamApiError", async () => {
    mockedExtract.mockRejectedValueOnce(
      new SarvamApiError({
        message: "Sarvam Document AI is temporarily rate-limited.",
        code: "rate_limit_exceeded_error",
        httpStatus: 429,
        retryable: true,
        details: "Wait a moment and retry extraction.",
      }),
    );

    const form = new FormData();
    form.append("type", "uan");
    form.append("file", new File([PNG_BYTES], "synthetic-uan.png", { type: "image/png" }));

    const res = await POST(buildRequest(form));
    expect(res.status).toBe(429);

    const body = await res.json();
    expect(body).toEqual({
      error: "Sarvam Document AI is temporarily rate-limited.",
      details: "Wait a moment and retry extraction.",
    });
  });

  it("returns generic 500 without leaking unexpected error details", async () => {
    mockedExtract.mockRejectedValueOnce(new Error("internal stack secret"));

    const form = new FormData();
    form.append("type", "bank");
    form.append("file", new File([PNG_BYTES], "synthetic-bank.png", { type: "image/png" }));

    const res = await POST(buildRequest(form));
    expect(res.status).toBe(500);

    const body = await res.json();
    expect(body.error).toBe("Unexpected error while extracting document data.");
    expect(JSON.stringify(body)).not.toContain("internal stack secret");
  });
});

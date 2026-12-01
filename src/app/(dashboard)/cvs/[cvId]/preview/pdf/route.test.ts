import { beforeEach, expect, it, vi } from "vitest";

import { loadCvPreviewForExport } from "../../../cv-preview-data";
import { POST } from "./route";

const { mutate } = vi.hoisted(() => ({ mutate: vi.fn() }));
vi.mock("@/lib/apollo-client", () => ({ createApolloClient: () => ({ mutate }) }));
vi.mock("@/lib/i18n/request-locale", () => ({ getRequestLocale: async () => "uk" }));
vi.mock("@/lib/session", () => ({
  authenticatedRequest: () => ({}),
  isRejected: vi.fn(),
  withMutationSession: (submit: (token: string) => Promise<unknown>) => submit("employee-token"),
}));
vi.mock("../../../cv-preview-data", () => ({ loadCvPreviewForExport: vi.fn() }));

function exportCv(id = "17") {
  return POST(new Request("http://localhost/cvs/17/preview/pdf", {
    method: "POST",
    body: "<article><h2>Ada Example</h2></article>",
  }), { params: Promise.resolve({ cvId: id }) });
}

beforeEach(() => vi.resetAllMocks());

it("exports the owned CV using the original PDF input and a UTF-8 attachment name", async () => {
  vi.mocked(loadCvPreviewForExport).mockResolvedValue({
    status: "ready", name: "Développeuse", employee: "Ada Example", position: "Developer",
    education: "Computer Science", description: "Builds interfaces.", languages: [], domains: [],
    projects: [], skillGroups: [],
  });
  mutate.mockResolvedValue({ data: { exportPdf: Buffer.from("%PDF-test").toString("base64") } });

  const response = await exportCv();

  expect(loadCvPreviewForExport).toHaveBeenCalledExactlyOnceWith("17", "employee-token");
  expect(mutate).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    variables: {
      pdf: {
        html: expect.stringContaining("<article><h2>Ada Example</h2></article>"),
        margin: { top: "14mm", bottom: "14mm", left: "15mm", right: "15mm" },
      },
    },
  }));
  expect(mutate.mock.calls[0][0].variables.pdf.html).toContain('<html lang="uk">');
  expect(response.headers.get("Content-Type")).toBe("application/pdf");
  expect(response.headers.get("Content-Disposition")).toContain("d%C3%A9veloppeuse.pdf");
  expect(await response.text()).toBe("%PDF-test");
});

it("denies PDF export for another employee's CV before requesting a PDF", async () => {
  vi.mocked(loadCvPreviewForExport).mockResolvedValue("not-found");
  expect((await exportCv()).status).toBe(404);
  expect(mutate).not.toHaveBeenCalled();
});

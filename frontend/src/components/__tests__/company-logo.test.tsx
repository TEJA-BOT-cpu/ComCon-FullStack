import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CompanyWizard } from "../CompanyWizard";
import { CompanyCard } from "../CompanyCard";
import { companyDraft } from "@/lib/placementDraft";
import { companyLogoUrl, resolveCompanyLogo } from "@/lib/companyLogo";
import type { Company } from "@/types/company";
import { createCompany, updateCompany } from "@/services/companyApi";
import { removeCompanyLogo, uploadCompanyLogo } from "@/services/companyLogoApi";
import { apiRequest, ApiRequestError } from "@/services/apiClient";

vi.mock("@/services/companyApi", () => ({ createCompany: vi.fn(), updateCompany: vi.fn() }));
vi.mock("@/services/companyLogoApi", () => ({ uploadCompanyLogo: vi.fn(), removeCompanyLogo: vi.fn() }));
vi.mock("@/services/placementApi", () => ({
  createPlacementDrive: vi.fn(), updatePlacementDrive: vi.fn(), deletePlacementDrive: vi.fn(), savePlacementProfile: vi.fn(),
}));

const company: Company = {
  ...companyDraft(), id: 7, name: "Acme Engineering", industry: "Software", headquarters: "Hyderabad",
  description: "Company overview", alumniExperienceCount: 0, logoUrl: "https://example.com/logo.png",
  createdAt: "2026-01-01", updatedAt: "2026-01-01",
};
const logo = () => new File(["example"], "logo.webp", { type: "image/webp" });
const review = () => fireEvent.click(screen.getByRole("button", { name: /Review/ }));
const save = () => fireEvent.click(screen.getByRole("button", { name: /Save changes|Create company/ }));

describe("Company logo workflow", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(createCompany).mockResolvedValue(company);
    vi.mocked(updateCompany).mockResolvedValue(company);
    vi.mocked(uploadCompanyLogo).mockResolvedValue(undefined);
    vi.mocked(removeCompanyLogo).mockResolvedValue(undefined);
    const OriginalURL = URL;
    vi.stubGlobal("URL", class extends OriginalURL {
      static createObjectURL = vi.fn(() => "blob:preview");
      static revokeObjectURL = vi.fn();
    });
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

  it("uses uploaded images ahead of legacy URLs in company cards", () => {
    expect(resolveCompanyLogo(company)).toBe(company.logoUrl);
    render(<CompanyCard company={{ ...company, hasUploadedLogo: true }}/>);
    expect(screen.getByRole("img", { name: "Acme Engineering logo" })).toHaveAttribute("src", companyLogoUrl(7));
  });

  it("previews a file before saving and retains it after an authentication error", async () => {
    const onSaved = vi.fn();
    vi.mocked(uploadCompanyLogo).mockRejectedValueOnce(new ApiRequestError(401, "Sign in again"));
    render(<CompanyWizard onSaved={onSaved}/>);
    for (const [label, value] of [["Company name", company.name], ["Industry", company.industry], ["Headquarters", company.headquarters], ["Company overview", company.description]]) {
      fireEvent.change(screen.getByLabelText(label, { exact: false }), { target: { value } });
    }
    const file = logo();
    fireEvent.change(screen.getByLabelText("Upload logo image"), { target: { files: [file] } });
    expect(screen.getByAltText("Company logo preview")).toHaveAttribute("src", "blob:preview");
    expect(uploadCompanyLogo).not.toHaveBeenCalled();
    review(); save();
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Sign in again"));
    expect(createCompany).toHaveBeenCalledTimes(1);
    save();
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(company.name));
    expect(createCompany).toHaveBeenCalledTimes(1);
    expect(uploadCompanyLogo).toHaveBeenCalledWith(7, file);
    expect(uploadCompanyLogo).toHaveBeenCalledTimes(2);
  });

  it("allows removing an uploaded logo on save while retaining the external URL", async () => {
    const onSaved = vi.fn();
    render(<CompanyWizard initialCompany={{ ...company, hasUploadedLogo: true }} onSaved={onSaved}/>);
    fireEvent.click(screen.getByRole("button", { name: "Remove uploaded logo" }));
    expect(screen.getByAltText("Company logo preview")).toHaveAttribute("src", company.logoUrl);
    expect(removeCompanyLogo).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Undo logo removal" }));
    expect(screen.getByAltText("Company logo preview")).toHaveAttribute("src", companyLogoUrl(7));
    fireEvent.click(screen.getByRole("button", { name: "Remove uploaded logo" }));
    review(); save();
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(removeCompanyLogo).toHaveBeenCalledWith(7);
    expect(updateCompany).not.toHaveBeenCalled();
  });

  it("rejects oversized and unsupported client files", () => {
    render(<CompanyWizard initialCompany={company} onSaved={vi.fn()}/>);
    const input = screen.getByLabelText("Upload logo image");
    fireEvent.change(input, { target: { files: [new File(["<svg/>"], "fake.svg", { type: "image/svg+xml" })] } });
    expect(screen.getByRole("alert")).toHaveTextContent("PNG, JPEG or WebP");
    fireEvent.change(input, { target: { files: [new File([new Uint8Array(2 * 1024 * 1024 + 1)], "large.png", { type: "image/png" })] } });
    expect(screen.getByRole("alert")).toHaveTextContent("2 MB");
    expect(uploadCompanyLogo).not.toHaveBeenCalled();
  });

  it("preserves session and CSRF headers without overriding the multipart boundary", async () => {
    document.cookie = "XSRF-TOKEN=logo-test; path=/";
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    const form = new FormData(); form.append("file", logo());
    try {
      await apiRequest<void>("/api/companies/7/logo", { method: "PUT", body: form });
      const options = fetchMock.mock.calls[0][1] as RequestInit;
      const headers = new Headers(options.headers);
      expect(options.credentials).toBe("include");
      expect(headers.get("X-XSRF-TOKEN")).toBe("logo-test");
      expect(headers.has("Content-Type")).toBe(false);
      expect(options.body).toBe(form);
    } finally { document.cookie = "XSRF-TOKEN=; Max-Age=0; path=/"; }
  });
});

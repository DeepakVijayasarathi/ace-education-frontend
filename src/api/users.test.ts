import { beforeEach, expect, it, vi } from "vitest";
import { apiFetch } from "@/lib/api";
import { listAllUsers } from "./users";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiFetch: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(apiFetch).mockReset();
});

it("listAllUsers pages past the first 100 accounts", async () => {
  const everyone = Array.from({ length: 130 }, (_, i) => ({ id: `u-${i}` }));
  vi.mocked(apiFetch).mockImplementation(async (path) => {
    const query = new URLSearchParams(String(path).split("?")[1]);
    expect(query.get("role")).toBe("SubAdmin");
    const page = Number(query.get("page"));
    const size = Number(query.get("pageSize"));
    return { items: everyone.slice((page - 1) * size, page * size), totalCount: everyone.length, page, pageSize: size };
  });

  const users = await listAllUsers("SubAdmin");
  expect(users.map((u) => u.id)).toEqual(everyone.map((u) => u.id));
});

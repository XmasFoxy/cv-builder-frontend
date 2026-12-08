import { beforeEach, expect, it, vi } from "vitest";

import { getEmployees, type Employee } from "./employees-data";

const { query, readAccessToken } = vi.hoisted(() => ({
  query: vi.fn(),
  readAccessToken: vi.fn(),
}));

vi.mock("@/lib/apollo-client", () => ({
  createApolloClient: () => ({ query }),
}));
vi.mock("@/lib/session", () => ({
  authenticatedRequest: () => ({}),
  readAccessToken,
  redirectForSession: vi.fn(),
}));

function employee(id: number, department?: string, position?: string): Employee {
  return {
    id: String(id),
    email: `person-${id}@example.test`,
    profile: { avatar: null, first_name: null, last_name: null },
    department: department ? { name: department } : null,
    position: position ? { name: position } : null,
  };
}

function pageResponse(items: Employee[], page: number, limit: number, total: number) {
  return { data: { users: { items, page, limit, total, total_pages: Math.ceil(total / limit) } } };
}

beforeEach(() => {
  query.mockReset();
  readAccessToken.mockReset().mockResolvedValue("session");
});

it.each([
  ["department", "ASC", ["102", "1", "2", "3", "4", "5", "6", "7", "8", "9"]],
  ["position", "DESC", ["101", "102", "1", "2", "3", "4", "5", "6", "7", "8"]],
] as const)("orders all matching employees by %s %s before taking a page", async (field, order, ids) => {
  const firstBatch = Array.from({ length: 100 }, (_, index) => employee(index + 1, "Engineering", "Analyst"));
  const secondBatch = [employee(101, undefined, "Developer"), employee(102, "Design", "Developer")];
  query.mockResolvedValueOnce(pageResponse(firstBatch, 1, 100, 102))
    .mockResolvedValueOnce(pageResponse(secondBatch, 2, 100, 102));

  const result = await getEmployees({ page: 1, search: "example.test", sort: { sort_by: field, sort_order: order } });

  expect(query.mock.calls.map(([options]) => options.variables.params)).toEqual([
    { page: 1, limit: 100, search: "example.test", sort_by: "id", sort_order: "ASC" },
    { page: 2, limit: 100, search: "example.test", sort_by: "id", sort_order: "ASC" },
  ]);
  expect(result).toMatchObject({ page: 1, limit: 10, total: 102, total_pages: 11 });
  expect(result.items.map(({ id }) => id)).toEqual(ids);
});

it("keeps missing assignments last in descending order across pages", async () => {
  const employees = Array.from({ length: 12 }, (_, index) => employee(index + 1, "Engineering"));
  employees[0] = employee(1);
  query.mockResolvedValue(pageResponse(employees, 1, 100, employees.length));

  const result = await getEmployees({ search: "", page: 2, sort: { sort_by: "department", sort_order: "DESC" } });

  expect(result).toMatchObject({ page: 2, limit: 10, total: 12, total_pages: 2 });
  expect(result.items.map(({ id }) => id)).toEqual(["12", "1"]);
});

it("keeps a single paginated API call for name sorting", async () => {
  const response = pageResponse([employee(12)], 2, 10, 11);
  query.mockResolvedValue(response);

  const result = await getEmployees({ search: "Ada", page: 2, sort: { sort_by: "last_name", sort_order: "DESC" } });

  expect(query).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    variables: { params: { search: "Ada", page: 2, limit: 10, sort_by: "last_name", sort_order: "DESC" } },
  }));
  expect(result).toBe(response.data.users);
});

it("finds both name terms in either order before sorting and paginating across API batches", async () => {
  const firstBatch = Array.from({ length: 100 }, (_, index) => ({
    ...employee(index + 1),
    profile: { avatar: null, first_name: index < 10 ? `Ada ${index}` : "Grace", last_name: "Lovelace" },
  }));
  const secondBatch = [{
    ...employee(101),
    profile: { avatar: null, first_name: "Ada 10", last_name: "Lovelace" },
  }];
  query.mockResolvedValueOnce(pageResponse(firstBatch, 1, 100, 101))
    .mockResolvedValueOnce(pageResponse(secondBatch, 2, 100, 101));

  const result = await getEmployees({
    search: "  LOVElaCe    aDA  ", page: 2, sort: { sort_by: "first_name", sort_order: "ASC" },
  });

  expect(query.mock.calls.map(([options]) => options.variables.params)).toEqual([
    { page: 1, limit: 100, search: "LOVElaCe", sort_by: "id", sort_order: "ASC" },
    { page: 2, limit: 100, search: "LOVElaCe", sort_by: "id", sort_order: "ASC" },
  ]);
  expect(result).toMatchObject({ page: 2, total: 11, total_pages: 2, items: secondBatch });
});

it("preserves case-insensitive email search across name terms", async () => {
  const match = { ...employee(12), email: "Ada@Example.test" };
  query.mockResolvedValue(pageResponse([employee(9), match], 1, 100, 2));

  const result = await getEmployees({ search: "ADA example.test", page: 1 });

  expect(result).toMatchObject({ total: 1, total_pages: 1, items: [match] });
});

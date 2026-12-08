import { gql } from "@apollo/client";
import { CombinedGraphQLErrors } from "@apollo/client/errors";

import { createApolloClient } from "@/lib/apollo-client";
import { authenticatedRequest, readAccessToken, redirectForSession } from "@/lib/session";

import { employeesHref, type EmployeesQuery, type EmployeesSort } from "./employees-url";

const EMPLOYEES_LIMIT = 10;
const DIRECTORY_BATCH_SIZE = 100;
const directoryNameOrder = new Intl.Collator("en", { sensitivity: "base", numeric: true });

export type Employee = {
  id: string;
  email: string;
  profile: {
    avatar: string | null;
    first_name: string | null;
    last_name: string | null;
  };
  department: { name: string } | null;
  position: { name: string } | null;
};

export type EmployeesResult = {
  items: Employee[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
};

const EMPLOYEES_QUERY = gql`
  query Employees($params: SearchPaginationInput!) {
    users(params: $params) {
      items {
        id
        email
        profile {
          avatar
          first_name
          last_name
        }
        department {
          name
        }
        position {
          name
        }
      }
      total
      page
      limit
      total_pages
    }
  }
`;

export async function getEmployees({ search, page, sort }: EmployeesQuery) {
  const destination = employeesHref({ search, page, sort });
  const token = await readAccessToken(destination);
  const client = createApolloClient();
  const terms = search.trim().split(/\s+/).filter(Boolean);
  const combined = terms.length > 1;

  async function loadPage(
    page: number,
    limit: number,
    search: string,
    order?: { sort_by: EmployeesSort["sort_by"] | "id"; sort_order: EmployeesSort["sort_order"] },
  ) {
    const { data } = await client.query<{ users: EmployeesResult }>({
      query: EMPLOYEES_QUERY,
      variables: { params: { search: search || undefined, page, limit, ...order } },
      ...authenticatedRequest(token),
    });
    if (!data?.users) throw new Error("The employees query returned no data");
    return data.users;
  }

  try {
    const field = sort?.sort_by;
    const relationSort = field === "department" || field === "position";
    if (!combined && !relationSort) {
      return await loadPage(page, EMPLOYEES_LIMIT, search, sort);
    }

    // Every combined match must include this term. Read all candidate pages before filtering or sorting.
    const candidate = combined ? terms.reduce((longest, term) => term.length > longest.length ? term : longest) : search;
    const byId = { sort_by: "id", sort_order: "ASC" } as const;
    const firstBatch = await loadPage(1, DIRECTORY_BATCH_SIZE, candidate, byId);
    const employees = new Map(firstBatch.items.map((employee) => [employee.id, employee]));
    for (let batch = 2; batch <= firstBatch.total_pages; batch++) {
      const result = await loadPage(batch, DIRECTORY_BATCH_SIZE, candidate, byId);
      if (result.total !== firstBatch.total) throw new Error("The employees list changed while loading");
      for (const employee of result.items) {
        employees.set(employee.id, employee);
      }
    }
    if (employees.size !== firstBatch.total) throw new Error("The employees list changed while loading");

    const lowerTerms = terms.map((term) => term.toLowerCase());
    const ordered = [...employees.values()].filter(({ profile, email }) => {
      if (!combined) return true;
      const fields = [profile.first_name ?? "", profile.last_name ?? "", email].map((value) => value.toLowerCase());
      return lowerTerms.every((term) => fields.some((value) => value.includes(term)));
    });
    if (field) {
      const direction = sort.sort_order === "ASC" ? 1 : -1;
      ordered.sort((left, right) => {
        const leftName = (relationSort ? left[field]?.name : left.profile[field])?.trim() ?? "";
        const rightName = (relationSort ? right[field]?.name : right.profile[field])?.trim() ?? "";
        if (!leftName || !rightName) return Number(!leftName) - Number(!rightName);
        return direction * directoryNameOrder.compare(leftName, rightName);
      });
    }
    const start = (page - 1) * EMPLOYEES_LIMIT;
    return {
      items: ordered.slice(start, start + EMPLOYEES_LIMIT),
      total: ordered.length,
      page,
      limit: EMPLOYEES_LIMIT,
      total_pages: Math.ceil(ordered.length / EMPLOYEES_LIMIT),
    };
  } catch (error) {
    if (CombinedGraphQLErrors.is(error) && error.errors.some(({ message }) => message === "unauthorized")) {
      return redirectForSession(destination);
    }
    throw new Error("Could not load employees", { cause: error });
  }
}

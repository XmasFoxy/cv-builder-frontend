import { gql } from "@apollo/client";
import { createApolloClient } from "@/lib/apollo-client";
import { authenticatedRequest } from "@/lib/session";

export type Viewer = { id: string; role: "Employee" | "Admin" | null };

type ViewerDetails = Viewer & {
  first_name: string | null;
  last_name: string | null;
  avatar: string | null;
  email: string | null;
  is_verified: boolean | null;
};

const VIEWER_QUERY = gql`
  query CurrentEmployee {
    me { id role first_name last_name avatar email is_verified }
  }
`;

export async function readViewer(token: string) {
  const { data } = await createApolloClient().query<{ me: ViewerDetails }>({
    query: VIEWER_QUERY,
    ...authenticatedRequest(token),
  });
  return data?.me ?? null;
}

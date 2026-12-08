import { expect, it, vi } from "vitest";

import { changeCvProject, type CvProjectChange } from "./cv-projects-actions";
import { withMutationSession } from "@/lib/session";

vi.mock("@/lib/session", () => ({ withMutationSession: vi.fn() }));

it("rejects the original API's unscoped project removal before making an authenticated request", async () => {
  const outdatedInput = { action: "remove", projectId: "10" } as unknown as CvProjectChange;

  await expect(changeCvProject("7", outdatedInput)).resolves.toBe("invalid");
  expect(withMutationSession).not.toHaveBeenCalled();
});

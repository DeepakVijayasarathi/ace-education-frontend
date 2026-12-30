import { beforeEach, expect, it, vi } from "vitest";
import { render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ApiError, apiFetch } from "@/lib/api";
import Curriculum from "@/features/shared/Curriculum";
import ParentProgress from "@/features/parent/Progress";
import ParentResults from "@/features/parent/Results";
import Certificates from "./Certificates";
import Exams from "./Exams";
import LessonPlans from "./LessonPlans";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiEnabled: () => true,
  apiFetch: vi.fn(),
}));
const fetchApi = vi.mocked(apiFetch<unknown>);
beforeEach(() => {
  fetchApi.mockReset();
});

const SCREENS = [
  ["Lesson Plans", <LessonPlans canEdit />],
  ["Exams", <Exams canEdit />],
  ["Certificates", <Certificates canIssue />],
  ["Curriculum", <Curriculum canEditLevels />],
  ["Parent progress", <ParentProgress />],
  ["Parent results", <ParentResults />],
] as const;

it.each(SCREENS)("%s shows an empty state when there is nothing yet", async (_name, screen) => {
  fetchApi.mockResolvedValue([]);
  const { container } = render(<MemoryRouter>{screen}</MemoryRouter>);
  await waitFor(() => expect(container.querySelector(".empty-state")).not.toBeNull());
});

it.each(SCREENS)("%s never shows a failed load as empty", async (_name, screen) => {
  fetchApi.mockRejectedValue(new ApiError(500, "Server is down."));
  const { container, findByText } = render(<MemoryRouter>{screen}</MemoryRouter>);
  await findByText("Server is down.");
  expect(container.querySelector(".empty-state")).toBeNull();
});

it.each([
  ["Lesson Plans", <LessonPlans canEdit />],
  ["Exams", <Exams canEdit />],
  ["Curriculum", <Curriculum canEditLevels />],
])("%s: a batch or course that fails to load is not shown as empty", async (_name, screen) => {
  fetchApi.mockImplementation((path) =>
    /(batches|courses)$/.test(path) ? Promise.resolve([{ id: "b-1", name: "A1", courseName: "Phonics" }]) : Promise.reject(new ApiError(500, "Server is down.")),
  );
  const { container, findAllByText } = render(<MemoryRouter>{screen}</MemoryRouter>);
  await findAllByText("Server is down.");
  expect(container.querySelector(".empty-state")).toBeNull();
});

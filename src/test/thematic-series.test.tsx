import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ThematicSeriesList } from "@/game/components/ThematicSeriesList";
import type { RaceSeries } from "@/game/data/raceSeries";

let mockCompletedIds: string[] = [];

vi.mock("@/game/state/gameContext", () => ({
  useGame: () => ({
    profile: {
      rqLevel: 500,
      completedChallengeIds: mockCompletedIds,
    },
  }),
}));

const sampleSeries: RaceSeries[] = [
  {
    id: "ser_finland",
    title: "Finland Overpass",
    races: [1, 2, 3, 4].map((num) => ({
      id: `race_${num}`,
      title: `Kolo ${num}: Etapa`,
      rqLimit: 300,
      aiBudget: 250,
      cashReward: 5000,
      trackIds: Array(5).fill("city_streets_snow"),
      aiCarIds: Array(5).fill("fiat_panda_4x4"),
    })),
  },
];

afterEach(() => {
  cleanup();
  mockCompletedIds = [];
});

describe("ThematicSeriesList progression and collapse", () => {
  it("shows only the first 2 races until expanded and locks subsequent races sequentially", () => {
    const onStart = vi.fn();
    mockCompletedIds = [];
    const view = render(<ThematicSeriesList series={sampleSeries} onStart={onStart} />);

    // Only race 1 and race 2 are visible initially
    expect(screen.getByText("Kolo 1: Etapa")).toBeInTheDocument();
    expect(screen.getByText("Kolo 2: Etapa")).toBeInTheDocument();
    expect(screen.queryByText("Kolo 3: Etapa")).not.toBeInTheDocument();
    expect(screen.queryByText("Kolo 4: Etapa")).not.toBeInTheDocument();

    // Race 1 is unlocked, Race 2 is locked
    const buttons = screen.getAllByRole("button", { name: /Vstúpiť do výzvy|Zamknuté/i });
    expect(buttons[0]).toBeEnabled();
    expect(buttons[1]).toBeDisabled();

    fireEvent.click(buttons[0]!);
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onStart).toHaveBeenCalledWith(sampleSeries[0]!.races[0], "Finland Overpass");

    // Expanding reveals race 3 & 4 (still locked)
    fireEvent.click(screen.getByRole("button", { name: /Rozbaliť ďalšie/i }));
    expect(screen.getByText("Kolo 3: Etapa")).toBeInTheDocument();
    expect(screen.getByText("Kolo 4: Etapa")).toBeInTheDocument();

    // Completing race 1 unlocks race 2 (while race 3 remains locked)
    mockCompletedIds = ["race_1"];
    view.rerender(<ThematicSeriesList series={sampleSeries} onStart={onStart} />);
    const refreshed = screen.getAllByRole("button", { name: /Vstúpiť do výzvy|Zamknuté/i });
    expect(refreshed[0]).toBeEnabled();
    expect(refreshed[1]).toBeEnabled();
    expect(refreshed[2]).toBeDisabled();
    expect(refreshed[3]).toBeDisabled();
  });

  it("auto-expands and highlights the focused race when returning to race 3+", () => {
    const onStart = vi.fn();
    mockCompletedIds = ["race_1", "race_2"];

    render(
      <ThematicSeriesList
        series={sampleSeries}
        onStart={onStart}
        highlightedRaceId="race_3"
        highlightedRaceLabel="Ďalší na rade"
      />,
    );

    expect(screen.getByText("Kolo 3: Etapa")).toBeInTheDocument();
    expect(screen.getByText("Ďalší na rade")).toBeInTheDocument();
    const card = screen.getByText("Kolo 3: Etapa").closest("[data-race-id]");
    expect(card).toHaveAttribute("data-race-id", "race_3");
  });
});

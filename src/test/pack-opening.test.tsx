import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PackOpeningModal } from "@/game/components/PackOpeningModal";
import { CAR_CATALOG } from "@/game/data/cars";
import { PlayerSettings } from "@/game/types/game";

const settings: PlayerSettings = {
  speedUnit: "kmh",
  weightUnit: "kg",
  animSpeed: 1,
  fps: 60,
  soundEnabled: false,
};

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("PackOpeningModal sequential reveal", () => {
  it("opens from sealed pack, reveals cards from lowest RQ to rarest, and closes after last card", () => {
    vi.useFakeTimers();
    const onClose = vi.fn();

    // Intentionally pass cards highest-first (as returned by rollPackCards)
    const sampleCards = [
      CAR_CATALOG.find((c) => c.rarity === "Legendary")!,
      CAR_CATALOG.find((c) => c.rarity === "Epic")!,
      CAR_CATALOG.find((c) => c.rarity === "Super Rare")!,
      CAR_CATALOG.find((c) => c.rarity === "Uncommon")!,
      CAR_CATALOG.find((c) => c.rarity === "Common")!,
    ];

    render(
      <PackOpeningModal
        packName="Carbon Fiber Pack"
        cards={sampleCards}
        settings={settings}
        onClose={onClose}
      />,
    );

    // 1. Sealed pack is displayed first and no "skip / reveal all" button exists
    expect(screen.getByRole("button", { name: /Otvoriť balíček Carbon Fiber Pack/i })).toBeTruthy();
    expect(screen.queryByText(/Otočiť všetky/i)).toBeNull();
    expect(screen.queryByText(/Preskočiť/i)).toBeNull();

    // 2. Click sealed pack -> transitions to card 1/5 (lowest rarity: Common)
    fireEvent.click(screen.getByRole("button", { name: /Otvoriť balíček Carbon Fiber Pack/i }));
    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(screen.getByText("Odhalené karty 1 / 5")).toBeTruthy();
    expect(screen.getAllByText(new RegExp(sampleCards[4].model)).length).toBeGreaterThan(0);

    // 3. Click through cards 2..5 step-by-step (ascending up to Legendary)
    const expectedOrder = [
      sampleCards[3], // Uncommon
      sampleCards[2], // Super Rare
      sampleCards[1], // Epic
      sampleCards[0], // Legendary (last!)
    ];

    expectedOrder.forEach((expectedCar, stepIdx) => {
      const nextBtn = screen.getByRole("button", {
        name: new RegExp(`Otočiť ďalšiu kartu \\(${stepIdx + 2}/5\\)`, "i"),
      });
      fireEvent.click(nextBtn);
      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(screen.getByText(`Odhalené karty ${stepIdx + 2} / 5`)).toBeTruthy();
      expect(screen.getAllByText(new RegExp(expectedCar.model)).length).toBeGreaterThan(0);
    });

    // 4. After last card is revealed, clicking finish button closes modal
    expect(onClose).not.toHaveBeenCalled();
    const finishBtn = screen.getByRole("button", { name: /Dokončiť a vrátiť sa/i });
    fireEvent.click(finishBtn);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

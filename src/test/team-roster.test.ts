import { describe, expect, it } from "vitest";
import { parseTeamRosterRows } from "@/lib/team-roster";

describe("team roster spreadsheet parsing", () => {
  it("maps supported headers and defaults missing numbers and sizes", () => {
    const rows = [
      ["Player Name", "Jersey Number", "Jersey Size"],
      ...Array.from({ length: 12 }, (_, index) => [
        `Player ${index + 1}`,
        index === 0 ? 0 : index + 1,
        index === 0 ? "XL" : "",
      ]),
    ];

    const roster = parseTeamRosterRows(rows, "#0a5cff");

    expect(roster).toHaveLength(12);
    expect(roster[0]).toMatchObject({
      name: "Player 1",
      number: "0",
      size: "XL",
      color: "#0a5cff",
    });
    expect(roster[1]).toMatchObject({ number: "2", size: "M" });
  });

  it("requires a name column and at least twelve named players", () => {
    expect(() => parseTeamRosterRows([["Number"], ...Array(12).fill(["1"])], "#000")).toThrow(
      /Name or Player Name header/i,
    );
    expect(() => parseTeamRosterRows([["Name"], ...Array(11).fill(["Player"])], "#000")).toThrow(
      /at least 12/i,
    );
  });

  it("rejects rows with roster details but no player name", () => {
    expect(() =>
      parseTeamRosterRows(
        [
          ["Name", "Number"],
          ["", ""],
          ["", "12"],
          ...Array.from({ length: 12 }, (_, index) => [`Player ${index + 1}`, index + 1]),
        ],
        "#000",
      ),
    ).toThrow(/row 3/i);
  });
});

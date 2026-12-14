import type { TeamMember } from "@/lib/types";

export const MIN_TEAM_PLAYERS = 12;
export const MAX_TEAM_PLAYERS = 1000;

function normalizeHeader(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function findHeaderIndex(headers: readonly unknown[], aliases: readonly string[]): number {
  return headers.findIndex((header) => aliases.includes(normalizeHeader(header)));
}

function cellText(value: unknown): string {
  return typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
}

export function parseTeamRosterRows(
  rows: readonly (readonly unknown[])[],
  defaultColor: string,
): TeamMember[] {
  const [headers, ...dataRows] = rows;
  if (!headers) throw new Error("The spreadsheet is empty.");

  const nameColumn = findHeaderIndex(headers, ["name", "playername", "membername"]);
  if (nameColumn < 0) {
    throw new Error("Add a Name or Player Name header to the first row of the spreadsheet.");
  }
  const numberColumn = findHeaderIndex(headers, [
    "number",
    "jerseynumber",
    "playernumber",
    "jerseyno",
  ]);
  const sizeColumn = findHeaderIndex(headers, ["size", "jerseysize", "playersize"]);

  const roster: TeamMember[] = [];
  for (const [rowIndex, row] of dataRows.entries()) {
    const isBlank = row.every((cell) => cellText(cell) === "");
    if (isBlank) continue;

    const name = cellText(row[nameColumn]);
    if (!name) {
      throw new Error(`Add a player name in spreadsheet row ${rowIndex + 2}.`);
    }

    const number = numberColumn < 0 ? "" : cellText(row[numberColumn]);
    const size = sizeColumn < 0 ? "" : cellText(row[sizeColumn]);
    roster.push({
      id: `imported-player-${rowIndex + 1}-${Date.now().toString(36)}`,
      name,
      number: number || String(roster.length + 1),
      size: size || "M",
      color: defaultColor,
    });
  }

  if (roster.length < MIN_TEAM_PLAYERS) {
    throw new Error(`The uploaded roster must contain at least ${MIN_TEAM_PLAYERS} named players.`);
  }
  if (roster.length > MAX_TEAM_PLAYERS) {
    throw new Error(`A roster can contain no more than ${MAX_TEAM_PLAYERS} players.`);
  }

  return roster;
}

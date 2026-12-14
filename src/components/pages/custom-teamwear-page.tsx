"use client";

import Link from "next/link";
import readXlsxFile from "read-excel-file/browser";
import { ImagePlus, Plus, Shirt, Trash2, Upload, X } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { BackButton } from "@/components/site/back-button";
import { SiteLayout } from "@/components/site/site-layout";
import { Button } from "@/components/ui/button";
import { optimizeImageForStorage } from "@/lib/image-optimization";
import { submitCustomOrder, useStore } from "@/lib/store";
import { MAX_TEAM_PLAYERS, MIN_TEAM_PLAYERS, parseTeamRosterRows } from "@/lib/team-roster";
import { JERSEY_TYPES, LOGO_PLACEMENTS, SIZE_OPTIONS, type TeamMember } from "@/lib/types";

const MAX_LOGO_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_STORED_LOGO_BYTES = 750 * 1024;
const ALLOWED_LOGO_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const DEFAULT_KIT_COLOR = "#0a5cff";

function normalizedKitColor(value: string): string {
  return value.trim().replace(/\s+/g, "");
}

function isValidKitColor(value: string): boolean {
  const color = value.trim();
  if (/^#(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i.test(color)) return true;
  return Boolean(
    color && typeof CSS !== "undefined" && CSS.supports("color", normalizedKitColor(color)),
  );
}

function getPreviewColor(value: string): string {
  if (isValidKitColor(value)) return normalizedKitColor(value);
  return DEFAULT_KIT_COLOR;
}

function newTeamMember(index: number, color: string): TeamMember {
  return {
    id: `member-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 8)}`,
    name: "",
    number: String(index + 1),
    size: "M",
    color,
  };
}

export function CustomTeamwearPage() {
  const { categories, products } = useStore();
  const [submittedOrder, setSubmittedOrder] = useState<string>();
  const [customizationType, setCustomizationType] = useState<"team" | "single">("team");
  const [teamName, setTeamName] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [jerseyNumber, setJerseyNumber] = useState("10");
  const [members, setMembers] = useState<TeamMember[]>(() =>
    Array.from({ length: MIN_TEAM_PLAYERS }, (_, index) => newTeamMember(index, "#0a5cff")),
  );
  const [sport, setSport] = useState("cricket");
  const [jerseyType, setJerseyType] = useState<string>(JERSEY_TYPES[0]);
  const [kitColor, setKitColor] = useState(DEFAULT_KIT_COLOR);
  const [logoPlacement, setLogoPlacement] = useState<string>(LOGO_PLACEMENTS[0]);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [logoDataUrl, setLogoDataUrl] = useState<string>();
  const [logoName, setLogoName] = useState("");
  const [designImageDataUrl, setDesignImageDataUrl] = useState<string>();
  const [designImageName, setDesignImageName] = useState("");
  const [colorReferenceDataUrl, setColorReferenceDataUrl] = useState<string>();
  const [colorReferenceName, setColorReferenceName] = useState("");
  const [logoProcessing, setLogoProcessing] = useState(false);
  const [designProcessing, setDesignProcessing] = useState(false);
  const [colorProcessing, setColorProcessing] = useState(false);
  const [error, setError] = useState("");
  const [designNotes, setDesignNotes] = useState("");
  const logoInputRef = useRef<HTMLInputElement>(null);
  const designInputRef = useRef<HTMLInputElement>(null);
  const colorInputRef = useRef<HTMLInputElement>(null);
  const rosterInputRef = useRef<HTMLInputElement>(null);
  const customizedProduct = products.find((product) => product.id === selectedProductId);
  const previewColor = getPreviewColor(kitColor);

  useEffect(() => {
    setSelectedProductId(new URLSearchParams(window.location.search).get("product") ?? "");
  }, []);

  async function uploadImage(
    event: ChangeEvent<HTMLInputElement>,
    imageType: "logo" | "design" | "color",
  ) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (!ALLOWED_LOGO_TYPES.has(file.type)) {
      setError(
        `Choose a PNG, JPG or WEBP image for your ${
          imageType === "logo" ? "team logo" : imageType === "design" ? "design" : "color reference"
        }.`,
      );
      input.value = "";
      return;
    }
    if (file.size > MAX_LOGO_UPLOAD_BYTES) {
      setError("Images must be 10 MB or smaller.");
      input.value = "";
      return;
    }
    if (imageType === "logo") setLogoProcessing(true);
    else if (imageType === "design") setDesignProcessing(true);
    else setColorProcessing(true);
    setError("");
    try {
      const dataUrl = await optimizeImageForStorage(file, MAX_STORED_LOGO_BYTES);
      if (imageType === "logo") {
        setLogoDataUrl(dataUrl);
        setLogoName(file.name);
      } else if (imageType === "design") {
        setDesignImageDataUrl(dataUrl);
        setDesignImageName(file.name);
      } else {
        setColorReferenceDataUrl(dataUrl);
        setColorReferenceName(file.name);
      }
    } catch {
      setError(
        `We couldn't process this ${imageType === "color" ? "color reference" : imageType}. Try a PNG, JPG or WEBP image under 10 MB.`,
      );
      input.value = "";
    } finally {
      if (imageType === "logo") setLogoProcessing(false);
      else if (imageType === "design") setDesignProcessing(false);
      else setColorProcessing(false);
    }
  }

  async function uploadRoster(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setError("");
    try {
      if (!file.name.toLowerCase().endsWith(".xlsx")) {
        throw new Error("Upload an Excel workbook in .xlsx format.");
      }
      if (file.size > MAX_LOGO_UPLOAD_BYTES) {
        throw new Error("The Excel workbook must be 10 MB or smaller.");
      }
      if (
        members.some((member) => member.name.trim()) &&
        !window.confirm("Replace the current player list with this spreadsheet?")
      ) {
        return;
      }
      const [sheet] = await readXlsxFile(file);
      if (!sheet) throw new Error("The uploaded workbook has no worksheets.");
      setMembers(parseTeamRosterRows(sheet.data, previewColor));
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "The roster spreadsheet could not be read.",
      );
    } finally {
      input.value = "";
    }
  }

  function updateMember(id: string, updates: Partial<TeamMember>) {
    setMembers((current) =>
      current.map((member) => (member.id === id ? { ...member, ...updates } : member)),
    );
  }

  function addMember() {
    if (members.length >= MAX_TEAM_PLAYERS) return;
    setMembers((current) => [...current, newTeamMember(current.length, previewColor)]);
  }

  function removeMember(id: string) {
    if (members.length <= MIN_TEAM_PLAYERS) return;
    setMembers((current) => current.filter((member) => member.id !== id));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (!isValidKitColor(kitColor)) {
      setError("Enter a valid CSS color name or hex code.");
      return;
    }
    if (customizationType === "team" && members.length < MIN_TEAM_PLAYERS) {
      setError(`Add at least ${MIN_TEAM_PLAYERS} players to the team roster.`);
      return;
    }
    const displayName = customizationType === "single" ? playerName.trim() : teamName.trim();
    const orderMembers =
      customizationType === "single"
        ? [
            {
              id: "single-player",
              name: displayName,
              number: jerseyNumber.trim(),
              size: "M",
              color: previewColor,
            },
          ]
        : members.map((member) => ({ ...member, color: previewColor }));
    try {
      const order = submitCustomOrder({
        customer: {
          name: String(form.get("name")),
          email: String(form.get("email")),
          phone: String(form.get("phone")),
          address: "",
          city: "",
          state: "",
          pincode: "",
        },
        customizationType,
        teamName: displayName,
        ...(customizationType === "single" ? { jerseyNumber: jerseyNumber.trim() } : {}),
        categorySlug: sport,
        jerseyType,
        ...(customizedProduct
          ? { productId: customizedProduct.id, productName: customizedProduct.name }
          : {}),
        kitColor: kitColor.trim(),
        primaryColor: previewColor,
        secondaryColor: previewColor,
        ...(logoDataUrl ? { logoDataUrl } : {}),
        ...(designImageDataUrl ? { designImageDataUrl } : {}),
        ...(colorReferenceDataUrl ? { colorReferenceDataUrl } : {}),
        logoPlacement,
        members: orderMembers,
        perPiecePrice: 899,
        notes: String(form.get("notes") || ""),
      });
      setError("");
      setSubmittedOrder(order.id);
    } catch {
      setError(
        "Your request couldn't be saved in this browser. Remove the logo or free up browser storage, then try again.",
      );
    }
  }

  return (
    <SiteLayout>
      <section className="container-page py-8 sm:py-10">
        <h1 className="sr-only">Design custom teamwear</h1>
        <BackButton fallbackHref="/" className="mb-6" />
        <div
          role="group"
          aria-label="Choose teamwear customization type"
          className="mx-auto mb-8 flex w-fit rounded-full border border-border bg-muted p-1"
        >
          {(["team", "single"] as const).map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={customizationType === type}
              onClick={() => setCustomizationType(type)}
              className={`min-w-32 rounded-full px-6 py-3 text-xs font-extrabold uppercase tracking-[0.16em] transition-all ${
                customizationType === type
                  ? "bg-amber-400 text-charcoal shadow-[0_4px_14px_rgba(251,191,36,0.3)]"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {type === "team" ? "Team wear" : "Singles"}
            </button>
          ))}
        </div>
        {submittedOrder ? (
          <div className="mx-auto max-w-2xl rounded-xl border border-primary/30 bg-card p-8 text-center">
            <h2 className="font-display text-3xl font-bold">Request received</h2>
            <p className="mt-3 text-muted-foreground">
              Your request <strong>{submittedOrder}</strong> has been saved. Our team will follow up
              with you.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button asChild>
                <Link href="/shop">Browse the shop</Link>
              </Button>
              <Button variant="outline" onClick={() => setSubmittedOrder(undefined)}>
                Create another design
              </Button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_340px]"
          >
            <div className="grid min-w-0 grid-cols-1 gap-5 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 sm:p-8">
              <h2 className="font-display text-2xl font-bold sm:col-span-2">Customize your kit</h2>
              {customizationType === "team" ? (
                <>
                  <label className="label-text">
                    Team name
                    <input
                      name="teamName"
                      required
                      value={teamName}
                      onChange={(event) => setTeamName(event.target.value)}
                      className="field mt-2"
                    />
                  </label>
                </>
              ) : (
                <>
                  <label className="label-text">
                    Player name
                    <input
                      name="playerName"
                      required
                      value={playerName}
                      onChange={(event) => setPlayerName(event.target.value)}
                      className="field mt-2"
                    />
                  </label>
                  <label className="label-text">
                    Jersey number
                    <input
                      name="jerseyNumber"
                      type="text"
                      inputMode="numeric"
                      maxLength={3}
                      required
                      value={jerseyNumber}
                      onChange={(event) =>
                        setJerseyNumber(event.target.value.replace(/\D/g, "").slice(0, 3))
                      }
                      className="field mt-2"
                    />
                  </label>
                </>
              )}
              <label className="label-text">
                Sport
                <select
                  name="category"
                  className="field mt-2"
                  value={sport}
                  onChange={(event) => setSport(event.target.value)}
                >
                  {categories
                    .filter((category) => category.slug !== "custom-teamwear")
                    .map((category) => (
                      <option key={category.id} value={category.slug}>
                        {category.name}
                      </option>
                    ))}
                </select>
              </label>
              <label className="label-text">
                Kit type
                <select
                  name="jerseyType"
                  className="field mt-2"
                  value={jerseyType}
                  onChange={(event) => setJerseyType(event.target.value)}
                >
                  {JERSEY_TYPES.map((type) => (
                    <option key={type}>{type}</option>
                  ))}
                </select>
              </label>
              {customizationType === "team" && (
                <section className="space-y-3 sm:col-span-2" aria-labelledby="team-roster-heading">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 id="team-roster-heading" className="font-semibold">
                        Player roster ({members.length})
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        At least {MIN_TEAM_PLAYERS} players required. Enter names or upload an .xlsx
                        roster with Name, Number and Size columns.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-xs font-semibold hover:bg-muted">
                        <Upload className="h-4 w-4" />
                        Upload Excel
                        <input
                          ref={rosterInputRef}
                          type="file"
                          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                          onChange={(event) => void uploadRoster(event)}
                          className="sr-only"
                          aria-label="Upload team roster Excel file"
                        />
                      </label>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addMember}
                        disabled={members.length >= MAX_TEAM_PLAYERS}
                      >
                        <Plus className="mr-1 h-4 w-4" />
                        Add player
                      </Button>
                    </div>
                  </div>
                  <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                    {members.map((member, index) => (
                      <div
                        key={member.id}
                        className="grid grid-cols-[minmax(0,1fr)_88px_90px_36px] items-end gap-2 rounded-md border border-border p-2"
                      >
                        <label className="min-w-0 text-xs font-medium">
                          {index === 0 ? "Player name" : `Player ${index + 1}`}
                          <input
                            value={member.name}
                            onChange={(event) =>
                              updateMember(member.id, { name: event.target.value })
                            }
                            required
                            autoComplete="off"
                            placeholder={`Player ${index + 1}`}
                            className="field mt-1 h-9 px-2 text-sm"
                          />
                        </label>
                        <label className="text-xs font-medium">
                          Number
                          <input
                            value={member.number}
                            onChange={(event) =>
                              updateMember(member.id, { number: event.target.value })
                            }
                            maxLength={3}
                            className="field mt-1 h-9 px-2 text-sm"
                          />
                        </label>
                        <label className="text-xs font-medium">
                          Size
                          <select
                            value={member.size}
                            onChange={(event) =>
                              updateMember(member.id, { size: event.target.value })
                            }
                            className="field mt-1 h-9 px-2 text-sm"
                          >
                            {!SIZE_OPTIONS.some((size) => size === member.size) && (
                              <option value={member.size}>{member.size}</option>
                            )}
                            {SIZE_OPTIONS.map((size) => (
                              <option key={size} value={size}>
                                {size}
                              </option>
                            ))}
                          </select>
                        </label>
                        <button
                          type="button"
                          onClick={() => removeMember(member.id)}
                          disabled={members.length <= MIN_TEAM_PLAYERS}
                          aria-label={`Remove player ${index + 1}`}
                          className="grid h-9 w-9 place-items-center rounded text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}
              <label className="label-text">
                Kit color
                <input
                  name="kitColor"
                  type="text"
                  value={kitColor}
                  required
                  onChange={(event) => setKitColor(event.target.value)}
                  placeholder="Enter a color name or hex code"
                  className="field mt-2"
                />
                <span className="mt-1 block text-xs font-normal text-muted-foreground">
                  Use a CSS color name or hex code, for example royalblue or #0a5cff.
                </span>
                {kitColor.trim() && !isValidKitColor(kitColor) && (
                  <span role="alert" className="mt-1 block text-xs text-destructive">
                    Enter a valid CSS color name or hex code for the preview.
                  </span>
                )}
              </label>
              <div className="label-text">
                <label htmlFor="color-reference">
                  Upload color reference{" "}
                  <span className="normal-case font-normal text-muted-foreground">
                    (optional · PNG, JPG, WEBP)
                  </span>
                </label>
                <input
                  ref={colorInputRef}
                  id="color-reference"
                  name="colorReference"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) => void uploadImage(event, "color")}
                  disabled={colorProcessing}
                  className="field mt-2 h-auto py-2 text-xs"
                />
                {colorProcessing && (
                  <span role="status" className="mt-2 block text-xs text-muted-foreground">
                    Optimizing color reference…
                  </span>
                )}
                {colorReferenceName && colorReferenceDataUrl && (
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-md border border-border p-2">
                    <span className="flex min-w-0 items-center gap-2 text-xs">
                      <img
                        src={colorReferenceDataUrl}
                        alt="Uploaded color reference"
                        className="h-10 w-10 rounded border border-border object-cover"
                      />
                      <span className="truncate">{colorReferenceName}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setColorReferenceDataUrl(undefined);
                        setColorReferenceName("");
                        setError("");
                        if (colorInputRef.current) colorInputRef.current.value = "";
                      }}
                      className="text-xs font-semibold text-destructive hover:underline"
                      aria-label="Remove color reference image"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
              <label className="label-text">
                Logo placement
                <select
                  name="logoPlacement"
                  value={logoPlacement}
                  onChange={(event) => setLogoPlacement(event.target.value)}
                  className="field mt-2"
                >
                  {LOGO_PLACEMENTS.map((placement) => (
                    <option key={placement}>{placement}</option>
                  ))}
                </select>
              </label>
              <div className="label-text sm:col-span-2">
                <label htmlFor="team-logo">
                  Upload team logo{" "}
                  <span className="normal-case font-normal text-muted-foreground">
                    (PNG, JPG, WEBP · up to 10 MB, optimized automatically)
                  </span>
                </label>
                <span className="mt-2 flex items-center gap-3 rounded-md border border-dashed border-border p-3">
                  <ImagePlus className="h-5 w-5 shrink-0 text-primary" />
                  <input
                    ref={logoInputRef}
                    id="team-logo"
                    name="logo"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(event) => void uploadImage(event, "logo")}
                    disabled={logoProcessing}
                    className="min-w-0 flex-1 text-xs"
                  />
                </span>
                {logoProcessing && (
                  <span role="status" className="mt-2 block text-xs text-muted-foreground">
                    Optimizing logo for preview and saving…
                  </span>
                )}
                {logoName && logoDataUrl && (
                  <div className="mt-2 flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/50 p-2">
                    <span className="flex min-w-0 items-center gap-2 text-xs">
                      <img
                        src={logoDataUrl}
                        alt="Uploaded team logo"
                        className="h-10 w-10 rounded border border-border bg-white object-contain p-1"
                      />
                      <span className="truncate">{logoName}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setLogoDataUrl(undefined);
                        setLogoName("");
                        setError("");
                        if (logoInputRef.current) logoInputRef.current.value = "";
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-destructive hover:bg-destructive/10"
                      aria-label="Remove uploaded team logo"
                    >
                      <Trash2 className="h-4 w-4" /> Remove logo
                    </button>
                  </div>
                )}
              </div>
              <div className="label-text sm:col-span-2">
                <label htmlFor="design-upload">
                  Upload your design{" "}
                  <span className="normal-case font-normal text-muted-foreground">
                    (optional · PNG, JPG, WEBP · up to 10 MB)
                  </span>
                </label>
                <span className="mt-2 flex items-center gap-3 rounded-md border border-dashed border-border p-3">
                  <ImagePlus className="h-5 w-5 shrink-0 text-primary" />
                  <input
                    ref={designInputRef}
                    id="design-upload"
                    name="design"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(event) => void uploadImage(event, "design")}
                    disabled={designProcessing}
                    className="min-w-0 flex-1 text-xs"
                  />
                </span>
                {designProcessing && (
                  <span role="status" className="mt-2 block text-xs text-muted-foreground">
                    Optimizing design for preview…
                  </span>
                )}
                {designImageName && designImageDataUrl && (
                  <div className="mt-2 flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/50 p-2">
                    <span className="flex min-w-0 items-center gap-2 text-xs">
                      <img
                        src={designImageDataUrl}
                        alt="Uploaded design preview"
                        className="h-12 w-12 rounded border border-border bg-white object-contain p-1"
                      />
                      <span className="truncate">{designImageName}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setDesignImageDataUrl(undefined);
                        setDesignImageName("");
                        setError("");
                        if (designInputRef.current) designInputRef.current.value = "";
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-destructive hover:bg-destructive/10"
                      aria-label="Remove uploaded design"
                    >
                      <Trash2 className="h-4 w-4" /> Remove design
                    </button>
                  </div>
                )}
              </div>
              <label className="label-text">
                Contact name
                <input name="name" autoComplete="name" required className="field mt-2" />
              </label>
              <label className="label-text">
                Email
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="field mt-2"
                />
              </label>
              <label className="label-text">
                Phone
                <input name="phone" type="tel" autoComplete="tel" required className="field mt-2" />
              </label>
              <label className="label-text sm:col-span-2">
                Notes
                <textarea
                  name="notes"
                  rows={3}
                  className="field mt-2"
                  placeholder="Design details or delivery timeline"
                  value={designNotes}
                  onChange={(event) => setDesignNotes(event.target.value)}
                />
              </label>
              {error && (
                <p role="alert" className="text-sm text-destructive sm:col-span-2">
                  {error}
                </p>
              )}
              <Button
                type="submit"
                className="sm:col-span-2"
                disabled={logoProcessing || designProcessing || colorProcessing}
              >
                Submit
              </Button>
            </div>
            <aside className="h-fit min-w-0 rounded-xl border border-border bg-steel p-4 sm:p-5 lg:sticky lg:top-24">
              <h2 className="font-display text-xl font-bold">Live kit preview</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Front and back update as you design
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <JerseyMockup
                  side="Front"
                  displayName={customizationType === "single" ? playerName : teamName}
                  jerseyNumber={
                    customizationType === "single" ? jerseyNumber : members[0]?.number || "10"
                  }
                  jerseyType={jerseyType}
                  primaryColor={previewColor}
                  secondaryColor={previewColor}
                  {...(logoDataUrl ? { logoDataUrl } : {})}
                  {...(designImageDataUrl ? { designImageDataUrl } : {})}
                  logoPlacement={logoPlacement}
                />
                <JerseyMockup
                  side="Back"
                  displayName={customizationType === "single" ? playerName : teamName}
                  jerseyNumber={
                    customizationType === "single" ? jerseyNumber : members[0]?.number || "10"
                  }
                  jerseyType={jerseyType}
                  primaryColor={previewColor}
                  secondaryColor={previewColor}
                  {...(logoDataUrl ? { logoDataUrl } : {})}
                  {...(designImageDataUrl ? { designImageDataUrl } : {})}
                  logoPlacement={logoPlacement}
                />
              </div>
              {customizedProduct && (
                <div className="mt-4 rounded-lg border border-border bg-background p-3">
                  <p className="mb-2 text-xs font-semibold">
                    Selected product: {customizedProduct.name}
                  </p>
                  <div className="relative overflow-hidden rounded-md bg-muted">
                    {customizedProduct.images[0] ? (
                      <img
                        src={customizedProduct.images[0]}
                        alt={`${customizedProduct.name} preview`}
                        className="h-36 w-full object-contain"
                      />
                    ) : (
                      <div className="grid h-36 place-items-center text-xs text-muted-foreground">
                        Product image unavailable
                      </div>
                    )}
                    {designImageDataUrl && (
                      <img
                        src={designImageDataUrl}
                        alt="Uploaded design overlay"
                        className="absolute bottom-2 right-2 h-14 w-14 rounded border border-border bg-white/90 object-contain p-1"
                      />
                    )}
                  </div>
                </div>
              )}
              {colorReferenceDataUrl && (
                <div className="mt-4 flex items-center gap-3 rounded-lg border border-border bg-background p-3">
                  <img
                    src={colorReferenceDataUrl}
                    alt="Uploaded color reference preview"
                    className="h-14 w-14 rounded border border-border object-cover"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold">Color reference</p>
                    <p className="truncate text-xs text-muted-foreground">{colorReferenceName}</p>
                  </div>
                </div>
              )}
              <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-border pt-4 text-xs">
                <DesignDetail
                  label={customizationType === "single" ? "Player" : "Team"}
                  value={
                    (customizationType === "single" ? playerName : teamName) ||
                    (customizationType === "single" ? "Player name" : "Your team")
                  }
                />
                <DesignDetail
                  label="Sport"
                  value={categories.find((category) => category.slug === sport)?.name ?? "Sport"}
                />
                <DesignDetail label="Kit" value={jerseyType} />
                {customizationType === "team" ? (
                  <DesignDetail label="Players" value={`${members.length}`} />
                ) : (
                  <DesignDetail label="Jersey number" value={jerseyNumber || "—"} />
                )}
                <DesignDetail label="Logo" value={logoName || "Not uploaded"} />
                <DesignDetail label="Design" value={designImageName || "Not uploaded"} />
                <DesignDetail label="Kit color" value={kitColor || "Not specified"} />
                <DesignDetail label="Placement" value={logoPlacement} />
              </dl>
              {designNotes.trim() && (
                <p className="mt-3 rounded-md bg-background p-3 text-xs">
                  <strong>Design notes:</strong> {designNotes}
                </p>
              )}
              <div className="mt-3 flex items-center gap-2 text-xs">
                <i
                  className="h-4 w-4 rounded-full border"
                  style={{ backgroundColor: previewColor }}
                />
                <span>Kit color</span>
              </div>
              <p className="mt-4 border-t border-border pt-4 text-sm font-semibold">
                {customizationType === "single" ? "Single jersey" : "Team order"} · ₹899 / piece
              </p>
            </aside>
          </form>
        )}
      </section>
    </SiteLayout>
  );
}
function logoPosition(placement: string): { left: string; top: string } {
  const positions: Record<string, { left: string; top: string }> = {
    "Front Left Chest": { left: "27%", top: "35%" },
    "Front Right Chest": { left: "57%", top: "35%" },
    "Centre Chest": { left: "42%", top: "42%" },
    "Left Sleeve": { left: "10%", top: "35%" },
    "Right Sleeve": { left: "75%", top: "35%" },
    "Back Side": { left: "42%", top: "60%" },
    "Lower Logo": { left: "42%", top: "72%" },
    "Lower Left": { left: "27%", top: "72%" },
    "Lower Right": { left: "57%", top: "72%" },
  };
  return positions[placement] ?? { left: "27%", top: "35%" };
}

function DesignDetail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="truncate font-semibold" title={value}>
        {value}
      </dd>
    </div>
  );
}

function JerseyMockup({
  side,
  displayName,
  jerseyNumber,
  jerseyType,
  primaryColor,
  secondaryColor,
  logoDataUrl,
  designImageDataUrl,
  logoPlacement,
}: {
  side: "Front" | "Back";
  displayName: string;
  jerseyNumber: string;
  jerseyType: string;
  primaryColor: string;
  secondaryColor: string;
  logoDataUrl?: string;
  designImageDataUrl?: string;
  logoPlacement: string;
}) {
  const frontLogo = side === "Front" && logoPlacement !== "Back Side";
  const backLogo = side === "Back" && logoPlacement === "Back Side";
  return (
    <div className="min-w-0 rounded-lg bg-background/70 p-2">
      <div className="relative mx-auto aspect-[4/4.3] w-full max-w-[170px]">
        <svg
          viewBox="0 0 280 300"
          role="img"
          aria-label={`${side} view of ${jerseyType}`}
          className="h-full w-full drop-shadow-lg"
        >
          <path
            d="M92 25 48 43 14 95l38 25 22-27v177h132V93l22 27 38-25-34-52-44-18c-9 20-23 31-48 31S101 45 92 25Z"
            fill={primaryColor}
            stroke="#202631"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path
            d="m92 25-18 18 27 32 39 15 39-15 27-32-18-18c-9 20-23 31-48 31S101 45 92 25Z"
            fill={secondaryColor}
            opacity=".92"
          />
          <path
            d="M74 93v177m132-177v177M40 104l29 18m171-18-29 18"
            stroke={secondaryColor}
            strokeWidth="8"
            opacity=".8"
          />
          {side === "Front" ? (
            <>
              <path
                d="M116 64q24 22 48 0"
                fill="none"
                stroke="#fff"
                strokeWidth="4"
                opacity=".65"
              />
              <text
                x="140"
                y="146"
                textAnchor="middle"
                fill={secondaryColor}
                fontSize="11"
                fontWeight="700"
              >
                {(displayName || "YOUR TEAM").slice(0, 18).toUpperCase()}
              </text>
              <text
                x="140"
                y="220"
                textAnchor="middle"
                fill={secondaryColor}
                fontSize="38"
                fontWeight="800"
              >
                {jerseyNumber || "10"}
              </text>
            </>
          ) : (
            <>
              <path
                d="M116 64q24 22 48 0"
                fill="none"
                stroke="#fff"
                strokeWidth="4"
                opacity=".65"
              />
              <text
                x="140"
                y="117"
                textAnchor="middle"
                fill={secondaryColor}
                fontSize="11"
                fontWeight="700"
              >
                {(displayName || "PLAYER NAME").slice(0, 18).toUpperCase()}
              </text>
              <text
                x="140"
                y="202"
                textAnchor="middle"
                fill={secondaryColor}
                fontSize="78"
                fontWeight="800"
              >
                {jerseyNumber || "10"}
              </text>
            </>
          )}
        </svg>
        {designImageDataUrl && side === "Front" && (
          <img
            src={designImageDataUrl}
            alt={`${side} uploaded design preview`}
            className="absolute left-[27%] top-[39%] h-[30%] w-[46%] object-contain mix-blend-multiply"
          />
        )}
        {(frontLogo || backLogo) &&
          (logoDataUrl ? (
            <img
              src={logoDataUrl}
              alt={`${side} logo preview`}
              className="absolute h-8 w-8 rounded bg-white/90 object-contain p-0.5 shadow"
              style={logoPosition(logoPlacement)}
            />
          ) : (
            <div
              className="absolute grid h-8 w-8 place-items-center rounded border border-dashed border-white/80 bg-black/10 text-white"
              style={logoPosition(logoPlacement)}
            >
              <Shirt className="h-4 w-4" />
            </div>
          ))}
      </div>
      <p className="text-center text-[10px] font-semibold uppercase tracking-wide">{side}</p>
    </div>
  );
}

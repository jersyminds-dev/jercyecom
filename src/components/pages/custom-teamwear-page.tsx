"use client";

import Link from "next/link";
import { ImagePlus, Shirt, Trash2 } from "lucide-react";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { SiteLayout } from "@/components/site/site-layout";
import { Button } from "@/components/ui/button";
import { submitCustomOrder, useStore } from "@/lib/store";
import { JERSEY_TYPES, LOGO_PLACEMENTS } from "@/lib/types";

const PRESET_COLORS = [
  { name: "Electric Blue", hex: "#0a5cff" },
  { name: "Black", hex: "#111111" },
  { name: "White", hex: "#f8f8f8" },
  { name: "Red", hex: "#d61f2c" },
  { name: "Navy", hex: "#1b2a55" },
  { name: "Green", hex: "#17803d" },
  { name: "Yellow", hex: "#ffd400" },
  { name: "Orange", hex: "#ff6a1f" },
];
const MAX_LOGO_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_STORED_LOGO_BYTES = 750 * 1024;
const ALLOWED_LOGO_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

export function CustomTeamwearPage() {
  const { categories } = useStore();
  const [submittedOrder, setSubmittedOrder] = useState<string>();
  const [customizationType, setCustomizationType] = useState<"team" | "single">("team");
  const [teamName, setTeamName] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [jerseyNumber, setJerseyNumber] = useState("10");
  const [sport, setSport] = useState("cricket");
  const [jerseyType, setJerseyType] = useState<string>(JERSEY_TYPES[0]);
  const [primaryColor, setPrimaryColor] = useState("#0a5cff");
  const [secondaryColor, setSecondaryColor] = useState("#f8f8f8");
  const [logoPlacement, setLogoPlacement] = useState<string>(LOGO_PLACEMENTS[0]);
  const [logoDataUrl, setLogoDataUrl] = useState<string>();
  const [logoName, setLogoName] = useState("");
  const [logoProcessing, setLogoProcessing] = useState(false);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState("0");
  const [designNotes, setDesignNotes] = useState("");
  const logoInputRef = useRef<HTMLInputElement>(null);

  async function uploadLogo(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (!ALLOWED_LOGO_TYPES.has(file.type)) {
      setError("Choose a PNG, JPG or WEBP image for your team logo.");
      input.value = "";
      return;
    }
    if (file.size > MAX_LOGO_UPLOAD_BYTES) {
      setError("Logo images must be 10 MB or smaller.");
      input.value = "";
      return;
    }
    setLogoProcessing(true);
    setError("");
    let bitmap: ImageBitmap | undefined;
    try {
      bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
      let width = Math.max(1, Math.round(bitmap.width * scale));
      let height = Math.max(1, Math.round(bitmap.height * scale));

      while (Math.max(width, height) >= 64) {
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Image processing is unavailable.");
        context.drawImage(bitmap, 0, 0, width, height);

        for (const quality of [0.85, 0.7, 0.55, 0.4]) {
          const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, "image/webp", quality),
          );
          if (blob && blob.size <= MAX_STORED_LOGO_BYTES) {
            const reader = new FileReader();
            const dataUrl = await new Promise<string>((resolve, reject) => {
              reader.onload = () =>
                typeof reader.result === "string"
                  ? resolve(reader.result)
                  : reject(new Error("Could not read the optimized image."));
              reader.onerror = () => reject(new Error("Could not read the optimized image."));
              reader.readAsDataURL(blob);
            });
            setLogoDataUrl(dataUrl);
            setLogoName(file.name);
            return;
          }
        }
        width = Math.max(1, Math.floor(width * 0.75));
        height = Math.max(1, Math.floor(height * 0.75));
      }
      throw new Error("This logo could not be optimized to fit the demo store.");
    } catch {
      setError("We couldn't process this logo. Try a PNG, JPG or WEBP image under 10 MB.");
      input.value = "";
    } finally {
      bitmap?.close();
      setLogoProcessing(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const pieces =
      customizationType === "single"
        ? 1
        : Math.min(1000, Math.max(0, Number(form.get("quantity")) || 0));
    const displayName = customizationType === "single" ? playerName.trim() : teamName.trim();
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
        primaryColor,
        secondaryColor,
        ...(logoDataUrl ? { logoDataUrl } : {}),
        logoPlacement,
        members: Array.from({ length: pieces }, (_, index) => ({
          id: `member-${index + 1}`,
          name: customizationType === "single" ? displayName : `Player ${index + 1}`,
          number: customizationType === "single" ? jerseyNumber.trim() : String(index + 1),
          size: "M",
          color: primaryColor,
        })),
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
      <section className="bg-charcoal py-12 text-white">
        <div className="container-page">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-primary">
            Made for every team
          </p>
          <h1 className="mt-3 font-display text-4xl font-extrabold sm:text-5xl">
            Design custom teamwear
          </h1>
          <p className="mt-3 max-w-2xl text-white/75">
            Customize a full team kit or create a single personalized jersey. Preview your design
            before sending your request.
          </p>
        </div>
      </section>
      <section className="container-page py-10">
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
                  <label className="label-text">
                    Number of players
                    <input
                      name="quantity"
                      type="number"
                      min="0"
                      max="1000"
                      value={quantity}
                      onChange={(event) => setQuantity(event.target.value)}
                      onBlur={() =>
                        setQuantity(String(Math.min(1000, Math.max(0, Number(quantity) || 0))))
                      }
                      required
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
              <label className="label-text">
                Players (minimum 20)
                <input
                  name="quantity"
                  type="number"
                  min="20"
                  max="1000"
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  onBlur={() =>
                    setQuantity(String(Math.min(1000, Math.max(20, Number(quantity) || 20))))
                  }
                  required
                  className="field mt-2"
                />
              </label>
              <ColorPicker label="Primary colour" value={primaryColor} onChange={setPrimaryColor} />
              <ColorPicker
                label="Secondary colour"
                value={secondaryColor}
                onChange={setSecondaryColor}
              />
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
                    onChange={uploadLogo}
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
              <Button type="submit" className="sm:col-span-2" disabled={logoProcessing}>
                Submit {customizationType === "team" ? "team" : "single jersey"} request · ₹
                {(
                  (customizationType === "single"
                    ? 1
                    : Math.min(1000, Math.max(0, Number(quantity) || 0))) * 899
                ).toLocaleString("en-IN")}{" "}
                est.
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
                  jerseyNumber={customizationType === "single" ? jerseyNumber : "10"}
                  jerseyType={jerseyType}
                  primaryColor={primaryColor}
                  secondaryColor={secondaryColor}
                  {...(logoDataUrl ? { logoDataUrl } : {})}
                  logoPlacement={logoPlacement}
                />
                <JerseyMockup
                  side="Back"
                  displayName={customizationType === "single" ? playerName : teamName}
                  jerseyNumber={customizationType === "single" ? jerseyNumber : "10"}
                  jerseyType={jerseyType}
                  primaryColor={primaryColor}
                  secondaryColor={secondaryColor}
                  {...(logoDataUrl ? { logoDataUrl } : {})}
                  logoPlacement={logoPlacement}
                />
              </div>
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
                  <DesignDetail
                    label="Players"
                    value={`${Math.min(1000, Math.max(0, Number(quantity) || 0))}`}
                  />
                ) : (
                  <DesignDetail label="Jersey number" value={jerseyNumber || "—"} />
                )}
                <DesignDetail label="Logo" value={logoName || "Not uploaded"} />
                <DesignDetail label="Placement" value={logoPlacement} />
              </dl>
              {designNotes.trim() && (
                <p className="mt-3 rounded-md bg-background p-3 text-xs">
                  <strong>Design notes:</strong> {designNotes}
                </p>
              )}
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="flex items-center gap-2">
                  <i
                    className="h-4 w-4 rounded-full border"
                    style={{ backgroundColor: primaryColor }}
                  />
                  Primary
                </span>
                <span className="flex items-center gap-2">
                  <i
                    className="h-4 w-4 rounded-full border"
                    style={{ backgroundColor: secondaryColor }}
                  />
                  Secondary
                </span>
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
  logoPlacement,
}: {
  side: "Front" | "Back";
  displayName: string;
  jerseyNumber: string;
  jerseyType: string;
  primaryColor: string;
  secondaryColor: string;
  logoDataUrl?: string;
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

function ColorPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset className="label-text">
      <legend>{label}</legend>
      <div className="mt-2 flex items-center gap-3">
        <input
          aria-label={label}
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 w-14 cursor-pointer rounded border border-border bg-background p-1"
        />
        <code className="text-xs uppercase">{value}</code>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {PRESET_COLORS.map((color) => (
          <button
            key={color.hex}
            type="button"
            aria-label={`${label}: ${color.name}`}
            title={color.name}
            onClick={() => onChange(color.hex)}
            className={`h-6 w-6 rounded-full border ${value === color.hex ? "ring-2 ring-primary ring-offset-2" : ""}`}
            style={{ backgroundColor: color.hex }}
          />
        ))}
      </div>
    </fieldset>
  );
}

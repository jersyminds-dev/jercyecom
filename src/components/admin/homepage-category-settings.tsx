"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getActiveCategories, sortByDisplayOrder } from "@/lib/category-helpers";
import { optimizeImageForStorage } from "@/lib/image-optimization";
import { saveCategory, updateSettings, useStore } from "@/lib/store";

const MAX_CATEGORY_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024;
const CATEGORY_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

export function HomepageCategorySettings() {
  const { categories, settings } = useStore();
  const activeCategories = getActiveCategories(categories);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[] | null>(null);
  const [uploadingCategoryId, setUploadingCategoryId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [imageError, setImageError] = useState("");

  useEffect(() => {
    setSelectedCategoryIds(null);
  }, [settings.homeCategoryIds]);

  const selectedIds =
    selectedCategoryIds ??
    settings.homeCategoryIds ??
    activeCategories.map((category) => category.id);

  function submitSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    updateSettings({
      homeCategoryTitle: String(form.get("homeCategoryTitle")).trim(),
      homeCategorySubtitle: String(form.get("homeCategorySubtitle")).trim(),
      homeCategoryIds: form.getAll("homeCategoryIds").map(String),
    });
    setNotice("Shop by Category settings saved.");
    setImageError("");
  }

  async function uploadCategoryImage(
    categoryId: string,
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setImageError("");
    setNotice("");
    setUploadingCategoryId(categoryId);
    try {
      if (!CATEGORY_IMAGE_TYPES.includes(file.type)) {
        throw new Error("Choose a PNG, JPG, or WEBP category image.");
      }
      if (file.size > MAX_CATEGORY_IMAGE_UPLOAD_BYTES) {
        throw new Error("The category image must be 10 MB or smaller.");
      }

      const category = categories.find((item) => item.id === categoryId);
      if (!category) throw new Error("This category is no longer available.");
      await saveCategory({
        ...category,
        image: await optimizeImageForStorage(file),
      });
      setNotice(`${category.name} image updated.`);
    } catch (error) {
      setImageError(
        error instanceof Error ? error.message : "The category image could not be uploaded.",
      );
    } finally {
      setUploadingCategoryId(null);
      input.value = "";
    }
  }

  return (
    <div className="mt-6 grid max-w-5xl gap-6">
      <form
        onSubmit={submitSettings}
        className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2"
      >
        <div className="sm:col-span-2">
          <h2 className="font-display text-2xl font-bold">Shop by Category</h2>
          <p className="mt-1 text-sm text-slate-600">
            Manage the homepage section text and choose which active categories appear.
            Deselect all categories to hide the section.
          </p>
        </div>
        <label className="label-text">
          Section heading
          <input
            name="homeCategoryTitle"
            required
            defaultValue={settings.homeCategoryTitle}
            className="field mt-1"
          />
        </label>
        <label className="label-text">
          Section subtitle
          <textarea
            name="homeCategorySubtitle"
            required
            defaultValue={settings.homeCategorySubtitle}
            className="field mt-1"
          />
        </label>
        <fieldset className="sm:col-span-2">
          <legend className="label-text">Visible categories</legend>
          {activeCategories.length ? (
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {activeCategories.map((category) => (
                <label
                  key={category.id}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium"
                >
                  <input
                    type="checkbox"
                    name="homeCategoryIds"
                    value={category.id}
                    checked={selectedIds.includes(category.id)}
                    onChange={(event) => {
                      setSelectedCategoryIds(
                        event.currentTarget.checked
                          ? [...selectedIds, category.id]
                          : selectedIds.filter((id) => id !== category.id),
                      );
                    }}
                    className="h-4 w-4 accent-primary"
                  />
                  {category.name}
                </label>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-slate-500">
              No active categories yet. Add or activate categories in Categories.
            </p>
          )}
        </fieldset>
        <Button className="sm:col-span-2">Save section settings</Button>
      </form>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="font-display text-xl font-bold">Category images</h2>
          <p className="mt-1 text-sm text-slate-600">
            Upload or replace the image used on each category card. Images save when uploaded.
          </p>
        </div>
        {notice && (
          <p role="status" className="mt-3 text-sm text-emerald-700">
            {notice}
          </p>
        )}
        {imageError && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {imageError}
          </p>
        )}
        {categories.length ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sortByDisplayOrder(categories).map((category) => (
              <article
                key={category.id}
                className="overflow-hidden rounded-xl border border-slate-200"
              >
                {category.image ? (
                  <img
                    src={category.image}
                    alt={category.name}
                    className="aspect-[4/3] w-full bg-slate-100 object-cover"
                  />
                ) : (
                  <div className="grid aspect-[4/3] w-full place-items-center bg-slate-100 text-slate-400">
                    <ImagePlus className="h-8 w-8" aria-hidden="true" />
                    <span className="sr-only">No image uploaded</span>
                  </div>
                )}
                <div className="grid gap-3 p-3">
                  <div>
                    <h3 className="font-semibold">{category.name}</h3>
                    <p className="text-xs text-slate-500">
                      {category.isActive === false ? "Inactive" : "Active"}
                    </p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-within:ring-2 focus-within:ring-primary">
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    {uploadingCategoryId === category.id ? "Uploading..." : "Upload image"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      aria-label={`Upload image for ${category.name}`}
                      className="sr-only"
                      disabled={uploadingCategoryId !== null}
                      onChange={(event) => void uploadCategoryImage(category.id, event)}
                    />
                  </label>
                  <p className="text-xs text-slate-500">PNG, JPG, or WEBP · up to 10 MB</p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">
            Create a category first to add its homepage image.
          </p>
        )}
      </section>
    </div>
  );
}

// ============================================================================
// src/app/pages/admin/AdminProductFormPage.tsx
//
// One form, two jobs: this page is used both for "Add Product"
// (route: /admin/products/new) and "Edit Product"
// (route: /admin/products/:id/edit). When an :id is present in the URL, we
// fetch that product and pre-fill every field; otherwise we start blank.
// ============================================================================

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { ArrowLeft, ImagePlus, Plus, X } from "lucide-react";
import { api, ApiError } from "../../../lib/api";
import type { Product } from "../../../lib/types";
import { ImageWithFallback } from "../../components/figma/ImageWithFallback";

const TAG_OPTIONS = ["", "New", "Bestseller", "Pre-Order", "Exclusive"];

interface SpecRow {
  id: string;
  key: string;
  value: string;
}

function newId() {
  return Math.random().toString(36).slice(2);
}

export function AdminProductFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(isEditing);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [categories, setCategories] = useState<string[]>([]);

  // --- Scalar fields ---
  const [name, setName] = useState("");
  const [series, setSeries] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [tag, setTag] = useState("");
  const [stock, setStock] = useState("");
  const [rating, setRating] = useState("0");
  const [reviewCount, setReviewCount] = useState("0");
  const [description, setDescription] = useState("");

  // --- List fields ---
  const [images, setImages] = useState<string[]>([]);
  const [imageInput, setImageInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [scaleOptions, setScaleOptions] = useState<string[]>([]);
  const [scaleInput, setScaleInput] = useState("");
  const [specs, setSpecs] = useState<SpecRow[]>([{ id: newId(), key: "", value: "" }]);

  useEffect(() => {
    api
      .get<{ categories: string[] }>("/products/categories")
      .then((data) => setCategories(data.categories))
      .catch(() => {
        /* not critical - the category field still works as free text */
      });
  }, []);

  useEffect(() => {
    if (!id) return;
    api
      .get<{ product: Product }>(`/products/${id}`)
      .then((data) => {
        const p = data.product;
        setName(p.name);
        setSeries(p.series);
        setCategory(p.category);
        setPrice(String(p.price));
        setOriginalPrice(p.originalPrice != null ? String(p.originalPrice) : "");
        setTag(p.tag || "");
        setStock(String(p.stock));
        setRating(String(p.rating));
        setReviewCount(String(p.reviewCount));
        setDescription(p.description);
        setImages(p.images);
        setTags(p.tags);
        setScaleOptions(p.scaleOptions);
        const specEntries = Object.entries(p.specs || {});
        setSpecs(
          specEntries.length > 0
            ? specEntries.map(([key, value]) => ({ id: newId(), key, value: String(value) }))
            : [{ id: newId(), key: "", value: "" }]
        );
      })
      .catch(() => toast.error("Could not load that product."))
      .finally(() => setIsLoading(false));
  }, [id]);

  function addImage() {
    const url = imageInput.trim();
    if (!url) return;
    setImages((prev) => [...prev, url]);
    setImageInput("");
  }

  function removeImage(index: number) {
    setImages((prev) => prev.filter((_, i) => i !== index));
  }

  function addChip(value: string, list: string[], setList: (v: string[]) => void, clear: () => void) {
    const v = value.trim();
    if (!v || list.some((existing) => existing.toLowerCase() === v.toLowerCase())) {
      clear();
      return;
    }
    setList([...list, v]);
    clear();
  }

  function updateSpecRow(rowId: string, field: "key" | "value", value: string) {
    setSpecs((prev) => prev.map((row) => (row.id === rowId ? { ...row, [field]: value } : row)));
  }

  function removeSpecRow(rowId: string) {
    setSpecs((prev) => prev.filter((row) => row.id !== rowId));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrors({});
    setIsSaving(true);

    const specsObject = specs.reduce<Record<string, string>>((acc, row) => {
      if (row.key.trim()) acc[row.key.trim()] = row.value.trim();
      return acc;
    }, {});

    const payload = {
      name,
      series,
      category,
      price,
      originalPrice: originalPrice || undefined,
      tag: tag || undefined,
      stock,
      rating,
      reviewCount,
      description,
      images,
      tags,
      scaleOptions,
      specs: specsObject,
    };

    try {
      if (isEditing) {
        await api.put(`/products/${id}`, payload);
        toast.success("Product updated.");
      } else {
        await api.post("/products", payload);
        toast.success("Product created.");
      }
      navigate("/admin");
    } catch (err) {
      if (err instanceof ApiError && err.details) {
        setErrors(err.details);
        toast.error(err.message);
      } else {
        toast.error(err instanceof ApiError ? err.message : "Could not save product. Please try again.");
      }
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="bg-[#0B0C10] min-h-screen px-6 py-10">
        <p className="text-[#C5C6C7] text-center">Loading product...</p>
      </div>
    );
  }

  return (
    <div className="bg-[#0B0C10] min-h-screen px-6 py-10">
      <div className="max-w-[900px] mx-auto">
        <Link to="/admin" className="inline-flex items-center gap-2 text-[#C5C6C7] hover:text-white mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to dashboard
        </Link>

        <h1 className="text-3xl font-bold text-white mb-8">{isEditing ? "Edit Product" : "Add Product"}</h1>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic info */}
          <Section title="Basic Information">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Product Name" error={errors.name}>
                <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} required />
              </Field>
              <Field label="Anime / Series" error={errors.series}>
                <input value={series} onChange={(e) => setSeries(e.target.value)} className={inputClass} required />
              </Field>
              <Field label="Category" error={errors.category}>
                <input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={inputClass}
                  list="category-options"
                  required
                />
                <datalist id="category-options">
                  {categories.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </Field>
              <Field label="Badge / Tag" error={errors.tag}>
                <select value={tag} onChange={(e) => setTag(e.target.value)} className={inputClass}>
                  {TAG_OPTIONS.map((opt) => (
                    <option key={opt || "none"} value={opt}>
                      {opt || "None"}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </Section>

          {/* Pricing & stock */}
          <Section title="Pricing & Stock">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Price (USD)" error={errors.price}>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className={inputClass}
                  required
                />
              </Field>
              <Field label="Original Price (optional, for showing a discount)" error={errors.originalPrice}>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="Stock (units available)" error={errors.stock}>
                <input
                  type="number"
                  step="1"
                  min="0"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className={inputClass}
                  required
                />
              </Field>
              <Field label="Rating (0-5)" error={errors.rating}>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="5"
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="Review Count" error={errors.reviewCount}>
                <input
                  type="number"
                  step="1"
                  min="0"
                  value={reviewCount}
                  onChange={(e) => setReviewCount(e.target.value)}
                  className={inputClass}
                />
              </Field>
            </div>
          </Section>

          {/* Description */}
          <Section title="Description">
            <Field label="Product Description" error={errors.description}>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={5}
                className={inputClass}
                required
              />
            </Field>
          </Section>

          {/* Images */}
          <Section title="Images">
            <div className="flex gap-2 mb-4">
              <input
                value={imageInput}
                onChange={(e) => setImageInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addImage();
                  }
                }}
                placeholder="https://example.com/image.jpg"
                className={inputClass}
              />
              <button
                type="button"
                onClick={addImage}
                className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-4 rounded-lg transition-colors shrink-0"
              >
                <ImagePlus className="w-4 h-4" /> Add
              </button>
            </div>
            {errors.images && <p className="text-red-400 text-sm mb-3">{errors.images}</p>}
            {images.length > 0 ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {images.map((url, index) => (
                  <div key={`${url}-${index}`} className="relative group">
                    <ImageWithFallback
                      src={url}
                      alt={`Product image ${index + 1}`}
                      className="w-full h-28 object-cover rounded-lg border border-white/10"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      className="absolute top-1 right-1 bg-black/70 hover:bg-red-500 text-white rounded-full p-1 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    {index === 0 && (
                      <span className="absolute bottom-1 left-1 bg-[#FF6B35] text-white text-[10px] font-semibold px-1.5 py-0.5 rounded">
                        Main
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[#C5C6C7] text-sm">No images added yet. Paste an image URL above.</p>
            )}
          </Section>

          {/* Tags */}
          <Section title="Search Tags">
            <ChipInput
              value={tagInput}
              onChange={setTagInput}
              onAdd={() => addChip(tagInput, tags, setTags, () => setTagInput(""))}
              placeholder="e.g. figures, nendoroid... press Enter"
            />
            <ChipList items={tags} onRemove={(i) => setTags(tags.filter((_, idx) => idx !== i))} />
          </Section>

          {/* Scale / size options */}
          <Section title="Size / Scale Options">
            <ChipInput
              value={scaleInput}
              onChange={setScaleInput}
              onAdd={() => addChip(scaleInput, scaleOptions, setScaleOptions, () => setScaleInput(""))}
              placeholder="e.g. S, M, L or 1/7, 1/8... press Enter"
            />
            <ChipList
              items={scaleOptions}
              onRemove={(i) => setScaleOptions(scaleOptions.filter((_, idx) => idx !== i))}
            />
          </Section>

          {/* Specs */}
          <Section title="Specifications">
            <div className="space-y-3">
              {specs.map((row) => (
                <div key={row.id} className="flex gap-2">
                  <input
                    value={row.key}
                    onChange={(e) => updateSpecRow(row.id, "key", e.target.value)}
                    placeholder="e.g. Material"
                    className={inputClass}
                  />
                  <input
                    value={row.value}
                    onChange={(e) => updateSpecRow(row.id, "value", e.target.value)}
                    placeholder="e.g. PVC & ABS"
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => removeSpecRow(row.id)}
                    className="p-2.5 rounded-lg text-[#C5C6C7] hover:text-red-400 hover:bg-red-500/10 transition-colors shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setSpecs((prev) => [...prev, { id: newId(), key: "", value: "" }])}
                className="flex items-center gap-2 text-sm text-[#FF6B35] hover:text-[#ff8158] transition-colors"
              >
                <Plus className="w-4 h-4" /> Add spec
              </button>
            </div>
          </Section>

          {/* Actions */}
          <div className="flex items-center gap-4 pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="bg-[#FF6B35] hover:bg-[#e85a28] text-white font-semibold px-6 py-3 rounded-lg transition-colors disabled:opacity-50"
            >
              {isSaving ? "Saving..." : isEditing ? "Save Changes" : "Create Product"}
            </button>
            <Link to="/admin" className="text-[#C5C6C7] hover:text-white transition-colors">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}

const inputClass =
  "w-full bg-[#1F2833] border border-white/10 rounded-lg py-2.5 px-4 text-white placeholder:text-[#6b7280] focus:outline-none focus:ring-2 focus:ring-[#FF6B35]";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="bg-[#1F2833]/40 border border-white/10 rounded-xl p-6">
      <h2 className="text-white font-semibold mb-4">{title}</h2>
      {children}
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm text-[#C5C6C7] mb-1.5">{label}</span>
      {children}
      {error && <span className="block text-red-400 text-xs mt-1">{error}</span>}
    </label>
  );
}

function ChipInput({
  value,
  onChange,
  onAdd,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  onAdd: () => void;
  placeholder: string;
}) {
  return (
    <div className="flex gap-2 mb-3">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onAdd();
          }
        }}
        placeholder={placeholder}
        className={inputClass}
      />
      <button
        type="button"
        onClick={onAdd}
        className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-4 rounded-lg transition-colors shrink-0"
      >
        <Plus className="w-4 h-4" /> Add
      </button>
    </div>
  );
}

function ChipList({ items, onRemove }: { items: string[]; onRemove: (index: number) => void }) {
  if (items.length === 0) return <p className="text-[#C5C6C7] text-sm">None added yet.</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item, index) => (
        <span
          key={`${item}-${index}`}
          className="flex items-center gap-1.5 bg-white/10 text-white text-sm px-3 py-1.5 rounded-full"
        >
          {item}
          <button type="button" onClick={() => onRemove(index)} className="text-[#C5C6C7] hover:text-red-400">
            <X className="w-3.5 h-3.5" />
          </button>
        </span>
      ))}
    </div>
  );
}

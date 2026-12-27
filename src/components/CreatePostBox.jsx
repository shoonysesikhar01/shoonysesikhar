import { useState } from "react";
import { supabase } from "../services/supabaseClient";

export default function CreatePostBox({ onPostCreated, defaultStatus = "published" }) {
  const [caption, setCaption] = useState("");
  const [category, setCategory] = useState("General");
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrorMsg("Sirf image file (JPG, PNG, WEBP) chunein.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("Photo ka size 5 MB se kam rakhein.");
      return;
    }

    setErrorMsg("");
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const clearImage = () => {
    setImageFile(null);
    setPreviewUrl("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!caption.trim() && !imageFile) {
      setErrorMsg("Kripya caption likhein ya photo add karein.");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Kripya pehle reporter/admin account se login karein.");
      }

      let imageUrl = null;
      let imagePath = null;

      if (imageFile) {
        const ext = imageFile.name.split(".").pop();
        const fileName = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("news-images")
          .upload(fileName, imageFile);

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from("news-images")
          .getPublicUrl(fileName);

        imageUrl = urlData.publicUrl;
        imagePath = fileName;
      }

      const { data: insertedPost, error: insertError } = await supabase
        .from("posts")
        .insert([
          {
            caption: caption.trim(),
            category,
            image_url: imageUrl,
            image_path: imagePath,
            author_id: user.id,
            status: defaultStatus,
          },
        ])
        .select()
        .single();

      if (insertError) throw insertError;

      onPostCreated?.(insertedPost);

      setCaption("");
      setCategory("General");
      clearImage();
    } catch (err) {
      setErrorMsg(err.message || "Post publish karte waqt dikkat aayi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-gray-900">Add a Post</h2>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-lg border border-gray-300 px-2.5 py-1 text-sm text-gray-700"
        >
          <option value="General">General</option>
          <option value="Local">Local</option>
          <option value="Politics">Politics</option>
          <option value="Sports">Sports</option>
        </select>
      </div>

      <textarea
        rows={3}
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        placeholder="Kya news hai? Caption ya headline likhein..."
        className="w-full rounded-lg border border-gray-300 p-3 text-sm text-gray-800 focus:border-blue-500 focus:outline-none"
      />

      {previewUrl && (
        <div className="space-y-2">
          <img
            src={previewUrl}
            alt="Preview"
            className="max-h-72 w-full rounded-lg object-cover"
          />
          <button
            type="button"
            onClick={clearImage}
            className="rounded-md bg-red-50 px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-100"
          >
            Remove Photo
          </button>
        </div>
      )}

      {errorMsg && <p className="text-xs font-medium text-red-600">{errorMsg}</p>}

      <div className="flex items-center justify-between border-t pt-3">
        <label className="cursor-pointer rounded-lg bg-gray-100 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200">
          Add Photo
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Posting..." : "Publish"}
        </button>
      </div>
    </form>
  );
}
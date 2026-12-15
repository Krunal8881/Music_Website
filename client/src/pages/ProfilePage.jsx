import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { USER_ROLES } from "../utils/roles.js";
import { FormError } from "../components/AuthForm.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import getMediaUrl from "../utils/mediaUrl.js";

export default function ProfilePage() {
  const { user, logout, updateProfile, uploadProfilePhoto } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [photoLoadFailed, setPhotoLoadFailed] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  useEffect(
    () => () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    },
    [photoPreview],
  );

  async function handleSave(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setIsSaving(true);
    const formData = new FormData(event.currentTarget);

    try {
      await updateProfile({
        name: formData.get("name"),
        bio: formData.get("bio"),
        role: formData.get("role"),
        skills: formData.get("skills"),
        genres: formData.get("genres"),
        location: formData.get("location"),
      });
      setSuccess("Your profile is up to date.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update your profile.");
    } finally {
      setIsSaving(false);
    }
  }

  function handlePhotoChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");
    setSuccess("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setPhotoFile(null);
      setPhotoPreview("");
      setError("Choose a JPG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoFile(null);
      setPhotoPreview("");
      setError("Profile photo must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    setPhotoFile(file);
    setPhotoLoadFailed(false);
    setPhotoPreview(URL.createObjectURL(file));
    event.target.value = "";
  }

  async function handlePhotoUpload() {
    if (!photoFile) return;
    setError("");
    setSuccess("");
    setIsUploadingPhoto(true);
    try {
      await uploadProfilePhoto(photoFile);
      setPhotoFile(null);
      setPhotoPreview("");
      setSuccess("Your profile photo is updated.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to upload your profile photo.");
    } finally {
      setIsUploadingPhoto(false);
    }
  }

  async function handleLogout() {
    setError("");
    try {
      await logout();
      navigate("/", { replace: true });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Unable to log out. Please try again.",
      );
    }
  }

  return (
    <main className="min-h-screen bg-[#080d2a] px-4 py-6 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <section className="overflow-hidden border border-[#7aa5ff]/15 bg-[#11183b]">
          <div className="relative px-6 py-10 sm:px-10 lg:flex lg:min-h-52 lg:items-end lg:justify-between lg:px-12">
            <div className="absolute inset-0 overflow-hidden">
              <div className="profile-orbit absolute right-[-4%] top-[-180%] h-[480px] w-[480px] rounded-full border-[70px] border-[#7aa5ff]/10" />
              <div className="profile-orbit absolute right-[18%] bottom-[-90%] h-80 w-80 rounded-full border-[55px] border-[#ff6548]/10" />
            </div>
            <div className="relative">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-[#ff6548]">Musician profile</p>
              <h1 className="mt-3 text-4xl font-black uppercase leading-[0.92] tracking-[-0.055em] sm:text-6xl">Tell them what<br />you make.</h1>
            </div>
            <div className="relative mt-8 flex items-center gap-4 lg:mt-0">
              <div className="profile-avatar grid size-20 shrink-0 place-items-center overflow-hidden rounded-full bg-[#ff6548] text-2xl font-black text-[#080d2a] sm:size-24">
                {photoPreview || (user.photoUrl && !photoLoadFailed) ? (
                  <img className="size-full object-cover" src={getMediaUrl(photoPreview || user.photoUrl)} alt="Your profile" onError={() => setPhotoLoadFailed(true)} />
                ) : (
                  user.name?.slice(0, 1).toUpperCase() || "M"
                )}
              </div>
              <div>
                <p className="text-lg font-black">{user.name}</p>
                <p className="mt-1 text-xs font-bold uppercase tracking-[0.14em] text-[#7aa5ff]">{user.role}</p>
                <label className="profile-photo-picker mt-3 inline-flex cursor-pointer items-center border border-[#7aa5ff]/30 px-3 py-2 text-xs font-bold text-[#7aa5ff] transition hover:border-[#ff6548] hover:text-[#ff6548]">
                  Choose photo
                  <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} />
                </label>
                {photoFile && (
                  <button
                    className="ml-2 bg-[#ff6548] px-3 py-2 text-xs font-black text-[#080d2a] transition hover:bg-white disabled:opacity-60"
                    disabled={isUploadingPhoto}
                    onClick={handlePhotoUpload}
                    type="button"
                  >
                    {isUploadingPhoto ? "Uploading…" : "Upload photo"}
                  </button>
                )}
                <p className="mt-2 text-[11px] text-white/55">JPG, PNG, or WebP · up to 5 MB</p>
                {photoLoadFailed && !photoPreview && (
                  <p className="mt-2 text-xs text-red-200" role="alert">
                    The saved photo could not be loaded. Please choose and upload it again.
                  </p>
                )}
              </div>
            </div>
          </div>

          <form className="grid gap-0 border-t border-[#7aa5ff]/15 lg:grid-cols-[1fr_1fr]" onSubmit={handleSave}>
            <div className="border-b border-[#7aa5ff]/15 p-6 sm:p-8 lg:border-b-0 lg:border-r">
              <p className="mb-6 text-xs font-black uppercase tracking-[0.18em] text-[#7aa5ff]">Identity</p>
              <div className="space-y-5">
            <label className="block space-y-2 text-sm font-medium text-white/75">
              Name
              <input className="w-full border border-[#7aa5ff]/20 bg-[#080d2a] px-4 py-3.5 text-white outline-none focus:border-[#7aa5ff]" name="name" defaultValue={user.name} minLength={2} maxLength={80} required />
            </label>
            <label className="block space-y-2 text-sm font-medium text-white/75">
              Short bio
              <textarea className="w-full border border-[#7aa5ff]/20 bg-[#080d2a] px-4 py-3.5 text-white outline-none focus:border-[#7aa5ff]" name="bio" defaultValue={user.bio} maxLength={1000} rows={5} />
            </label>
              </div>
            </div>

            <div className="p-6 sm:p-8">
              <p className="mb-6 text-xs font-black uppercase tracking-[0.18em] text-[#ff6548]">Your sound</p>
              <div className="grid gap-5 sm:grid-cols-2">
              <label className="block space-y-2 text-sm font-medium text-white/75">
                Role
                <select className="w-full border border-[#7aa5ff]/20 bg-[#080d2a] px-4 py-3.5 text-white outline-none focus:border-[#7aa5ff]" name="role" defaultValue={user.role}>
                  {USER_ROLES.map((role) => <option key={role} value={role}>{role[0].toUpperCase() + role.slice(1)}</option>)}
                </select>
              </label>
              <label className="block space-y-2 text-sm font-medium text-white/75">
                Location
                <input className="w-full border border-[#7aa5ff]/20 bg-[#080d2a] px-4 py-3.5 text-white outline-none focus:border-[#7aa5ff]" name="location" defaultValue={user.location} maxLength={120} placeholder="City, country" />
              </label>
              </div>
              <div className="mt-5 space-y-5">
                <label className="block space-y-2 text-sm font-medium text-white/75">
                  Skills <span className="text-white/35">(comma separated)</span>
                  <input className="w-full border border-[#7aa5ff]/20 bg-[#080d2a] px-4 py-3.5 text-white outline-none focus:border-[#7aa5ff]" name="skills" defaultValue={user.skills.join(", ")} placeholder="fingerstyle guitar, arranging" />
                </label>
                <label className="block space-y-2 text-sm font-medium text-white/75">
                  Genres <span className="text-white/35">(comma separated)</span>
                  <input className="w-full border border-[#7aa5ff]/20 bg-[#080d2a] px-4 py-3.5 text-white outline-none focus:border-[#7aa5ff]" name="genres" defaultValue={user.genres.join(", ")} placeholder="indie folk, dream pop" />
                </label>
              </div>
              {error && <div className="mt-5"><FormError>{error}</FormError></div>}
              {success && <p className="mt-5 text-sm font-bold text-[#7aa5ff]" role="status">{success}</p>}
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button className="bg-[#ff6548] px-7 py-3.5 text-sm font-black text-[#080d2a] transition hover:bg-white disabled:opacity-60" disabled={isSaving}>
                  {isSaving ? "Saving profile…" : "Save profile"}
                </button>
                <button className="border border-white/20 px-7 py-3.5 text-sm font-bold text-white/70 transition hover:border-[#7aa5ff] hover:text-[#7aa5ff]" onClick={handleLogout} type="button">
                  Log out
                </button>
              </div>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}

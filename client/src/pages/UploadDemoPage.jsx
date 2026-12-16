import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, AudioLines, X } from "lucide-react";
import { FormError } from "../components/AuthForm.jsx";
import api from "../services/api.js";

export default function UploadDemoPage({ modal = false }) {
  const navigate = useNavigate();
  const dialogRef = useRef(null);
  const [error, setError] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (!modal) return undefined;
    const dialog = dialogRef.current;
    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (dialog && !dialog.open) dialog.showModal();
    dialog?.querySelector('[name="title"]')?.focus();
    return () => {
      if (dialog?.open) dialog.close();
      document.body.style.overflow = previousBodyOverflow;
    };
  }, [modal]);

  function closeModal() {
    navigate(-1);
  }

  function handleDialogCancel(event) {
    event.preventDefault();
    closeModal();
  }

  function handleDialogKeyDown(event) {
    if (event.key === "Escape") closeModal();
  }

  function handleDialogClick(event) {
    if (event.target === event.currentTarget) closeModal();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setIsUploading(true);

    const form = event.currentTarget;
    const file = form.elements.audio.files[0];
    if (!file) {
      setError("Choose an MP3 or WAV audio file.");
      setIsUploading(false);
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setError("Audio file must be 20 MB or smaller.");
      setIsUploading(false);
      return;
    }

    const formData = new FormData();
    formData.append("title", form.elements.title.value);
    formData.append("description", form.elements.description.value);
    formData.append("genres", form.elements.genres.value);
    formData.append("audio", file);

    try {
      await api.post("/demos", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      navigate("/my-demos", { replace: true });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to upload your demo.");
    } finally {
      setIsUploading(false);
    }
  }

  const page = (
    <main className={`upload-demo-page min-h-screen bg-ink px-5 py-8 text-white sm:px-8${modal ? " upload-demo-modal-content" : ""}`}>
      <div className={`upload-demo-shell mx-auto max-w-2xl${modal ? " upload-demo-modal-shell" : ""}`}>
        {!modal && (
          <header className="flex items-center justify-between border-b border-white/10 pb-6">
            <Link className="font-semibold text-lime" to="/">Sound Stage</Link>
            <div className="flex items-center gap-4">
              <Link className="text-sm text-white/55 hover:text-white" to="/my-demos">My demos</Link>
              <Link className="text-sm text-white/55 hover:text-white" to="/demos">Explore demos</Link>
            </div>
          </header>
        )}
        <section className="upload-demo-section py-10 sm:py-14">
          <p className="upload-demo-eyebrow"><AudioLines aria-hidden="true" size={15} />Put it out there</p>
          <h1 className="upload-demo-title mt-3 text-4xl font-semibold tracking-tight" id="upload-demo-title">Share a demo.</h1>
          <p className="upload-demo-description mt-3 text-sm leading-6 text-white/50">It doesn't have to be finished. Give people a feel for the sound and tell them what you're looking for.</p>

          <form className="upload-demo-form mt-8 space-y-5 rounded-2xl border border-white/10 bg-panel p-6 sm:p-8" onSubmit={handleSubmit}>
            <div className="upload-demo-form-heading">
              <span className="upload-demo-form-icon"><AudioLines aria-hidden="true" size={20} /></span>
              <div>
                <h2>Track details</h2>
                <p>A little context helps other musicians connect with your sound.</p>
              </div>
            </div>
            <label className="upload-demo-field upload-demo-title-field block space-y-2 text-sm font-medium text-white/75">
              <span className="upload-demo-label">Demo title</span>
              <input autoFocus={modal} className="upload-demo-control w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-white outline-none focus:border-lime/60" name="title" minLength={2} maxLength={120} required />
            </label>
            <label className="upload-demo-field upload-demo-description-field block space-y-2 text-sm font-medium text-white/75">
              <span className="upload-demo-label">Description</span>
              <textarea className="upload-demo-control w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-white outline-none focus:border-lime/60" name="description" maxLength={2000} rows={4} placeholder="What are you working on? Who would you love to collaborate with?" />
            </label>
            <label className="upload-demo-field upload-demo-genre-field block space-y-2 text-sm font-medium text-white/75">
              <span className="upload-demo-label">Genres <span>(comma separated)</span></span>
              <input className="upload-demo-control w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-white outline-none focus:border-lime/60" name="genres" placeholder="indie folk, dream pop" />
            </label>
            <label className="upload-demo-field upload-demo-audio-field block space-y-2 text-sm font-medium text-white/75">
              <span className="upload-demo-label">Audio file <span>(MP3 or WAV, max 20 MB)</span></span>
              <input className="upload-demo-file block w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-sm text-white/65" name="audio" type="file" accept=".mp3,.wav,audio/mpeg,audio/wav" required />
            </label>
            {error && <FormError>{error}</FormError>}
            <button className="upload-demo-submit rounded-full bg-lime px-6 py-3 text-sm font-bold text-ink transition hover:bg-[#e5ff9a] disabled:cursor-not-allowed disabled:opacity-60" disabled={isUploading}>
              {isUploading ? "Uploading demo…" : <>Share demo <ArrowUpRight aria-hidden="true" size={16} /></>}
            </button>
          </form>
        </section>
      </div>
    </main>
  );

  if (!modal) return page;

  return (
    <dialog
      aria-labelledby="upload-demo-title"
      className="upload-demo-dialog"
      onCancel={handleDialogCancel}
      onClick={handleDialogClick}
      onKeyDown={handleDialogKeyDown}
      ref={dialogRef}
    >
      <button aria-label="Close share demo dialog" className="upload-demo-modal-close" onClick={closeModal} type="button">
        <X aria-hidden="true" size={19} />
      </button>
      {page}
    </dialog>
  );
}

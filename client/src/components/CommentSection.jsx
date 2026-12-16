import { useEffect, useState } from "react";
import { AuthLink } from "./AuthForm.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../services/api.js";

export default function CommentSection({ demoId }) {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [comments, setComments] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError("");

    api
      .get(`/demos/${demoId}/comments`, { params: { page, limit: 10 } })
      .then(({ data }) => {
        if (!active) return;
        setComments((current) =>
          page === 1 ? data.items : [...current, ...data.items],
        );
        setTotalPages(data.totalPages);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || "Unable to load comments.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [demoId, page]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    const form = event.currentTarget;
    const body = form.elements.body.value;

    try {
      const { data } = await api.post(`/demos/${demoId}/comments`, { body });
      setComments((current) => [data.comment, ...current]);
      form.reset();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to post your comment.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function deleteComment(commentId) {
    if (!window.confirm("Delete your comment?")) return;
    setError("");
    try {
      await api.delete(`/demos/${demoId}/comments/${commentId}`);
      setComments((current) => current.filter((comment) => comment._id !== commentId));
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to delete your comment.");
    }
  }

  return (
    <section className="demo-comments-section mt-12 border-t border-white/10 pt-8">
      <h2 className="text-2xl font-semibold tracking-tight">The conversation</h2>
      {user ? (
        <form className="mt-5" onSubmit={handleSubmit}>
          <label className="sr-only" htmlFor="demo-comment">Add a comment</label>
          <textarea id="demo-comment" className="w-full rounded-xl border border-white/10 bg-panel px-4 py-3 text-sm text-white outline-none focus:border-lime/50" name="body" rows={3} maxLength={1000} placeholder="Share a thought or offer a collaboration idea…" required />
          <button className="mt-3 rounded-full bg-lime px-5 py-2.5 text-sm font-bold text-ink disabled:opacity-50" disabled={isSubmitting}>
            {isSubmitting ? "Posting…" : "Post comment"}
          </button>
        </form>
      ) : !isAuthLoading ? (
        <p className="mt-4 text-sm text-white/50"><AuthLink className="text-lime hover:underline" to="/login">Log in</AuthLink> to join the conversation.</p>
      ) : null}
      {error && <p className="mt-4 rounded-lg border border-red-400/20 bg-red-400/10 px-3 py-2 text-sm text-red-200" role="alert">{error}</p>}

      <div className="mt-7 space-y-3">
        {comments.map((comment) => {
          const authorId = comment.author?._id || comment.author?.id;
          return (
            <article className="rounded-xl border border-white/10 bg-panel p-4" key={comment._id}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">{comment.author?.name || "Sound Stage musician"}</p>
                  <time className="mt-1 block text-xs text-white/40" dateTime={comment.createdAt}>{new Date(comment.createdAt).toLocaleDateString()}</time>
                </div>
                {user && authorId === user.id && (
                  <button className="text-xs text-red-300/70 hover:text-red-200" onClick={() => deleteComment(comment._id)}>Delete</button>
                )}
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-white/65">{comment.body}</p>
            </article>
          );
        })}
        {isLoading && <p className="py-4 text-center text-sm text-white/40">Loading comments…</p>}
        {!isLoading && comments.length === 0 && <p className="py-6 text-sm text-white/45">No comments yet. Start the conversation.</p>}
      </div>
      {page < totalPages && !isLoading && (
        <button className="mt-5 text-sm text-lime hover:underline" onClick={() => setPage((current) => current + 1)}>Load more comments</button>
      )}
    </section>
  );
}

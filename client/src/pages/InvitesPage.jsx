import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FormError } from "../components/AuthForm.jsx";
import api from "../services/api.js";

export default function InvitesPage() {
  const [invites, setInvites] = useState([]);
  const [scope, setScope] = useState("received");
  const [isLoading, setIsLoading] = useState(true);
  const [respondingId, setRespondingId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError("");
    api
      .get("/projects/invites", { params: { scope } })
      .then(({ data }) => {
        if (active) setInvites(data.invites);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "Unable to load invitations.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [scope]);

  async function respond(inviteId, status) {
    setError("");
    setRespondingId(inviteId);
    try {
      const { data } = await api.patch(`/projects/invites/${inviteId}`, { status });
      setInvites((current) => current.map((invite) => invite._id === inviteId ? data.invite : invite));
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to respond to this invitation.");
    } finally {
      setRespondingId("");
    }
  }

  return (
    <main className="min-h-screen bg-ink px-5 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="flex items-center justify-between border-b border-white/10 pb-6">
          <Link className="font-semibold text-lime" to="/">La Vida Music</Link>
          <nav className="flex gap-4 text-sm">
            <Link className="text-white/55 hover:text-white" to="/projects">Projects</Link>
            <Link className="text-white/55 hover:text-white" to="/my-projects">My projects</Link>
          </nav>
        </header>
        <section className="py-10">
          <p className="text-xs uppercase tracking-[0.2em] text-lime">A note from the studio</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">Project invites.</h1>
          <div className="mt-6 flex gap-2">
            <button className={`rounded-full px-4 py-2 text-sm ${scope === "received" ? "bg-lime font-semibold text-ink" : "border border-white/15 text-white/65"}`} onClick={() => setScope("received")}>Received</button>
            <button className={`rounded-full px-4 py-2 text-sm ${scope === "sent" ? "bg-lime font-semibold text-ink" : "border border-white/15 text-white/65"}`} onClick={() => setScope("sent")}>Sent</button>
          </div>
        </section>
        {error && <FormError>{error}</FormError>}
        {isLoading ? (
          <p className="py-16 text-center text-sm text-white/45">Loading invitations…</p>
        ) : invites.length ? (
          <div className="space-y-3">
            {invites.map((invite) => (
              <article className="rounded-2xl border border-white/10 bg-panel p-5 sm:flex sm:items-center sm:justify-between sm:gap-5" key={invite._id}>
                <div>
                  <p className="text-xs text-white/45">{scope === "received" ? `From ${invite.sender?.name || "a musician"}` : `To ${invite.recipient?.name || "a musician"}`}</p>
                  <Link className="mt-1 inline-block text-lg font-semibold hover:text-lime" to={`/projects/${invite.project?._id}`}>{invite.project?.title || "Project"}</Link>
                  <p className="mt-1 text-sm capitalize text-white/50">{invite.project?.type} · {invite.status}</p>
                  {invite.message && <p className="mt-3 max-w-xl text-sm leading-6 text-white/65">“{invite.message}”</p>}
                </div>
                {scope === "received" && invite.status === "pending" && (
                  <div className="mt-4 flex shrink-0 gap-2 sm:mt-0">
                    <button className="rounded-full bg-lime px-4 py-2 text-xs font-bold text-ink disabled:opacity-50" disabled={respondingId === invite._id} onClick={() => respond(invite._id, "accepted")}>{respondingId === invite._id ? "Saving…" : "Accept"}</button>
                    <button className="rounded-full border border-white/15 px-4 py-2 text-xs text-white/65 disabled:opacity-50" disabled={respondingId === invite._id} onClick={() => respond(invite._id, "rejected")}>Decline</button>
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-white/15 px-6 py-16 text-center text-white/50">{scope === "received" ? "No invitations have landed in your inbox." : "You haven't sent any invitations yet."}</p>
        )}
      </div>
    </main>
  );
}

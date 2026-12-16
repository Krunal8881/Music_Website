import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MailOpen } from "lucide-react";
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
    <main className="invites-page min-h-screen bg-ink px-5 py-8 text-white sm:px-8">
      <div className="invites-page-shell mx-auto max-w-6xl">
        <header className="flex items-center justify-between border-b border-white/10 pb-6">
          <Link className="font-semibold text-lime" to="/">Sound Stage</Link>
          <nav className="flex gap-4 text-sm">
            <Link className="text-white/55 hover:text-white" to="/projects">Projects</Link>
            <Link className="text-white/55 hover:text-white" to="/my-projects">My projects</Link>
          </nav>
        </header>
        <section className="invites-page-heading py-10 sm:py-14">
          <p className="invites-page-eyebrow">A note from the studio</p>
          <h1 className="invites-page-title mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Project <span>invites.</span></h1>
          <nav className="invite-scope-tabs mt-6" aria-label="Invitation type">
            <button className={`invite-scope-tab${scope === "received" ? " is-active" : ""}`} onClick={() => setScope("received")} type="button">Received</button>
            <button className={`invite-scope-tab${scope === "sent" ? " is-active" : ""}`} onClick={() => setScope("sent")} type="button">Sent</button>
          </nav>
        </section>
        {error && <FormError>{error}</FormError>}
        {isLoading ? (
          <p className="py-16 text-center text-sm text-white/45">Loading invitations…</p>
        ) : invites.length ? (
          <div className="invite-list">
            <div className="invite-list-summary">
              <span>{scope === "received" ? "Received invitations" : "Sent invitations"}</span>
              <span>{invites.length} {invites.length === 1 ? "invitation" : "invitations"} shown</span>
            </div>
            {invites.map((invite) => (
              <article className="invite-card" key={invite._id}>
                <div className="invite-card-content">
                  <p className="invite-card-eyebrow">{scope === "received" ? `From ${invite.sender?.name || "a musician"}` : `To ${invite.recipient?.name || "a musician"}`}</p>
                  <Link className="invite-card-project" to={`/projects/${invite.project?._id}`}>{invite.project?.title || "Project"}</Link>
                  <p className="invite-card-meta">
                    <span>{invite.project?.type}</span>
                    <span className="invite-card-status" data-status={invite.status}>{invite.status}</span>
                  </p>
                  {invite.message && <blockquote className="invite-card-message">“{invite.message}”</blockquote>}
                </div>
                {scope === "received" && invite.status === "pending" && (
                  <div className="invite-card-actions">
                    <button className="invite-accept-button" disabled={respondingId === invite._id} onClick={() => respond(invite._id, "accepted")} type="button">{respondingId === invite._id ? "Saving…" : "Accept"}</button>
                    <button className="invite-decline-button" disabled={respondingId === invite._id} onClick={() => respond(invite._id, "rejected")} type="button">Decline</button>
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="invite-empty">
            <span className="invite-empty-icon"><MailOpen aria-hidden="true" size={22} /></span>
            <p>{scope === "received" ? "No invitations have landed in your inbox." : "You haven't sent any invitations yet."}</p>
          </div>
        )}
      </div>
    </main>
  );
}

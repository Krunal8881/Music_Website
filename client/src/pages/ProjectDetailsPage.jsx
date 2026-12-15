import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { FormError } from "../components/AuthForm.jsx";
import api from "../services/api.js";
import getMediaUrl from "../utils/mediaUrl.js";

export default function ProjectDetailsPage() {
  const { projectId } = useParams();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [searchName, setSearchName] = useState("");
  const [message, setMessage] = useState("");
  const [candidates, setCandidates] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [invitingId, setInvitingId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    setError("");
    api
      .get(`/projects/${projectId}`)
      .then(({ data }) => {
        if (active) setProject(data.project);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "Unable to load this project.");
      });

    return () => {
      active = false;
    };
  }, [projectId]);

  const creatorId = project?.creator?._id || project?.creator?.id;
  const isCreator = user && creatorId === user.id;

  async function searchMusicians(event) {
    event.preventDefault();
    setError("");
    setIsSearching(true);
    try {
      const { data } = await api.get("/users/search", {
        params: { q: searchName.trim(), limit: 8 },
      });
      const memberIds = new Set(
        project.members.map((member) => member.user?._id || member.user?.id),
      );
      setCandidates(
        data.items.filter(
          (candidate) =>
            candidate.id !== user?.id && !memberIds.has(candidate.id),
        ),
      );
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to search musicians.");
    } finally {
      setIsSearching(false);
    }
  }

  async function inviteMusician(recipientId) {
    setError("");
    setNotice("");
    setInvitingId(recipientId);
    try {
      await api.post(`/projects/${projectId}/invites`, {
        recipientId,
        message,
      });
      setCandidates((current) => current.filter((candidate) => candidate.id !== recipientId));
      setNotice("Invitation sent.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to send the invitation.");
    } finally {
      setInvitingId("");
    }
  }

  return (
    <main className="project-details-page min-h-screen bg-ink px-5 py-8 text-white sm:px-8">
      <div className="project-details-shell mx-auto max-w-4xl">
        <header className="project-details-nav flex items-center justify-between border-b border-white/10 pb-6">
          <Link className="font-semibold text-lime" to="/">La Vida Music</Link>
          <nav className="flex gap-4 text-sm">
            <Link className="text-white/55 hover:text-white" to="/projects">Projects</Link>
            <Link className="text-white/55 hover:text-white" to="/invites">Invites</Link>
          </nav>
        </header>
        {error && <FormError><span>{error}</span></FormError>}
        {!project && !error ? (
          <p className="py-20 text-center text-sm text-white/45">Loading project…</p>
        ) : project ? (
          <div className="project-details-content">
            <Link className="project-back-link" to="/projects">
              <ArrowLeft size={17} aria-hidden="true" />
              Back to projects
            </Link>
            <section className="project-details-hero">
              <div className="project-details-heading">
                <p className="project-details-eyebrow">{project.type} project</p>
                <h1>{project.title}</h1>
                <p className="project-details-creator">
                  Started by {project.creator?.name || "La Vida Music musician"}
                  {project.creator?.location ? ` · ${project.creator.location}` : ""}
                </p>
              </div>
              <span className={`project-status ${project.status === "recruiting" ? "is-recruiting" : ""}`}>
                <span aria-hidden="true" />
                {project.status.replace("_", " ")}
              </span>
              {project.description && <p className="project-details-description">{project.description}</p>}
              {project.genres.length > 0 && (
                <div className="project-details-genres" aria-label="Project genres">
                  {project.genres.map((genre) => <span className="genre-chip rounded-full border border-lime/15 bg-lime/[0.06] px-3 py-1.5 text-xs capitalize text-lime" key={genre}>{genre}</span>)}
                </div>
              )}
              {project.rolesNeeded.length > 0 && (
                <div className="project-roles">
                  <h2>Looking for</h2>
                  <div>{project.rolesNeeded.map((role) => <span key={role}>{role}</span>)}</div>
                </div>
              )}
            </section>

            <section className="project-members-section">
              <div className="project-section-heading">
                <div>
                  <p className="project-section-eyebrow">The team</p>
                  <h2>Project members <span>({project.members.length})</span></h2>
                </div>
              </div>
              <div className="project-members-grid">
                {project.members.map((member) => (
                  <Link className="project-member-card" to={`/musicians/${member.user?._id}`} key={member.user?._id}>
                    {member.user?.photoUrl ? (
                      <img className="project-member-photo" src={getMediaUrl(member.user.photoUrl)} alt="" />
                    ) : (
                      <span className="artist-avatar-placeholder project-member-photo project-member-initial">{member.user?.name?.slice(0, 1).toUpperCase() || "?"}</span>
                    )}
                    <span className="project-member-info">
                      <span className="project-member-name">{member.user?.name || "Musician"}</span>
                      <span className="project-member-role">{member.role || member.user?.role}</span>
                    </span>
                    <span className="project-member-arrow" aria-hidden="true">→</span>
                  </Link>
                ))}
              </div>
            </section>

            {isCreator && project.status === "recruiting" && (
              <section className="project-invite-section">
                <p className="project-section-eyebrow">Grow your team</p>
                <h2>Invite a musician</h2>
                <p className="project-invite-description">Search the community and invite someone to join the project.</p>
                <form className="mt-5 flex flex-wrap gap-2" onSubmit={searchMusicians}>
                  <label className="sr-only" htmlFor="invite-search">Search musicians</label>
                  <input id="invite-search" className="min-w-[220px] flex-1 rounded-full border border-white/10 bg-panel px-4 py-2.5 text-sm text-white outline-none focus:border-lime/50" value={searchName} onChange={(event) => setSearchName(event.target.value)} placeholder="Search by name" maxLength={80} />
                  <button className="rounded-full border border-white/15 px-5 py-2.5 text-sm text-white/75 disabled:opacity-50" disabled={isSearching}>{isSearching ? "Searching…" : "Find musicians"}</button>
                </form>
                <label className="mt-4 block text-sm text-white/65">
                  Personal note <span className="text-white/35">(optional)</span>
                  <textarea className="mt-2 w-full rounded-xl border border-white/10 bg-panel px-4 py-3 text-sm text-white outline-none focus:border-lime/50" rows={2} maxLength={1000} value={message} onChange={(event) => setMessage(event.target.value)} />
                </label>
                {notice && <p className="mt-4 text-sm text-lime" role="status">{notice}</p>}
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {candidates.map((candidate) => (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-panel p-3" key={candidate.id}>
                      <div>
                        <Link className="text-sm font-medium hover:text-lime" to={`/musicians/${candidate.id}`}>{candidate.name}</Link>
                        <p className="mt-1 text-xs capitalize text-white/45">{candidate.role}{candidate.location ? ` · ${candidate.location}` : ""}</p>
                      </div>
                      <button className="rounded-full bg-lime px-3 py-2 text-xs font-bold text-ink disabled:opacity-50" disabled={!!invitingId} onClick={() => inviteMusician(candidate.id)}>{invitingId === candidate.id ? "Sending…" : "Invite"}</button>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        ) : null}
      </div>
    </main>
  );
}

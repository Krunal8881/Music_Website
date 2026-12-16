import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, AudioLines, MapPin, Search, Send, Users } from "lucide-react";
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
          <Link className="font-semibold text-lime" to="/">Sound Stage</Link>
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
            <Link className="page-back-link project-back-link" to="/projects">
              <ArrowLeft size={17} aria-hidden="true" />
              Back to projects
            </Link>
            <section className="project-details-hero">
              <div className="project-details-header">
                <div className="project-details-heading">
                  <p className="project-details-eyebrow">
                    <AudioLines aria-hidden="true" size={14} />
                    {project.type} project
                  </p>
                  <h1>{project.title}</h1>
                  <p className="project-details-creator">
                    <span>Started by {project.creator?.name || "Sound Stage musician"}</span>
                    {project.creator?.location && (
                      <span className="project-details-location">
                        <MapPin aria-hidden="true" size={13} />
                        {project.creator.location}
                      </span>
                    )}
                  </p>
                </div>
                <span className={`project-status ${project.status === "recruiting" ? "is-recruiting" : ""}`}>
                  <span aria-hidden="true" />
                  {project.status.replace("_", " ")}
                </span>
              </div>
              {project.description && <p className="project-details-description">{project.description}</p>}
              {project.genres.length > 0 && (
                <div className="project-details-genres" aria-label="Project genres">
                  {project.genres.map((genre) => <span className="project-details-genre" key={genre}>{genre}</span>)}
                </div>
              )}
              {project.rolesNeeded.length > 0 && (
                <div className="project-roles">
                  <h2><Users aria-hidden="true" size={15} /> Looking for</h2>
                  <div>{project.rolesNeeded.map((role) => <span key={role}>{role}</span>)}</div>
                </div>
              )}
            </section>

            <section className="project-members-section">
              <div className="project-section-heading">
                <div>
                  <p className="project-section-eyebrow">The team</p>
                  <h2>Project members</h2>
                </div>
                <span className="project-members-count">{project.members.length} {project.members.length === 1 ? "member" : "members"}</span>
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
                    <span className="project-member-arrow" aria-hidden="true"><ArrowUpRight size={17} /></span>
                  </Link>
                ))}
              </div>
            </section>

            {isCreator && project.status === "recruiting" && (
              <section className="project-invite-section">
                <div className="project-invite-heading">
                  <span className="project-invite-icon" aria-hidden="true"><Send size={18} /></span>
                  <div>
                    <p className="project-section-eyebrow">Grow your team</p>
                    <h2>Invite a musician</h2>
                    <p className="project-invite-description">Search the community and invite someone to join the project.</p>
                  </div>
                </div>
                <form className="project-invite-search" onSubmit={searchMusicians}>
                  <label className="sr-only" htmlFor="invite-search">Search musicians</label>
                  <span className="project-invite-search-icon" aria-hidden="true"><Search size={17} /></span>
                  <input id="invite-search" value={searchName} onChange={(event) => setSearchName(event.target.value)} placeholder="Search by name" maxLength={80} />
                  <button disabled={isSearching} type="submit">{isSearching ? "Searching…" : "Find musicians"}</button>
                </form>
                <label className="project-invite-note">
                  <span>Personal note <span>Optional</span></span>
                  <textarea rows={3} maxLength={1000} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Add a note to make your invitation personal…" />
                </label>
                {notice && <p className="project-invite-notice" role="status">{notice}</p>}
                <div className="project-invite-candidates">
                  {candidates.map((candidate) => (
                    <div className="project-invite-candidate" key={candidate.id}>
                      {candidate.photoUrl ? (
                        <img className="project-invite-avatar" src={getMediaUrl(candidate.photoUrl)} alt="" />
                      ) : (
                        <span className="project-invite-avatar project-invite-avatar-initial" aria-hidden="true">
                          {candidate.name?.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "M"}
                        </span>
                      )}
                      <div className="project-invite-candidate-info">
                        <Link to={`/musicians/${candidate.id}`}>{candidate.name}</Link>
                        <p>{candidate.role}{candidate.location ? ` · ${candidate.location}` : ""}</p>
                      </div>
                      <button disabled={!!invitingId} onClick={() => inviteMusician(candidate.id)} type="button">
                        {invitingId === candidate.id ? "Sending…" : "Invite"}
                      </button>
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

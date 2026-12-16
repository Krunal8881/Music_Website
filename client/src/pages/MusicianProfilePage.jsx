import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, AudioLines } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../services/api.js";
import getMediaUrl from "../utils/mediaUrl.js";

export default function MusicianProfilePage() {
  const { userId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [demos, setDemos] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [inviteMessage, setInviteMessage] = useState("");
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isLoadingProjects, setIsLoadingProjects] = useState(false);
  const [isSendingInvite, setIsSendingInvite] = useState(false);
  const [isStartingChat, setIsStartingChat] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError("");

    api
      .get(`/users/${userId}`)
      .then(({ data }) => {
        if (!active) return;
        setProfile(data.profile);
        setDemos(data.demos);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || "Unable to load this musician.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const ownRecruitingProjects = projects.filter(
    (project) =>
      project.status === "recruiting" &&
      (project.creator?._id || project.creator?.id) === user?.id,
  );
  const isOwnProfile = user && profile?.id === user.id;

  async function openInviteForm() {
    setActionError("");
    setActionNotice("");
    setIsInviteOpen((open) => !open);
    if (projects.length > 0) return;

    setIsLoadingProjects(true);
    try {
      const { data } = await api.get("/projects/mine", {
        params: { page: 1, limit: 30 },
      });
      setProjects(data.items);
    } catch (requestError) {
      setActionError(
        requestError.response?.data?.message || "Unable to load your projects.",
      );
    } finally {
      setIsLoadingProjects(false);
    }
  }

  async function sendProjectInvite(event) {
    event.preventDefault();
    if (!selectedProjectId) {
      setActionError("Choose one of your open projects.");
      return;
    }

    setActionError("");
    setActionNotice("");
    setIsSendingInvite(true);
    try {
      await api.post(`/projects/${selectedProjectId}/invites`, {
        recipientId: profile.id,
        message: inviteMessage,
      });
      setActionNotice(`Invitation sent to ${profile.name}.`);
      setIsInviteOpen(false);
      setInviteMessage("");
      setSelectedProjectId("");
    } catch (requestError) {
      setActionError(
        requestError.response?.data?.message || "Unable to send the invitation.",
      );
    } finally {
      setIsSendingInvite(false);
    }
  }

  async function startPrivateChat() {
    setActionError("");
    setActionNotice("");
    setIsStartingChat(true);
    try {
      const { data } = await api.post("/messages/conversations", {
        recipientId: profile.id,
      });
      navigate("/messages", {
        state: {
          conversationId: data.conversation._id,
          conversation: data.conversation,
        },
      });
    } catch (requestError) {
      setActionError(
        requestError.response?.data?.message || "Unable to start a private chat.",
      );
    } finally {
      setIsStartingChat(false);
    }
  }

  return (
    <main className="musician-profile-page min-h-screen bg-ink px-5 py-8 text-white sm:px-8">
      <div className="musician-profile-shell mx-auto max-w-4xl">
        <header className="musician-profile-nav flex items-center justify-between border-b border-white/10 pb-6">
          <Link className="font-semibold text-lime" to="/">Sound Stage</Link>
          <Link className="text-sm text-white/55 hover:text-white" to="/musicians">All musicians</Link>
        </header>
        <Link className="musician-profile-back" to="/musicians">
          <ArrowLeft size={17} aria-hidden="true" />
          Back to musicians
        </Link>
        {isLoading ? (
          <p className="py-20 text-center text-sm text-white/45">Loading musician…</p>
        ) : error ? (
          <p className="mt-10 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200" role="alert">{error}</p>
        ) : profile ? (
          <>
            <section className="musician-profile-hero flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:py-14">
              {profile.photoUrl ? (
                <img className="musician-profile-photo size-24 rounded-full object-cover" src={getMediaUrl(profile.photoUrl)} alt={`${profile.name}'s profile`} />
              ) : (
                <span className="musician-profile-photo artist-avatar-placeholder grid size-24 place-items-center rounded-full text-2xl font-semibold">
                  {profile.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
                </span>
              )}
              <div className="musician-profile-intro">
                <p className="text-xs uppercase tracking-[0.2em] text-lime">Independent musician</p>
                <h1 className="mt-2 text-4xl font-semibold tracking-tight">{profile.name}</h1>
                <p className="mt-2 text-sm capitalize text-white/50">{profile.role}{profile.location ? ` · ${profile.location}` : ""}</p>
              </div>
              {user && !isOwnProfile && (
                <div className="musician-profile-actions flex flex-wrap gap-2 sm:ml-auto">
                  <button
                    className="rounded-full bg-lime px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-[#e5ff9a] disabled:opacity-60"
                    disabled={isStartingChat}
                    onClick={startPrivateChat}
                    type="button"
                  >
                    {isStartingChat ? "Opening chat…" : "Message"}
                  </button>
                  <button
                    className="rounded-full border border-white/15 px-4 py-2.5 text-sm font-medium text-white/75 transition hover:border-lime/40 hover:text-white"
                    onClick={openInviteForm}
                    type="button"
                  >
                    Invite to project
                  </button>
                </div>
              )}
            </section>
            {actionError && <p className="mb-5 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200" role="alert">{actionError}</p>}
            {actionNotice && <p className="mb-5 text-sm text-lime" role="status">{actionNotice}</p>}
            {isInviteOpen && (
              <section className="mb-8 rounded-2xl border border-white/10 bg-panel p-5 sm:p-6">
                <h2 className="text-lg font-semibold">Invite {profile.name} to a project</h2>
                <p className="mt-1 text-sm text-white/50">Choose one of your recruiting projects and add a personal note.</p>
                {isLoadingProjects ? (
                  <p className="mt-4 text-sm text-white/45">Loading your projects…</p>
                ) : ownRecruitingProjects.length > 0 ? (
                  <form className="mt-4 space-y-4" onSubmit={sendProjectInvite}>
                    <label className="block space-y-2 text-sm text-white/70">
                      Project
                      <select
                        className="w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-white outline-none focus:border-lime/50"
                        onChange={(event) => setSelectedProjectId(event.target.value)}
                        required
                        value={selectedProjectId}
                      >
                        <option value="">Select a recruiting project</option>
                        {ownRecruitingProjects.map((project) => (
                          <option key={project._id} value={project._id}>{project.title}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block space-y-2 text-sm text-white/70">
                      Personal note <span className="text-white/35">(optional)</span>
                      <textarea
                        className="w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-white outline-none focus:border-lime/50"
                        maxLength={1000}
                        onChange={(event) => setInviteMessage(event.target.value)}
                        rows={3}
                        value={inviteMessage}
                      />
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <button
                        className="rounded-full bg-lime px-5 py-2.5 text-sm font-bold text-ink disabled:opacity-60"
                        disabled={isSendingInvite}
                      >
                        {isSendingInvite ? "Sending invitation…" : "Send invitation"}
                      </button>
                      <button
                        className="rounded-full border border-white/15 px-5 py-2.5 text-sm text-white/70"
                        onClick={() => setIsInviteOpen(false)}
                        type="button"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="mt-4">
                    <p className="text-sm text-white/50">You don’t have a recruiting project to invite them to yet.</p>
                    <Link className="mt-3 inline-flex rounded-full bg-lime px-4 py-2 text-sm font-semibold text-ink" to="/projects/new">
                      Create a project
                    </Link>
                  </div>
                )}
              </section>
            )}
            {profile.bio && <p className="musician-profile-bio max-w-3xl whitespace-pre-wrap text-base leading-7 text-white/70">{profile.bio}</p>}
            {(profile.skills.length > 0 || profile.genres.length > 0) && (
              <div className="musician-profile-details">
                {profile.skills.length > 0 && (
                  <section className="musician-profile-section">
                    <h2 className="musician-profile-section-title">Skills</h2>
                    <div className="musician-profile-pills">{profile.skills.map((skill) => <span className="musician-profile-pill" key={skill}>{skill}</span>)}</div>
                  </section>
                )}
                {profile.genres.length > 0 && (
                  <section className="musician-profile-section">
                    <h2 className="musician-profile-section-title">Genres</h2>
                    <div className="musician-profile-pills">{profile.genres.map((genre) => <span className="genre-chip musician-profile-pill" key={genre}>{genre}</span>)}</div>
                  </section>
                )}
              </div>
            )}
            <section className="musician-profile-demos mt-12 border-t border-white/10 pt-8">
              <h2 className="musician-profile-demos-title text-2xl font-semibold tracking-tight">Demos</h2>
              {demos.length ? (
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {demos.map((demo) => (
                    <article className="musician-profile-demo-card" key={demo._id}>
                      <div className="musician-profile-demo-heading">
                        <span className="musician-profile-demo-icon" aria-hidden="true">
                          <AudioLines size={20} strokeWidth={1.8} />
                        </span>
                        <div>
                          <span className="musician-profile-demo-kicker">Shared demo</span>
                          <Link className="musician-profile-demo-title" to={`/demos/${demo._id}`}>{demo.title}</Link>
                        </div>
                      </div>
                      {demo.description && <p className="musician-profile-demo-description">{demo.description}</p>}
                      <div className="musician-profile-demo-player">
                        <div className="musician-profile-demo-player-label">
                          <AudioLines size={14} aria-hidden="true" />
                          <span>Audio preview</span>
                        </div>
                        <audio
                          className="musician-profile-demo-audio"
                          aria-label={`Play ${demo.title}`}
                          controls
                          preload="none"
                          src={getMediaUrl(demo.audioUrl)}
                        >
                          Audio playback is not supported.
                        </audio>
                      </div>
                      <div className="musician-profile-demo-tags" aria-label="Genres">
                        {demo.genres.map((genre) => (
                          <span className="musician-profile-demo-genre" key={genre}>{genre}</span>
                        ))}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-sm text-white/45">No demos shared yet.</p>
              )}
            </section>
          </>
        ) : null}
      </div>
    </main>
  );
}

import { Link } from "react-router-dom";
import { ArrowUpRight, AudioLines, MapPin, SlidersHorizontal, Users } from "lucide-react";

export default function ProjectCard({ project }) {
  const isRecording = project.type === "recording";
  const statusClass = project.status === "recruiting"
    ? "is-recruiting"
    : project.status === "completed"
      ? "is-completed"
      : "is-in-progress";

  return (
    <article className="project-card">
      <div className="project-card-heading">
        <div className="project-card-creator">
          <p className="project-card-creator-name">
            {project.creator?.name || "Sound Stage musician"}
          </p>
          {project.creator?.location && (
            <span className="project-card-location">
              <MapPin aria-hidden="true" size={13} />
              {project.creator.location}
            </span>
          )}
        </div>
        <span className="project-card-type">
          {isRecording ? <AudioLines aria-hidden="true" size={14} /> : <SlidersHorizontal aria-hidden="true" size={14} />}
          {isRecording ? "Recording" : "Production"}
        </span>
      </div>
      <Link className="project-card-title" to={`/projects/${project._id}`}>
        <span>{project.title}</span>
        <ArrowUpRight aria-hidden="true" size={17} />
      </Link>
      <p className="project-card-description">{project.description}</p>
      {project.genres.length > 0 && (
        <div className="project-card-genres" aria-label="Project genres">
          {project.genres.map((genre) => <span className="project-card-genre" key={genre}>{genre}</span>)}
        </div>
      )}
      <div className="project-card-footer">
        <span className="project-card-members">
          <Users aria-hidden="true" size={14} />
          {project.members.length} {project.members.length === 1 ? "member" : "members"}
        </span>
        <span className={`project-card-status ${statusClass}`}>
          <span aria-hidden="true" />
          {project.status.replace("_", " ")}
        </span>
      </div>
    </article>
  );
}

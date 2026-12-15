import { Link } from "react-router-dom";

export default function ProjectCard({ project }) {
  return (
    <article className="rounded-[1.5rem] border border-white/10 bg-panel p-5 transition hover:-translate-y-1 hover:border-lime/40">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs text-white/45">
            {project.creator?.name || "La Vida Music musician"}
            {project.creator?.location ? ` · ${project.creator.location}` : ""}
          </p>
          <Link className="mt-1 inline-block text-xl font-semibold tracking-tight hover:text-lime" to={`/projects/${project._id}`}>
            {project.title}
          </Link>
        </div>
        <span className="shrink-0 rounded-full bg-white/5 px-3 py-1 text-[10px] uppercase tracking-wider text-white/55">{project.type}</span>
      </div>
      <p className="mt-3 line-clamp-3 text-sm leading-6 text-white/55">{project.description}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {project.genres.map((genre) => <span className="genre-chip rounded-full border border-lime/15 bg-lime/[0.06] px-2.5 py-1 text-[11px] capitalize text-lime" key={genre}>{genre}</span>)}
      </div>
      <div className="mt-5 flex items-center justify-between border-t border-white/[0.07] pt-4 text-xs text-white/40">
        <span>{project.members.length} {project.members.length === 1 ? "member" : "members"}</span>
        <span className="capitalize">{project.status.replace("_", " ")}</span>
      </div>
    </article>
  );
}

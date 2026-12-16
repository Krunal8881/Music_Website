import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Headphones, Music2 } from "lucide-react";
import CommentSection from "../components/CommentSection.jsx";
import api from "../services/api.js";
import getMediaUrl from "../utils/mediaUrl.js";

const waveformHeights = [
  24, 42, 30, 58, 76, 44, 90, 55, 34, 68, 96, 48, 73, 38, 84, 57, 28, 62, 92,
  46, 70, 35, 81, 52, 26, 64, 88, 42, 75, 32, 58, 95, 49, 72, 39, 61,
];

export default function DemoDetailsPage() {
  const { demoId } = useParams();
  const [demo, setDemo] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError("");

    api
      .get(`/demos/${demoId}`)
      .then(({ data }) => {
        if (active) setDemo(data.demo);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || "Unable to load this demo.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [demoId]);

  const ownerId = demo?.owner?._id || demo?.owner?.id;

  return (
    <main className="demo-detail-page min-h-screen px-4 py-6 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        {isLoading ? (
          <div className="demo-detail-loading" role="status">Loading demo…</div>
        ) : error ? (
          <p className="demo-detail-error" role="alert">{error}</p>
        ) : demo ? (
          <>
            <Link className="page-back-link demo-detail-back" to="/demos"><ArrowLeft size={16} aria-hidden="true" /> All demos</Link>
            <section className="demo-detail-hero">
              <div className="demo-detail-glow" aria-hidden="true" />
              <div className="demo-detail-copy">
                <p className="demo-detail-eyebrow"><span /> Demo in progress</p>
                <h1>{demo.title}</h1>
                {demo.description && <p className="demo-detail-description">{demo.description}</p>}
                <div className="demo-detail-genres" aria-label="Genres">
                  {demo.genres.map((genre) => <span className="demo-genre-chip" key={genre}>{genre}</span>)}
                </div>
                <div className="demo-detail-artist">
                  <span className="demo-artist-avatar">
                    {demo.owner?.photoUrl ? (
                      <img src={getMediaUrl(demo.owner.photoUrl)} alt="" />
                    ) : (
                      demo.owner?.name?.slice(0, 1).toUpperCase() || "♪"
                    )}
                  </span>
                  <span className="demo-artist-info">
                    <span className="demo-artist-name">{demo.owner?.name || "Sound Stage musician"}</span>
                    <span className="demo-artist-meta">
                      {[demo.owner?.role, demo.owner?.location].filter(Boolean).join(" · ") || "Independent artist"}
                    </span>
                  </span>
                  {ownerId && (
                    <Link className="demo-artist-link" to={`/musicians/${ownerId}`} aria-label="View artist profile">
                      <ArrowUpRight size={17} />
                    </Link>
                  )}
                </div>
              </div>
              <div className="demo-detail-art" aria-hidden="true">
                <div className="demo-art-disc"><Music2 size={54} strokeWidth={1.2} /></div>
                <div className="demo-art-wave">
                  {waveformHeights.map((height, index) => (
                    <span
                      key={index}
                      style={{
                        height: `${height}%`,
                        "--demo-wave-delay": `${index * 28}ms`,
                      }}
                    />
                  ))}
                </div>
                <span className="demo-art-caption">SOUND STAGE · DEMOS</span>
              </div>
            </section>
            <section className="demo-player-panel">
              <div className="demo-player-heading">
                <span className="demo-player-icon"><Headphones size={19} /></span>
                <div>
                  <p>Listen to the demo</p>
                  <span>Take a moment with the work in progress</span>
                </div>
              </div>
              <audio className="demo-audio-player" controls preload="metadata" src={getMediaUrl(demo.audioUrl)}>
                Your browser does not support audio playback.
              </audio>
            </section>
            <CommentSection key={demoId} demoId={demoId} />
          </>
        ) : null}
      </div>
    </main>
  );
}

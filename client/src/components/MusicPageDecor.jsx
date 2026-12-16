import { Headphones } from "lucide-react";

const barHeights = [14, 24, 38, 28, 46, 34, 20];

export default function MusicPageDecor() {
  return (
    <div className="music-page-decor" aria-hidden="true">
      <Headphones className="music-page-headphones" strokeWidth={1.4} />
      <div className="music-page-equalizer">
        {barHeights.map((height, index) => (
          <span
            key={height}
            style={{
              "--music-bar-height": `${height}px`,
              "--music-bar-delay": `${index * 110}ms`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

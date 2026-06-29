import React from "react";

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const s = (totalSeconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

export default function GameBoard({
  poles,
  diskCount,
  moves,
  optimalMoves,
  seconds,
  selectedPole,
  flashPole,
  onPoleClick,
  onMenuClick,
  onRestartClick,
}) {
  const scaleFactor = Math.max(0.5, Math.min(1.25, 9 / diskCount));
  const maxDiskWidth  = Math.round(140 * scaleFactor + 60);
  const minDiskWidth  = Math.round(22  * scaleFactor + 22);
  const diskHeight    = Math.max(10, Math.round(28 * Math.min(1, 9 / diskCount)));

  const diskWidth = (diskNum) => {
    if (diskCount === 1) return maxDiskWidth;
    const ratio = (diskNum - 1) / (diskCount - 1);
    return Math.round(minDiskWidth + ratio * (maxDiskWidth - minDiskWidth));
  };

  const diskLightness = (diskNum) => {
    const ratio = diskCount === 1 ? 0 : (diskNum - 1) / (diskCount - 1);
    return Math.round(90 - ratio * 38);
  };

  const labels = ["A", "B", "C"];

  return (
    <div className="game">
      <div className="hud">
        <span>MOVES: {moves.toLocaleString()}</span>
        <div className="hud-divider" />
        <span>OPTIMAL: {optimalMoves.toLocaleString()}</span>
        <div className="hud-divider" />
        <span>TIME: {formatTime(seconds)}</span>
      </div>

      <div className="board" style={{ "--disk-h": `${diskHeight}px` }}>
        <div className="pedestal" />
        {poles.map((pole, idx) => {
          const classes = [
            "pole-wrapper",
            selectedPole === idx ? "selected" : "",
            flashPole === idx ? "flash" : "",
          ].filter(Boolean).join(" ");
          return (
            <div key={idx} className={classes} onClick={() => onPoleClick(idx)}>
              <div className="pole-cap" />
              <div className="pole" />
              <div className="disks-stack">
                {pole.map((diskNum) => {
                  const l = diskLightness(diskNum);
                  return (
                    <div
                      key={diskNum}
                      className="disk"
                      style={{
                        width: `${diskWidth(diskNum)}px`,
                        height: `${diskHeight}px`,
                        background: `linear-gradient(135deg,
                          hsl(0,0%,${Math.min(l+14,98)}%) 0%,
                          hsl(0,0%,${l}%) 45%,
                          hsl(0,0%,${Math.max(l-24,16)}%) 60%,
                          hsl(0,0%,${l}%) 100%)`,
                        boxShadow: `0 0 10px hsla(0,0%,${l}%,0.3), 0 2px 4px rgba(0,0,0,0.5)`,
                      }}
                    >
                      {diskCount <= 16 ? diskNum : ""}
                    </div>
                  );
                })}
              </div>
              <div className="pole-label">{labels[idx]}</div>
            </div>
          );
        })}
      </div>

      <div className="toolbar">
        <button className="btn btn-ghost" onClick={onMenuClick}>MENU</button>
        <button className="btn btn-ghost" onClick={onRestartClick}>RESTART</button>
      </div>
    </div>
  );
}

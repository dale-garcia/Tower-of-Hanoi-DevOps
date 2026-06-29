import React, { useState, useMemo } from "react";

const QUICK_OPTIONS = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MILD_THRESHOLD = 12;
const SEVERE_THRESHOLD = 15;
const MAX_DISKS = 64;

export default function Setup({ diskCount, onStart }) {
  const [count, setCount] = useState(diskCount || 5);
  const [customValue, setCustomValue] = useState("");

  const optimalMoves = useMemo(() => Math.pow(2, count) - 1, [count]);

  const estimatedTime = useMemo(() => {
    const secs = optimalMoves;
    const years = secs / 31536000;
    if (years >= 1) return `${years.toLocaleString(undefined, { maximumFractionDigits: 1 })} years`;
    const days = secs / 86400;
    if (days >= 1) return `${days.toLocaleString(undefined, { maximumFractionDigits: 1 })} days`;
    const hours = secs / 3600;
    if (hours >= 1) return `${hours.toLocaleString(undefined, { maximumFractionDigits: 1 })} hours`;
    return `${Math.round(secs / 60)} minutes`;
  }, [optimalMoves]);

  const applyQuickSelect = (n) => {
    setCount(n);
    setCustomValue("");
  };

  const applyCustom = (raw) => {
    setCustomValue(raw);
    const n = parseInt(raw, 10);
    if (!Number.isNaN(n) && n >= 3 && n <= MAX_DISKS) setCount(n);
  };

  const showMild   = count >= MILD_THRESHOLD   && count < SEVERE_THRESHOLD;
  const showSevere = count >= SEVERE_THRESHOLD;

  return (
    <div className="setup">
      <div className="setup-title">Tower of Hanoi</div>
      <div className="setup-panel">
        <div className="instructions">
          <div className="instructions-title">HOW TO PLAY</div>
          <p className="instructions-para">
            <span className="num">1.</span> Move every disk from pole A to
            pole C so the entire stack is rebuilt there in the same order
            it started in.
          </p>
          <p className="instructions-para">
            <span className="num">2.</span> Click a pole to lift its top
            disk, then click a second pole to place that disk there.
          </p>
          <p className="instructions-para">
            <span className="num">3.</span> A larger disk can never be
            placed on top of a smaller disk, and an attempt to do so simply
            flashes the pole and costs you nothing.
          </p>
          <p className="instructions-para">
            <span className="num">4.</span> Your score rewards solving in
            fewer moves and less time, and the fewest possible moves for any
            disk count equals two to the power of the disk count, minus one.
          </p>
          <p className="instructions-para">
            <span className="num">5.</span> Choosing more disks raises the
            highest score you can possibly earn, since every additional disk
            adds a permanent difficulty bonus on top of your performance.
          </p>
          <div className="instructions-lore">
            The puzzle was invented by the French mathematician Édouard
            Lucas in 1883, who sold it alongside a legend claiming that
            monks in a distant temple are moving sixty four golden discs
            between three towers, and that the world will end the moment
            they finish.
          </div>
        </div>

        <div className="setup-row">
          <label htmlFor="disk-count" className="setup-label">
            DISKS
          </label>
          <select
            id="disk-count"
            className="disk-select"
            value={QUICK_OPTIONS.includes(count) && customValue === "" ? count : ""}
            onChange={(e) => applyQuickSelect(Number(e.target.value))}
          >
            <option value="" disabled>custom</option>
            {QUICK_OPTIONS.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
        <div className="custom-disk-row">
          <span className="setup-label" style={{ fontSize: "0.75rem" }}>OR TYPE A NUMBER UP TO 64</span>
          <input
            type="number"
            className="disk-custom-input-banner"
            placeholder="e.g. 20"
            min={3}
            max={MAX_DISKS}
            value={customValue}
            onChange={(e) => applyCustom(e.target.value)}
          />
        </div>

        {showMild && (
          <div className="warning-box mild">
            <div className="warning-title">CAUTION — 12 OR MORE DISKS</div>
            <div className="warning-text">
              At {count} disks the optimal solution is{" "}
              {optimalMoves.toLocaleString()} moves. Solvable in one
              sitting by a patient player, but expect this to take well
              over an hour even with no mistakes.
            </div>
          </div>
        )}

        {showSevere && (
          <div className="warning-box severe">
            <div className="warning-title">FEASIBILITY WARNING — 15 OR MORE DISKS</div>
            <div className="warning-text">
              At {count} disks the mathematically optimal solution is{" "}
              {optimalMoves.toLocaleString()} moves, which at a brisk one
              move per second would take roughly {estimatedTime} of
              continuous solving. This disk count is not realistically
              completable by a human player in one sitting.
            </div>
          </div>
        )}

        <button className="btn" onClick={() => onStart(count)}>
          {showSevere ? "START ANYWAY" : "START"}
        </button>
      </div>
    </div>
  );
}





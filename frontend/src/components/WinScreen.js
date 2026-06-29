import React, { useState, useEffect, useMemo } from "react";

function formatTime(s) {
  return `${Math.floor(s/60).toString().padStart(2,"0")}:${(s%60).toString().padStart(2,"0")}`;
}

function computeBreakdown(optimalMoves, actualMoves, seconds, diskCount) {
  const efficiency    = Math.min(1, optimalMoves / actualMoves);
  const speedFactor   = 1 / (1 + Math.log(seconds + 1));
  const performance   = efficiency * 0.7 + speedFactor * 0.3;
  const performanceScore = Math.round(performance * 10000);
  const difficultyMultiplier = 1 + Math.max(0, diskCount - 3) * 0.06;
  const score = Math.round(performanceScore * difficultyMultiplier);
  return { efficiency, speedFactor, performance, performanceScore, difficultyMultiplier, score };
}

function rankLabel(ps)    { if (ps>=9000) return "LEGENDARY"; if (ps>=7000) return "EXPERT"; if (ps>=5000) return "SKILLED"; return "APPRENTICE"; }
function effLabel(e)      { if (e>=0.999) return "PERFECT";   if (e>=0.8)   return "SHARP";  if (e>=0.55)  return "STEADY";  return "ROUGH"; }
function spdLabel(sf)     { if (sf>=0.5)  return "BLISTERING";if (sf>=0.3)  return "BRISK";  if (sf>=0.2)  return "MEASURED";return "UNHURRIED"; }

function LucasMascot() {
  return (
    <svg className="mascot-svg" viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="46" cy="34" r="14" fill="none" stroke="white" strokeWidth="2" />
      <path d="M34 34 Q46 22 58 34" fill="none" stroke="white" strokeWidth="2" />
      <path d="M30 90 Q30 56 46 50 Q62 56 62 90" fill="none" stroke="white" strokeWidth="2" />
      <line x1="58" y1="52" x2="86" y2="24" stroke="white" strokeWidth="2" />
      <path d="M86 24 L112 30 L86 40 Z" fill="white" fillOpacity="0.85" />
      <line x1="20" y1="92" x2="72" y2="92" stroke="white" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function WinScreen({ diskCount, moves, optimalMoves, seconds, onPlayAgain }) {
  const { efficiency, speedFactor, performanceScore, difficultyMultiplier, score } =
    useMemo(() => computeBreakdown(optimalMoves, moves, seconds, diskCount), [optimalMoves, moves, seconds, diskCount]);

  const label      = useMemo(() => rankLabel(performanceScore), [performanceScore]);
  const eLabel     = useMemo(() => effLabel(efficiency),        [efficiency]);
  const sLabel     = useMemo(() => spdLabel(speedFactor),       [speedFactor]);
  const bonusPct   = Math.round((difficultyMultiplier - 1) * 100);

  const [name, setName]           = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError]         = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);

  const fetchLeaderboard = async () => {
    try {
      const res = await fetch(`/api/scores?disk_count=${diskCount}`);
      if (res.ok) setLeaderboard(await res.json());
    } catch (_) {}
  };

  useEffect(() => { fetchLeaderboard(); }, []); // eslint-disable-line

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || submitting) return;
    setSubmitting(true); setError(null);
    try {
      const res = await fetch("/api/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim().slice(0,32), disk_count: diskCount, moves, optimal_moves: optimalMoves, time_seconds: seconds, score, rank_label: label }),
      });
      if (!res.ok) throw new Error();
      setSubmitted(true);
      fetchLeaderboard();
    } catch (_) {
      setError("Could not submit score. Server may be offline.");
    } finally {
      setSubmitting(false);
    }
  };

  const confetti = useMemo(() =>
    Array.from({ length: 28 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 28 + Math.random() * 0.3;
      const dist  = 120 + Math.random() * 180;
      const cols  = ["#ffffff", "#c7c7cc", "#8b8b92"];
      return { id: i, dx: Math.cos(angle)*dist, dy: Math.sin(angle)*dist, delay: Math.random()*0.25, color: cols[i%3] };
    }), []);

  return (
    <div className="win">
      <div className="confetti-field">
        {confetti.map((c) => (
          <div key={c.id} className="confetti-dot" style={{ "--dx":`${c.dx}px`, "--dy":`${c.dy}px`, background:c.color, color:c.color, animationDelay:`${c.delay}s` }} />
        ))}
      </div>

      <div className="win-title">SOLVED</div>

      <div className="mascot-row">
        <LucasMascot />
        <div className="mascot-quote">N. Claus de Siam tips his hat: well solved.</div>
      </div>

      <div className="fact-marquee">
        <span className="fact-marquee-track">
          DID YOU KNOW — Édouard Lucas, the French mathematician who invented this puzzle in 1883, also discovered the largest prime number known at the time, by hand, without a computer.
        </span>
      </div>

      <div className="win-stats">
        DISKS: <span>{diskCount}</span> &nbsp;
        MOVES: <span>{moves.toLocaleString()}</span> &nbsp;
        OPTIMAL: <span>{optimalMoves.toLocaleString()}</span> &nbsp;
        TIME: <span>{formatTime(seconds)}</span>
      </div>

      <div className="performance-labels">
        <div className="perf-row">
          <span className="perf-name">MOVE EFFICIENCY<span className="perf-sub">how close your move count was to the true minimum</span></span>
          <span className="perf-value">{eLabel}</span>
        </div>
        <div className="perf-row">
          <span className="perf-name">SOLVE SPEED<span className="perf-sub">how quickly you finished, with diminishing pressure over time</span></span>
          <span className="perf-value">{sLabel}</span>
        </div>
        <div className="perf-row">
          <span className="perf-name">DISK DIFFICULTY BONUS<span className="perf-sub">a permanent reward for choosing a harder puzzle</span></span>
          <span className="perf-value">+{bonusPct}%</span>
        </div>
      </div>

      <details className="score-explain">
        <summary>SHOW THE CALCULATION</summary>
        <div className="score-breakdown">
          <p>Your <strong>efficiency</strong> compares your move count to the fewest moves the puzzle can mathematically be solved in. A perfect run scores 1.0 here.
            <span className="formula">efficiency = optimal ÷ moves = {optimalMoves.toLocaleString()} ÷ {moves.toLocaleString()} = {efficiency.toFixed(3)}</span>
          </p>
          <p>Your <strong>speed factor</strong> rewards finishing quickly, but the reward shrinks the longer you take rather than dropping off a cliff, so there is no reason to rush and risk a mistake.
            <span className="formula">speed factor = 1 ÷ (1 + ln(seconds + 1)) = {speedFactor.toFixed(3)}</span>
          </p>
          <p>Those two combine into a <strong>performance</strong> score out of 10,000, weighted 70% toward efficiency and 30% toward speed, since solving it correctly matters more than solving it fast.
            <span className="formula">performance = (efficiency × 0.7 + speed × 0.3) × 10000 = {performanceScore.toLocaleString()}</span>
          </p>
          <p>Your <strong>difficulty bonus</strong> multiplies that score, adding 6% for every disk beyond the minimum of three, so a harder puzzle can outscore an easier one at the same skill level.
            <span className="formula">multiplier = 1 + ({diskCount} − 3) × 0.06 = {difficultyMultiplier.toFixed(2)}×</span>
          </p>
          <div className="score-row-final">
            <span>FINAL SCORE</span>
            <span>{performanceScore.toLocaleString()} × {difficultyMultiplier.toFixed(2)} = {score.toLocaleString()}</span>
          </div>
        </div>
      </details>

      <div className="win-score">
        <span>{score.toLocaleString()}</span>
        <span className="label">{label}</span>
      </div>

      {!submitted ? (
        <form className="name-entry" onSubmit={handleSubmit}>
          <input className="terminal-input" type="text" placeholder="ENTER NAME" maxLength={32} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          <div className="win-buttons">
            <button className="btn" type="submit" disabled={submitting}>{submitting ? "SUBMITTING..." : "SUBMIT"}</button>
            <button className="btn btn-ghost" type="button" onClick={onPlayAgain}>PLAY AGAIN</button>
          </div>
          {error && <div className="submitted-msg">{error}</div>}
        </form>
      ) : (
        <div className="name-entry">
          <div className="submitted-msg">SCORE SAVED. THANKS FOR PLAYING.</div>
          <button className="btn btn-ghost" onClick={onPlayAgain}>PLAY AGAIN</button>
        </div>
      )}

      {leaderboard.length > 0 && (
        <div className="leaderboard">
          {leaderboard.slice(0,10).map((row) => (
            <div className="leaderboard-row" key={row.id}>
              <span>{row.name}</span>
              <span>{row.score.toLocaleString()} ({row.rank_label})</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

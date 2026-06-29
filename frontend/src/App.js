import React, { useState, useEffect, useCallback, useRef } from "react";
import "./App.css";
import Splash from "./components/Splash";
import Setup from "./components/Setup";
import GameBoard from "./components/GameBoard";
import WinScreen from "./components/WinScreen";
import ConfirmDialog from "./components/ConfirmDialog";

const SCREENS = {
  SPLASH: "splash",
  SETUP:  "setup",
  GAME:   "game",
  WIN:    "win",
};

// outside component so they never change and never need to be deps
const IDLE_LIMIT_MS = 3 * 60 * 1000;
const CHECK_IN_MS   = 5 * 60 * 1000;

function buildInitialPoles(n) {
  const left = [];
  for (let i = n; i >= 1; i--) left.push(i);
  return [left, [], []];
}

export default function App() {
  const [screen,        setScreen]        = useState(SCREENS.SPLASH);
  const [diskCount,     setDiskCount]     = useState(5);
  const [poles,         setPoles]         = useState(() => buildInitialPoles(5));
  const [selectedPole,  setSelectedPole]  = useState(null);
  const [flashPole,     setFlashPole]     = useState(null);
  const [moves,         setMoves]         = useState(0);
  const [seconds,       setSeconds]       = useState(0);
  const [timerActive,   setTimerActive]   = useState(false);
  const [pendingConfirm,setPendingConfirm]= useState(null);
  const [idleNotice,    setIdleNotice]    = useState(false);
  const [checkInShown,  setCheckInShown]  = useState(false);
  const [showCheckIn,   setShowCheckIn]   = useState(false);

  const timerRef       = useRef(null);
  const idleTimerRef   = useRef(null);

  // keep a ref mirror of the values handlePoleClick needs so useCallback
  // has a stable identity (no deps that change each render)
  const polesRef        = useRef(poles);
  const selectedPoleRef = useRef(selectedPole);
  const diskCountRef    = useRef(diskCount);
  const screenRef       = useRef(screen);

  useEffect(() => { polesRef.current        = poles;        }, [poles]);
  useEffect(() => { selectedPoleRef.current = selectedPole; }, [selectedPole]);
  useEffect(() => { diskCountRef.current    = diskCount;    }, [diskCount]);
  useEffect(() => { screenRef.current       = screen;       }, [screen]);

  const optimalMoves = Math.pow(2, diskCount) - 1;

  // ── timer ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (timerActive) {
      timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [timerActive]);

  // ── 5-minute check-in ─────────────────────────────────────────────
  useEffect(() => {
    if (screen === SCREENS.GAME && !checkInShown && seconds * 1000 >= CHECK_IN_MS) {
      setShowCheckIn(true);
      setCheckInShown(true);
    }
  }, [screen, seconds, checkInShown]);

  // ── 3-minute idle return ──────────────────────────────────────────
  useEffect(() => {
    if (screen !== SCREENS.GAME) { clearTimeout(idleTimerRef.current); return; }
    clearTimeout(idleTimerRef.current);
    idleTimerRef.current = setTimeout(() => {
      setTimerActive(false);
      setIdleNotice(true);
      setScreen(SCREENS.SETUP);
    }, IDLE_LIMIT_MS);
    return () => clearTimeout(idleTimerRef.current);
  }, [screen, moves]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── hide idle toast ───────────────────────────────────────────────
  useEffect(() => {
    if (!idleNotice) return;
    const t = setTimeout(() => setIdleNotice(false), 5000);
    return () => clearTimeout(t);
  }, [idleNotice]);

  // ── splash keydown ────────────────────────────────────────────────
  const dismissSplash = useCallback(() => setScreen(SCREENS.SETUP), []);

  useEffect(() => {
    if (screen !== SCREENS.SPLASH) return;
    window.addEventListener("keydown", dismissSplash);
    return () => window.removeEventListener("keydown", dismissSplash);
  }, [screen, dismissSplash]);

  // ── pole click (stable via refs) ──────────────────────────────────
  const triggerFlash = useCallback((idx) => {
    setFlashPole(idx);
    setTimeout(() => setFlashPole(null), 350);
  }, []);

  const handlePoleClick = useCallback((idx) => {
    if (screenRef.current !== SCREENS.GAME) return;

    const currentPoles    = polesRef.current;
    const currentSelected = selectedPoleRef.current;
    const currentDiskCount = diskCountRef.current;

    // nothing selected yet
    if (currentSelected === null) {
      if (currentPoles[idx].length === 0) { triggerFlash(idx); return; }
      setSelectedPole(idx);
      return;
    }

    // deselect same pole
    if (currentSelected === idx) { setSelectedPole(null); return; }

    const movingDisk = currentPoles[currentSelected][currentPoles[currentSelected].length - 1];
    const destTop    = currentPoles[idx][currentPoles[idx].length - 1];

    // illegal move
    if (destTop !== undefined && destTop < movingDisk) {
      triggerFlash(currentSelected);
      setSelectedPole(null);
      return;
    }

    // valid move
    const newPoles = currentPoles.map((p) => [...p]);
    newPoles[currentSelected].pop();
    newPoles[idx].push(movingDisk);
    setPoles(newPoles);
    setSelectedPole(null);
    setMoves((m) => m + 1);

    if (newPoles[2].length === currentDiskCount) {
      setTimerActive(false);
      setTimeout(() => setScreen(SCREENS.WIN), 400);
    }
  }, [triggerFlash]); // stable — reads live values through refs

  // ── keyboard controls ─────────────────────────────────────────────
  useEffect(() => {
    if (screen !== SCREENS.GAME) return;
    const MAP = { "1":0, a:0, A:0, "2":1, s:1, S:1, "3":2, d:2, D:2 };
    const handler = (e) => {
      if (e.key === "Escape") { setSelectedPole(null); return; }
      if (MAP[e.key] !== undefined) handlePoleClick(MAP[e.key]);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [screen, handlePoleClick]);

  // ── helpers ───────────────────────────────────────────────────────
  const startGame = (count) => {
    setDiskCount(count);
    setPoles(buildInitialPoles(count));
    setSelectedPole(null);
    setFlashPole(null);
    setMoves(0);
    setSeconds(0);
    setTimerActive(true);
    setCheckInShown(false);
    setShowCheckIn(false);
    setScreen(SCREENS.GAME);
  };

  const playAgain      = () => setScreen(SCREENS.SETUP);
  const requestMenu    = () => setPendingConfirm("menu");
  const requestRestart = () => setPendingConfirm("restart");
  const cancelConfirm  = () => setPendingConfirm(null);

  const resolveConfirm = () => {
    if (pendingConfirm === "menu") {
      setTimerActive(false);
      setSelectedPole(null);
      setScreen(SCREENS.SETUP);
    } else if (pendingConfirm === "restart") {
      setPoles(buildInitialPoles(diskCountRef.current));
      setSelectedPole(null);
      setFlashPole(null);
      setMoves(0);
      setSeconds(0);
      setTimerActive(true);
      setCheckInShown(false);
      setShowCheckIn(false);
    }
    setPendingConfirm(null);
  };

  // ── render ────────────────────────────────────────────────────────
  return (
    <div className="app">
      <div className="scanlines" />

      {screen === SCREENS.SPLASH && <Splash onDismiss={dismissSplash} />}

      {screen === SCREENS.SETUP && (
        <Setup diskCount={diskCount} onStart={startGame} />
      )}

      {idleNotice && (
        <div className="idle-toast">
          Returned to the menu after a few quiet minutes. Pick up whenever you are ready.
        </div>
      )}

      {screen === SCREENS.GAME && (
        <GameBoard
          poles={poles}
          diskCount={diskCount}
          moves={moves}
          optimalMoves={optimalMoves}
          seconds={seconds}
          selectedPole={selectedPole}
          flashPole={flashPole}
          onPoleClick={handlePoleClick}
          onMenuClick={requestMenu}
          onRestartClick={requestRestart}
        />
      )}

      {screen === SCREENS.WIN && (
        <WinScreen
          diskCount={diskCount}
          moves={moves}
          optimalMoves={optimalMoves}
          seconds={seconds}
          onPlayAgain={playAgain}
        />
      )}

      {pendingConfirm === "menu" && (
        <ConfirmDialog
          message="Leave this run and return to the menu? Your progress on this board will be lost."
          onConfirm={resolveConfirm}
          onCancel={cancelConfirm}
        />
      )}

      {pendingConfirm === "restart" && (
        <ConfirmDialog
          message="Restart this puzzle from the beginning?"
          onConfirm={resolveConfirm}
          onCancel={cancelConfirm}
        />
      )}

      {showCheckIn && (
        <ConfirmDialog
          message="You have been solving for five minutes. Keep going, or stop here and return to the menu?"
          confirmLabel="RETURN TO MENU"
          cancelLabel="KEEP GOING"
          onConfirm={() => {
            setShowCheckIn(false);
            setTimerActive(false);
            setSelectedPole(null);
            setScreen(SCREENS.SETUP);
          }}
          onCancel={() => setShowCheckIn(false)}
        />
      )}
    </div>
  );
}



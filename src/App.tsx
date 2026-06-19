import "./App.css";
import pomochan from "./assets/pomochan.png";
import { invoke } from "@tauri-apps/api/core";
import { listen, Event } from "@tauri-apps/api/event";
import { useEffect, useEffectEvent, useState } from "react";

// 25 min
const TIMER_DURATION_SECS = 60 * 25;

function timeString(seconds: number) {
  const minutesStr = Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0");
  const secondsStr = (seconds % 60).toString().padStart(2, "0");

  return `${minutesStr}:${secondsStr}`;
}

function App() {
  const [timer, setTimer] = useState(TIMER_DURATION_SECS);
  const [showTimer, setShowTimer] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  // ===============================
  // Start and Stop handlers
  // ===============================
  const startTimer = () => {
    setShowTimer(true);
    setIsAnimating(true);
    setTimer(TIMER_DURATION_SECS);
    invoke("start_timer");
  };

  const stopTimer = () => {
    setShowTimer(false);
    invoke("stop_timer");
  };

  // ===========================================
  // Wait for the stop timer animation to finish
  // before removing the animating state.
  // ===========================================
  const stopAnimating = useEffectEvent(() => setIsAnimating(false));

  useEffect(() => {
    let timerId = 0;

    if (!showTimer) {
      timerId = setTimeout(stopAnimating, 300);
    }

    return () => clearTimeout(timerId);
  }, [showTimer]);

  // ============================================================
  // Update the timer display when a timer "tick" event is fired.
  // ============================================================
  const updateTimer = (event: Event<number>) => {
    setTimer(event.payload);
  };

  useEffect(() => {
    const unlisten_tick_event = listen("tick", updateTimer);
    const unlisten_stop_event = listen("stop_timer", () => setShowTimer(false));

    return () => {
      unlisten_tick_event.then((cleanup) => cleanup());
      unlisten_stop_event.then((cleanup) => cleanup());
      stopTimer();
    };
  }, []);

  // ===============================
  // Toggle timer on space key press
  // ===============================
  const onSpacePress = useEffectEvent((ev: KeyboardEvent) => {
    if (ev.key !== " ") return;

    if (showTimer) {
      stopTimer();
    } else {
      startTimer();
    }
  });

  useEffect(() => {
    document.addEventListener("keyup", onSpacePress);
    return () => document.removeEventListener("keyup", onSpacePress);
  }, []);

  // ===============================
  // Set timer CSS class
  // ===============================
  let timerClassName = "timer";
  if (isAnimating) timerClassName += " timer--animating";

  return (
    <main>
      <div className={timerClassName}>
        {!showTimer && (
          <button className="timer__start" onClick={startTimer}>
            <PlayIcon /> Start Timer
          </button>
        )}
        {showTimer && (
          <>
            <div className="timer__time">{timeString(timer)}</div>
            <button className="timer__stop" onClick={stopTimer}>
              <StopIcon /> Stop Timer
            </button>
          </>
        )}
      </div>
      <div className="pomochan">
        <img width={190} src={pomochan} alt="Pomochan" />
      </div>
    </main>
  );
}

function PlayIcon() {
  return (
    <svg
      className="icon icon-play"
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg
      className="icon icon-stop"
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="18" height="18" x="3" y="3" rx="2" />
    </svg>
  );
}

export default App;

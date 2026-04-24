import { useState, useEffect, useRef } from 'react';

export function Countdown({ targetDate }) {
  const [time, setTime] = useState(getTimeLeft(targetDate));
  const rafRef = useRef(null);

  useEffect(() => {
    const tick = () => {
      setTime(getTimeLeft(targetDate));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [targetDate]);

  const { hours, minutes, seconds } = time;

  return (
    <div className="countdown" aria-label="Time until next draw">
      <Unit value={hours}   label="Hours"   />
      <span className="countdown-sep">:</span>
      <Unit value={minutes} label="Minutes" />
      <span className="countdown-sep">:</span>
      <Unit value={seconds} label="Seconds" />
    </div>
  );
}

function Unit({ value, label }) {
  return (
    <div className="countdown-unit">
      <span className="countdown-value mono">{String(value).padStart(2, '0')}</span>
      <span className="countdown-label">{label}</span>
    </div>
  );
}

function getTimeLeft(target) {
  const diff = Math.max(0, target - Date.now());
  const totalSec = Math.floor(diff / 1000);
  return {
    hours:   Math.floor(totalSec / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: totalSec % 60,
  };
}

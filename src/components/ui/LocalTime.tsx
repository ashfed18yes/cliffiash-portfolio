import { useEffect, useState } from 'react';

const clock = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' });

/** The time where Ankit is, so visitors abroad know when to call. */
export function LocalTime() {
  const [time, setTime] = useState(() => clock.format(new Date()));
  useEffect(() => {
    const timer = window.setInterval(() => setTime(clock.format(new Date())), 5000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <p className="local-time">
      <time>{time}</time> in Jaipur
    </p>
  );
}

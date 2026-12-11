import { useEffect, useState } from "react";

export function useRegistrationClosed(deadline) {
  const [closedDeadline, setClosedDeadline] = useState(null);

  useEffect(() => {
    const closesAt = Date.parse(deadline);
    if (!Number.isFinite(closesAt)) return;

    let timer;
    function scheduleCheck() {
      const remaining = closesAt - Date.now();
      if (remaining <= 0) {
        setClosedDeadline(deadline);
      } else {
        timer = setTimeout(scheduleCheck, Math.min(remaining, 2_147_483_647));
      }
    }

    scheduleCheck();
    return () => clearTimeout(timer);
  }, [deadline]);

  return Boolean(deadline && closedDeadline === deadline);
}

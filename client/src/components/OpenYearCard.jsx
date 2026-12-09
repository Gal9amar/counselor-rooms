import React, { useEffect, useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { getCalendarYear, setCalendarYear } from '../services/api';
import { handleAdminDenied } from '../services/adminAuth';

// One global switch: opens the next year in the room date picker for ALL rooms at once.
export default function OpenYearCard() {
  const thisYear = new Date().getFullYear();
  const [maxYear, setMaxYear] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    getCalendarYear().then(d => setMaxYear(Math.max(thisYear, d?.maxYear || thisYear))).catch(() => setMaxYear(thisYear));
  }, [thisYear]);

  const open = async () => {
    const next = maxYear + 1;
    setBusy(true); setMsg('');
    try {
      const d = await setCalendarYear(next);
      setMaxYear(d.maxYear);
      setMsg(`שנת ${d.maxYear} נפתחה בכל החדרים`);
    } catch (e) {
      if (handleAdminDenied && handleAdminDenied(e)) return;
      setMsg(e?.response?.data?.error || 'לא הצלחנו להשלים את הפעולה. נסו שוב.');
    } finally { setBusy(false); }
  };

  return (
    <div className="card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-sm text-gray-700">
        <CalendarPlus size={18} className="text-green-600" />
        <span>יומן פתוח עד שנת <b>{maxYear ?? '…'}</b> (בכל החדרים)</span>
      </div>
      <div className="flex items-center gap-3">
        {msg && <span className="text-xs text-gray-500">{msg}</span>}
        <button onClick={open} disabled={busy || maxYear === null} className="btn-secondary text-sm px-3 py-2 disabled:opacity-50">
          {busy ? 'פותח...' : `פתיחת שנה ${maxYear === null ? '' : maxYear + 1}`}
        </button>
      </div>
    </div>
  );
}

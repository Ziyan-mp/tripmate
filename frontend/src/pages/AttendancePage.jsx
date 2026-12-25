import { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  Search,
  Users,
  CheckCircle2,
  XCircle,
  Download,
  FileSpreadsheet,
  Table2,
  Send,
  Clock,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function AttendancePage() {
  const { activeTripId, isCoordinator } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('mark'); // 'mark' | 'summary'
  const [destinations, setDestinations] = useState([]);
  const [selectedDestId, setSelectedDestId] = useState(null);
  const [attData, setAttData] = useState(null);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [search, setSearch] = useState('');
  const [markUnselectedAbsent, setMarkUnselectedAbsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeTripId) return;
    setLoading(true);
    api
      .get(`/destinations?trip_id=${activeTripId}`)
      .then((list) => {
        setDestinations(list);
        if (list.length && !selectedDestId) {
          setSelectedDestId(list[0].id);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [activeTripId]);

  const loadDestinationAttendance = async (destId) => {
    if (!activeTripId || !destId) return;
    try {
      const res = await api.get(`/trips/${activeTripId}/attendance/${destId}`);
      setAttData(res);
      const alreadyPresent = new Set(
        res.students.filter((s) => s.status === 'present').map((s) => s.user_id)
      );
      setSelectedIds(alreadyPresent);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const loadSummary = async () => {
    if (!activeTripId) return;
    try {
      const res = await api.get(`/trips/${activeTripId}/attendance-summary`);
      setSummary(res);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  useEffect(() => {
    if (selectedDestId && tab === 'mark') {
      loadDestinationAttendance(selectedDestId);
    }
  }, [selectedDestId, activeTripId, tab]);

  useEffect(() => {
    if (tab === 'summary') {
      loadSummary();
    }
  }, [tab, activeTripId]);

  const filteredStudents = useMemo(() => {
    const list = attData?.students || [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (s) => s.name.toLowerCase().includes(q) || s.register_number.toLowerCase().includes(q)
    );
  }, [attData, search]);

  const toggleStudent = (userId) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  const selectAll = () => {
    setSelectedIds(new Set((attData?.students || []).map((s) => s.user_id)));
  };

  const deselectAll = () => {
    setSelectedIds(new Set());
  };

  const totalCount = attData?.students?.length || 0;
  const presentCount = selectedIds.size;
  const absentCount = Math.max(0, totalCount - presentCount);
  const pct = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

  const handleSubmit = async () => {
    if (!selectedDestId || !activeTripId) return;
    setSubmitting(true);
    try {
      const res = await api.post('/attendance/bulk', {
        trip_id: activeTripId,
        destination_id: selectedDestId,
        present_user_ids: Array.from(selectedIds),
        mark_unselected_absent: markUnselectedAbsent || isCoordinator,
      });
      showToast(res.message || 'Attendance submitted!');
      loadDestinationAttendance(selectedDestId);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCoordinatorToggle = async (student) => {
    if (!isCoordinator || !student.attendance_id) return;
    const nextStatus = student.status === 'present' ? 'absent' : 'present';
    try {
      await api.put(`/attendance/${student.attendance_id}`, { status: nextStatus });
      showToast(`${student.name} updated to ${nextStatus}`);
      loadDestinationAttendance(selectedDestId);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleExport = async (format) => {
    try {
      await api.download(
        `/trips/${activeTripId}/attendance-export?format=${format}`,
        `TripMate_Attendance.${format}`
      );
      showToast(`Attendance exported as ${format.toUpperCase()}!`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading attendance module..." />;

  if (!destinations.length) {
    return (
      <EmptyState
        icon={CheckSquare}
        title="No destinations added yet"
        description="Once the coordinator adds destinations to this trip, you can mark attendance for yourself and friends at each stop."
      />
    );
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-charcoal">Attendance</h2>
          <p className="text-sm text-charcoal/65">
            Select yourself and friends who are present at each stop
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="flex bg-white p-1 rounded-2xl border border-forest-100 shadow-soft">
          <button
            onClick={() => setTab('mark')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              tab === 'mark' ? 'bg-forest-700 text-white' : 'text-charcoal/70 hover:text-charcoal'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5" /> Mark Attendance
          </button>
          <button
            onClick={() => setTab('summary')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
              tab === 'summary' ? 'bg-forest-700 text-white' : 'text-charcoal/70 hover:text-charcoal'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" /> Summary Report
          </button>
        </div>
      </div>

      {tab === 'mark' ? (
        <>
          {/* Destination Picker */}
          <div className="bg-white rounded-3xl p-4 sm:p-5 border border-forest-100 shadow-soft">
            <label className="block text-xs font-bold uppercase tracking-wider text-forest-700 mb-2">
              Current Destination
            </label>
            <select
              value={selectedDestId || ''}
              onChange={(e) => setSelectedDestId(Number(e.target.value))}
              className="w-full px-4 py-3 rounded-2xl border border-forest-200 bg-cream/60 text-sm font-semibold text-charcoal focus:outline-none focus:ring-2 focus:ring-forest-600"
            >
              {destinations.map((d) => (
                <option key={d.id} value={d.id}>
                  Day {d.day_number} · Stop {d.visit_order}: {d.name} ({d.city})
                </option>
              ))}
            </select>

            {/* Stats Row */}
            <div className="grid grid-cols-3 gap-2.5 mt-4">
              <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3 text-center">
                <p className="text-xl font-bold text-emerald-700">{presentCount}</p>
                <p className="text-[11px] font-semibold text-emerald-800/75">Selected Present</p>
              </div>
              <div className="bg-red-50 border border-red-100 rounded-2xl p-3 text-center">
                <p className="text-xl font-bold text-red-600">{absentCount}</p>
                <p className="text-[11px] font-semibold text-red-700/75">Not Selected</p>
              </div>
              <div className="bg-forest-50 border border-forest-100 rounded-2xl p-3 text-center">
                <p className="text-xl font-bold text-forest-700">{pct}%</p>
                <p className="text-[11px] font-semibold text-forest-800/75">Attendance</p>
              </div>
            </div>
          </div>

          {/* Search & Bulk Select Controls */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-charcoal/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student name or register number..."
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-forest-100 text-sm focus:outline-none focus:ring-2 focus:ring-forest-600"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={selectAll}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-2xl bg-forest-50 text-forest-700 hover:bg-forest-100 text-xs font-bold transition"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={deselectAll}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-2xl bg-white border border-forest-100 text-charcoal/70 hover:bg-cream text-xs font-bold transition"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Student Checkbox List */}
          <div className="bg-white rounded-3xl border border-forest-100 shadow-soft overflow-hidden divide-y divide-forest-50">
            {filteredStudents.length === 0 ? (
              <div className="p-8 text-center text-sm text-charcoal/60">No matching students found.</div>
            ) : (
              filteredStudents.map((stu) => {
                const checked = selectedIds.has(stu.user_id);
                return (
                  <div
                    key={stu.user_id}
                    onClick={() => toggleStudent(stu.user_id)}
                    className={`flex items-center gap-3.5 px-4 sm:px-5 py-3.5 cursor-pointer transition select-none ${
                      checked ? 'bg-forest-50/70' : 'hover:bg-cream/60'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {}}
                      className="w-5 h-5 rounded accent-forest-700 cursor-pointer shrink-0"
                    />
                    <div className="w-9 h-9 rounded-full bg-forest-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                      {stu.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-charcoal truncate">{stu.name}</p>
                      <p className="text-[11px] text-charcoal/55 flex flex-wrap items-center gap-x-2">
                        <span>{stu.register_number}</span>
                        {stu.marked_by_name && (
                          <span className="inline-flex items-center gap-1 text-forest-600">
                            · <Clock className="w-3 h-3" /> marked by {stu.marked_by_name}
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {stu.status === 'present' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Saved
                        </span>
                      ) : stu.status === 'absent' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-100 text-red-700 text-[11px] font-bold">
                          <XCircle className="w-3.5 h-3.5" /> Absent
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-cream text-charcoal/50 text-[11px] font-medium">
                          Unmarked
                        </span>
                      )}
                      {isCoordinator && stu.attendance_id && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCoordinatorToggle(stu);
                          }}
                          className="text-[10px] px-2 py-1 rounded-lg border border-sunset-300 text-sunset-600 hover:bg-sunset-50 font-semibold"
                        >
                          Flip
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Sticky Submit Bar */}
          <div className="bg-white rounded-2xl p-4 border border-forest-200 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs text-charcoal/75 cursor-pointer">
              <input
                type="checkbox"
                checked={markUnselectedAbsent || isCoordinator}
                disabled={isCoordinator}
                onChange={(e) => setMarkUnselectedAbsent(e.target.checked)}
                className="rounded accent-forest-700"
              />
              <span>Mark unselected students as Absent {isCoordinator ? '(coordinator default)' : '(leave unchecked if only marking your friend group)'}</span>
            </label>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="px-6 py-3 rounded-xl bg-forest-700 hover:bg-forest-800 disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-soft shrink-0 transition"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Saving...' : `Submit Attendance (${presentCount})`}
            </button>
          </div>
        </>
      ) : (
        /* Summary Matrix Tab */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl p-4 border border-forest-100 shadow-soft">
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-forest-700" />
              <div>
                <p className="text-sm font-bold text-charcoal">Destination-wise Attendance Matrix</p>
                <p className="text-xs text-charcoal/60">
                  {summary?.rows?.length || 0} students across {summary?.destinations?.length || 0} destinations
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleExport('csv')}
                className="px-3.5 py-2 rounded-xl bg-forest-50 text-forest-700 hover:bg-forest-100 text-xs font-bold flex items-center gap-1.5 transition"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
              <button
                onClick={() => handleExport('xlsx')}
                className="px-3.5 py-2 rounded-xl bg-forest-700 text-white hover:bg-forest-800 text-xs font-bold flex items-center gap-1.5 transition"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Excel (.xlsx)
              </button>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-forest-100 shadow-soft overflow-x-auto">
            {!summary ? (
              <LoadingSpinner label="Building report..." />
            ) : (
              <table className="w-full text-left text-xs sm:text-sm min-w-[600px]">
                <thead className="bg-forest-700 text-white">
                  <tr>
                    <th className="px-4 py-3 font-semibold sticky left-0 bg-forest-700">Student Name</th>
                    {summary.destinations.map((d) => (
                      <th key={d.id} className="px-3 py-3 font-semibold text-center max-w-[130px]">
                        <span className="line-clamp-2 leading-tight">{d.name.split('(')[0].trim()}</span>
                      </th>
                    ))}
                    <th className="px-4 py-3 font-semibold text-center">%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-forest-50">
                  {summary.rows.map((r) => (
                    <tr key={r.user_id} className="hover:bg-cream/60">
                      <td className="px-4 py-3 sticky left-0 bg-white">
                        <p className="font-semibold text-charcoal">{r.name}</p>
                        <p className="text-[11px] text-charcoal/55">{r.register_number}</p>
                      </td>
                      {summary.destinations.map((d) => {
                        const st = r.statuses[String(d.id)];
                        return (
                          <td key={d.id} className="px-3 py-3 text-center">
                            <span
                              className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                st === 'present'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-red-50 text-red-600'
                              }`}
                            >
                              {st === 'present' ? 'Present' : 'Absent'}
                            </span>
                          </td>
                        );
                      })}
                      <td className="px-4 py-3 text-center font-bold text-forest-700">
                        {r.percentage}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

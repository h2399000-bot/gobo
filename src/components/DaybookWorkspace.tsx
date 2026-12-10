import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Square,
  Trash2,
} from 'lucide-react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  formatKoreanDate,
  formatMinutes,
  getTodayKey,
  shiftDateKey,
} from '../lib/date';
import {
  createPomodoroLog,
  createStudyLog,
  createTask,
  removePomodoroLog,
  removeStudyLog,
  removeTask,
  saveDayNote,
  toggleTaskCompleted,
} from '../lib/firestoreApi';
import {
  LIMITS,
  SUBJECTS,
  type DayNote,
  type Family,
  type FamilyMember,
  type Mood,
  type NavSection,
  type PomodoroLog,
  type Role,
  type Stamp,
  type StudyLog,
  type StudyTask,
  type Subject,
  type UserProfile,
} from '../types';
import { DayNoteCard } from './DayNoteCard';
import { FamilySettingsPanel } from './FamilySettingsPanel';
import { PomodoroTimer } from './PomodoroTimer';
import { StudyLogModal } from './StudyLogModal';
import { WeeklyChart } from './WeeklyChart';

interface DaybookWorkspaceProps {
  uid: string;
  userProfile: UserProfile;
  familyId: string;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  studyModalOpen: boolean;
  onOpenStudyModal: () => void;
  onCloseStudyModal: () => void;
  onSignOut: () => Promise<void>;
  onLeftFamily: () => void;
}

export function DaybookWorkspace({
  uid,
  userProfile,
  familyId,
  activeSection,
  onSelectSection,
  studyModalOpen,
  onOpenStudyModal,
  onCloseStudyModal,
  onSignOut,
  onLeftFamily,
}: DaybookWorkspaceProps) {
  const [dateKey, setDateKey] = useState<string>(getTodayKey);
  const [family, setFamily] = useState<Family | null>(null);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [studyLogs, setStudyLogs] = useState<StudyLog[]>([]);
  const [pomodoroLogs, setPomodoroLogs] = useState<PomodoroLog[]>([]);
  const [dayNotes, setDayNotes] = useState<DayNote[]>([]);
  const [loading, setLoading] = useState(true);

  // Quick task creation state
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskSubject, setNewTaskSubject] = useState<Subject>('수학');
  const [newTaskMinutes, setNewTaskMinutes] = useState(30);
  const [addingTask, setAddingTask] = useState(false);

  // Pre-filled modal state when copying from task or pomodoro
  const [modalPreset, setModalPreset] = useState<{
    subject: Subject;
    minutes: number;
    memo: string;
  }>({ subject: '수학', minutes: 30, memo: '' });

  useEffect(() => {
    setLoading(true);
    const familyPath = `families/${familyId}`;
    const unsubFamily = onSnapshot(
      doc(db, 'families', familyId),
      (snap) => {
        if (snap.exists()) {
          setFamily(snap.data() as Family);
        } else {
          setFamily(null);
        }
        setLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, familyPath);
      },
    );

    const membersPath = `families/${familyId}/members`;
    const unsubMembers = onSnapshot(
      query(collection(db, 'families', familyId, 'members'), where('familyId', '==', familyId), limit(20)),
      (snap) => {
        setMembers(snap.docs.map((d) => d.data() as FamilyMember));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, membersPath);
      },
    );

    const tasksPath = `families/${familyId}/tasks`;
    const unsubTasks = onSnapshot(
      query(collection(db, 'families', familyId, 'tasks'), where('familyId', '==', familyId), limit(200)),
      (snap) => {
        setTasks(snap.docs.map((d) => d.data() as StudyTask));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, tasksPath);
      },
    );

    const logsPath = `families/${familyId}/studyLogs`;
    const unsubLogs = onSnapshot(
      query(collection(db, 'families', familyId, 'studyLogs'), where('familyId', '==', familyId), limit(200)),
      (snap) => {
        setStudyLogs(snap.docs.map((d) => d.data() as StudyLog));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, logsPath);
      },
    );

    const pomoPath = `families/${familyId}/pomodoroLogs`;
    const unsubPomo = onSnapshot(
      query(collection(db, 'families', familyId, 'pomodoroLogs'), where('familyId', '==', familyId), limit(150)),
      (snap) => {
        setPomodoroLogs(snap.docs.map((d) => d.data() as PomodoroLog));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, pomoPath);
      },
    );

    const notesPath = `families/${familyId}/dayNotes`;
    const unsubNotes = onSnapshot(
      query(collection(db, 'families', familyId, 'dayNotes'), where('familyId', '==', familyId), limit(60)),
      (snap) => {
        setDayNotes(snap.docs.map((d) => d.data() as DayNote));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, notesPath);
      },
    );

    return () => {
      unsubFamily();
      unsubMembers();
      unsubTasks();
      unsubLogs();
      unsubPomo();
      unsubNotes();
    };
  }, [familyId]);

  const currentMember = useMemo(
    () => members.find((m) => m.uid === uid) || null,
    [members, uid],
  );
  const currentRole: Role = currentMember?.role ?? userProfile.role ?? 'parent';
  const currentDisplayName = currentMember?.displayName ?? userProfile.displayName;

  const dayTasks = useMemo(
    () => tasks.filter((t) => t.dateKey === dateKey),
    [tasks, dateKey],
  );
  const dayStudyLogs = useMemo(
    () => studyLogs.filter((l) => l.dateKey === dateKey),
    [studyLogs, dateKey],
  );
  const dayPomodoroLogs = useMemo(
    () => pomodoroLogs.filter((p) => p.dateKey === dateKey),
    [pomodoroLogs, dateKey],
  );
  const currentDayNote = useMemo(
    () => dayNotes.find((n) => n.dateKey === dateKey) ?? null,
    [dayNotes, dateKey],
  );

  const totalStudyMinutes = dayStudyLogs.reduce((sum, l) => sum + l.minutes, 0);
  const totalPomodoroMinutes = dayPomodoroLogs.reduce((sum, p) => sum + p.focusMinutes, 0);
  const completedTasksCount = dayTasks.filter((t) => t.completed).length;
  const dailyGoal = family?.dailyGoalMinutes ?? 120;
  const goalPct = Math.min(100, Math.round((totalStudyMinutes / Math.max(1, dailyGoal)) * 100));

  async function handleAddTask(e: FormEvent) {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    setAddingTask(true);
    try {
      await createTask({
        familyId,
        dateKey,
        title: newTaskTitle,
        subject: newTaskSubject,
        targetMinutes: newTaskMinutes,
        assignedBy: currentRole,
        authorId: uid,
      });
      setNewTaskTitle('');
    } finally {
      setAddingTask(false);
    }
  }

  function openLogWithPreset(subject: Subject, minutes: number, memo: string) {
    setModalPreset({ subject, minutes, memo });
    onOpenStudyModal();
  }

  async function handleSaveDayNote(payload: {
    childMood: Mood;
    childReflection: string;
    parentPraise: string;
    stamp: Stamp;
  }) {
    await saveDayNote({
      familyId,
      dateKey,
      existingNote: currentDayNote,
      childMood: payload.childMood,
      childReflection: payload.childReflection,
      parentPraise: payload.parentPraise,
      stamp: payload.stamp,
      updatedBy: uid,
    });
  }

  if (loading || !family) {
    return (
      <main className="max-w-[1280px] mx-auto px-4 sm:px-8 py-10 space-y-6">
        <div className="h-12 bg-white border border-zinc-200 rounded-xl animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-24 bg-white border border-zinc-200 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-72 bg-white border border-zinc-200 rounded-xl animate-pulse" />
      </main>
    );
  }

  const isToday = dateKey === getTodayKey();

  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-8 py-8 space-y-6">
      {/* Contextual Header & Date Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-zinc-200">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">{family.name}</h1>
          <p className="mt-1 text-xs text-zinc-500">
            {currentDisplayName} ({currentRole === 'parent' ? family.parentName : family.childName})
            {' · '}초대 코드 <span className="font-mono-num text-zinc-700">{family.inviteCode}</span>
            {' · '}하루 목표 <span className="font-mono-num">{formatMinutes(dailyGoal)}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDateKey((d) => shiftDateKey(d, -1))}
            aria-label="이전 날짜"
            className="p-2 bg-white border border-zinc-200 hover:bg-zinc-50 rounded-lg text-zinc-700 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-3 py-2 text-sm font-semibold text-zinc-900 bg-white border border-zinc-200 rounded-lg font-mono-num whitespace-nowrap">
            {formatKoreanDate(dateKey)}
          </span>
          <button
            type="button"
            onClick={() => setDateKey((d) => shiftDateKey(d, 1))}
            aria-label="다음 날짜"
            className="p-2 bg-white border border-zinc-200 hover:bg-zinc-50 rounded-lg text-zinc-700 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          {!isToday && (
            <button
              type="button"
              onClick={() => setDateKey(getTodayKey())}
              className="px-3 py-2 text-xs font-medium text-blue-800 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer whitespace-nowrap"
            >
              오늘로
            </button>
          )}
          <input
            type="date"
            value={dateKey}
            onChange={(e) => {
              if (e.target.value) setDateKey(e.target.value);
            }}
            aria-label="날짜 직접 선택"
            className="px-2.5 py-1.5 text-xs font-mono-num bg-white border border-zinc-200 rounded-lg text-zinc-700"
          />
        </div>
      </div>

      {/* 4-column Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-5">
          <p className="text-xs text-zinc-500">오늘 공부 시간</p>
          <p className="mt-1.5 text-2xl font-bold font-mono-num text-zinc-900">
            {formatMinutes(totalStudyMinutes)}
          </p>
          <p className="mt-1 text-xs text-zinc-500 font-mono-num">
            직접 기록 {dayStudyLogs.length}건
          </p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-5">
          <p className="text-xs text-zinc-500">목표 달성률</p>
          <p className="mt-1.5 text-2xl font-bold font-mono-num text-blue-800">
            {goalPct}%
          </p>
          <div className="mt-2 w-full h-1.5 bg-zinc-100 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all ${
                goalPct >= 100 ? 'bg-emerald-600' : 'bg-blue-800'
              }`}
              style={{ width: `${goalPct}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-5">
          <p className="text-xs text-zinc-500">공부 계획 완료</p>
          <p className="mt-1.5 text-2xl font-bold font-mono-num text-zinc-900">
            {completedTasksCount} / {dayTasks.length}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {dayTasks.length === 0
              ? '오늘 계획을 추가해 보세요'
              : completedTasksCount === dayTasks.length
                ? '모든 계획 완료'
                : `${dayTasks.length - completedTasksCount}개 남음`}
          </p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-5">
          <p className="text-xs text-zinc-500">뽀모도로 타이머</p>
          <p className="mt-1.5 text-2xl font-bold font-mono-num text-zinc-900">
            {totalPomodoroMinutes}분
          </p>
          <p className="mt-1 text-xs text-zinc-500 font-mono-num">
            {dayPomodoroLogs.length}회 · 공부 시간 미합산
          </p>
        </div>
      </div>

      {/* Main Content By Section */}
      {activeSection === 'today' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Tasks + Study Logs */}
          <div className="lg:col-span-7 space-y-6">
            {/* Study Checklist */}
            <section className="bg-white border border-zinc-200 rounded-xl p-6">
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-zinc-100">
                <h2 className="text-lg font-bold text-zinc-900">오늘의 공부 계획</h2>
                <span className="text-xs font-mono-num text-zinc-500">
                  {completedTasksCount} / {dayTasks.length} 완료
                </span>
              </div>

              <form onSubmit={handleAddTask} className="mt-4 flex flex-col sm:flex-row gap-2">
                <select
                  value={newTaskSubject}
                  onChange={(e) => setNewTaskSubject(e.target.value as Subject)}
                  aria-label="과목 선택"
                  className="px-3 py-2 text-sm bg-white border border-zinc-300 rounded-lg text-zinc-800 shrink-0"
                >
                  {SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  maxLength={LIMITS.TASK_TITLE_MAX}
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="할 공부 내용을 적어 주세요 (예: 수학 익힘책 20쪽)"
                  className="flex-1 px-3.5 py-2 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
                />
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    type="number"
                    min={LIMITS.TASK_MIN_MINUTES}
                    max={LIMITS.TASK_MAX_MINUTES}
                    value={newTaskMinutes}
                    onChange={(e) => setNewTaskMinutes(Number(e.target.value))}
                    aria-label="목표 분"
                    className="w-16 px-2.5 py-2 text-sm font-mono-num bg-white border border-zinc-300 rounded-lg"
                  />
                  <span className="text-xs text-zinc-500">분</span>
                  <button
                    type="submit"
                    disabled={addingTask}
                    className="inline-flex items-center gap-1 px-3.5 py-2 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 disabled:opacity-60 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    추가
                  </button>
                </div>
              </form>

              {dayTasks.length === 0 ? (
                <div className="mt-6 py-8 text-center border border-dashed border-zinc-200 rounded-lg">
                  <p className="text-sm text-zinc-500">
                    이 날의 공부 계획이 아직 없습니다. 위에서 오늘 할 공부를 추가해 보세요.
                  </p>
                </div>
              ) : (
                <ul className="mt-4 divide-y divide-zinc-100">
                  {dayTasks.map((task) => (
                    <li
                      key={task.id}
                      className="py-3.5 flex items-start justify-between gap-3 group"
                    >
                      <button
                        type="button"
                        onClick={() => void toggleTaskCompleted(task)}
                        className="flex items-start gap-3 text-left min-w-0 flex-1 cursor-pointer"
                      >
                        {task.completed ? (
                          <CheckSquare className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-5 h-5 text-zinc-400 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-medium ${
                              task.completed
                                ? 'line-through text-zinc-400'
                                : 'text-zinc-900'
                            }`}
                          >
                            {task.title}
                          </p>
                          <p className="mt-0.5 text-xs text-zinc-500 font-mono-num">
                            {task.subject} · 목표 {task.targetMinutes}분 ·{' '}
                            {task.assignedBy === 'parent' ? family.parentName : family.childName} 추가
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            openLogWithPreset(task.subject, task.targetMinutes, task.title)
                          }
                          className="px-2.5 py-1.5 text-xs font-medium text-blue-800 hover:bg-blue-50 rounded-md cursor-pointer whitespace-nowrap"
                        >
                          시간 기록
                        </button>
                        <button
                          type="button"
                          onClick={() => void removeTask(familyId, task.id)}
                          aria-label="계획 삭제"
                          className="p-1.5 text-zinc-400 hover:text-red-600 rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Manual Study Time Logs */}
            <section className="bg-white border border-zinc-200 rounded-xl p-6">
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-zinc-100">
                <div>
                  <h2 className="text-lg font-bold text-zinc-900">공부 시간 기록</h2>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    실제로 공부한 시간을 직접 입력해 누적합니다.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openLogWithPreset('수학', 30, '')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <Clock className="w-3.5 h-3.5" />
                  시간 추가
                </button>
              </div>

              {dayStudyLogs.length === 0 ? (
                <div className="mt-5 py-8 text-center border border-dashed border-zinc-200 rounded-lg">
                  <p className="text-sm text-zinc-500">
                    아직 기록된 공부 시간이 없습니다.
                  </p>
                  <button
                    type="button"
                    onClick={() => openLogWithPreset('수학', 30, '')}
                    className="mt-3 px-4 py-2 text-xs font-semibold text-blue-800 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
                  >
                    첫 공부 시간 기록하기
                  </button>
                </div>
              ) : (
                <ul className="mt-3 divide-y divide-zinc-100">
                  {dayStudyLogs.map((log) => (
                    <li
                      key={log.id}
                      className="py-3.5 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-zinc-900">
                            {log.subject}
                          </span>
                          <span className="text-sm font-bold font-mono-num text-blue-800">
                            {formatMinutes(log.minutes)}
                          </span>
                          <span className="text-xs text-zinc-500">
                            · {log.recordedByRole === 'parent' ? family.parentName : family.childName} 기록
                          </span>
                        </div>
                        {log.memo && (
                          <p className="mt-1 text-sm text-zinc-600 truncate">{log.memo}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => void removeStudyLog(familyId, log.id)}
                        aria-label="공부 기록 삭제"
                        className="p-1.5 text-zinc-400 hover:text-red-600 rounded-md cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Right Column: Day Note + Compact Pomodoro */}
          <div className="lg:col-span-5 space-y-6">
            <DayNoteCard
              dateKey={dateKey}
              parentName={family.parentName}
              childName={family.childName}
              note={currentDayNote}
              onSave={handleSaveDayNote}
            />

            <PomodoroTimer
              compact
              dateKey={dateKey}
              logs={pomodoroLogs}
              onRecordSession={async (label, focusMinutes) => {
                await createPomodoroLog({
                  familyId,
                  dateKey,
                  label,
                  focusMinutes,
                  authorId: uid,
                });
              }}
              onDeleteSession={async (id) => {
                await removePomodoroLog(familyId, id);
              }}
              onCopyToStudyLog={(pomo) =>
                openLogWithPreset('기타', pomo.focusMinutes, `[뽀모도로] ${pomo.label}`)
              }
            />
          </div>
        </div>
      )}

      {activeSection === 'pomodoro' && (
        <div className="max-w-2xl mx-auto">
          <PomodoroTimer
            dateKey={dateKey}
            logs={pomodoroLogs}
            onRecordSession={async (label, focusMinutes) => {
              await createPomodoroLog({
                familyId,
                dateKey,
                label,
                focusMinutes,
                authorId: uid,
              });
            }}
            onDeleteSession={async (id) => {
              await removePomodoroLog(familyId, id);
            }}
            onCopyToStudyLog={(pomo) =>
              openLogWithPreset('기타', pomo.focusMinutes, `[뽀모도로] ${pomo.label}`)
            }
          />
        </div>
      )}

      {activeSection === 'weekly' && (
        <WeeklyChart
          anchorDateKey={dateKey}
          dailyGoalMinutes={dailyGoal}
          studyLogs={studyLogs}
          onSelectDate={(dk) => {
            setDateKey(dk);
            onSelectSection('today');
          }}
        />
      )}

      {activeSection === 'settings' && (
        <FamilySettingsPanel
          uid={uid}
          family={family}
          members={members}
          currentRole={currentRole}
          currentDisplayName={currentDisplayName}
          onSignOut={onSignOut}
          onLeftFamily={onLeftFamily}
        />
      )}

      {/* Manual Study Log Modal */}
      <StudyLogModal
        key={`${dateKey}-${modalPreset.subject}-${modalPreset.minutes}-${modalPreset.memo}-${studyModalOpen}`}
        isOpen={studyModalOpen}
        dateKey={dateKey}
        defaultRole={currentRole}
        initialSubject={modalPreset.subject}
        initialMinutes={modalPreset.minutes}
        initialMemo={modalPreset.memo}
        onClose={onCloseStudyModal}
        onSubmit={async (payload) => {
          await createStudyLog({
            familyId,
            dateKey: payload.dateKey,
            subject: payload.subject,
            minutes: payload.minutes,
            memo: payload.memo,
            recordedByRole: currentRole,
            authorId: uid,
          });
        }}
      />
    </main>
  );
}

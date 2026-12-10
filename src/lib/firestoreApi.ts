import type { User } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  type DayNote,
  type Family,
  LIMITS,
  type Mood,
  type Role,
  type Stamp,
  type StudyLog,
  type StudyTask,
  type Subject,
  type UserProfile,
} from '../types';

function createShortId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${rand}`;
}

function generateInviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

function clampString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function clampNumber(value: number, min: number, max: number): number {
  const n = Math.round(Number(value) || 0);
  return Math.max(min, Math.min(max, n));
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const displayName =
      clampString(user.displayName || user.email?.split('@')[0] || '가족', LIMITS.DISPLAY_NAME_MAX) ||
      '가족';
    const profile: UserProfile = {
      uid: user.uid,
      displayName,
      familyId: '',
      role: 'parent',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profile);
    return {
      uid: user.uid,
      displayName,
      familyId: '',
      role: 'parent',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createFamilySpace(params: {
  uid: string;
  displayName: string;
  familyName: string;
  parentName: string;
  childName: string;
  role: Role;
  dailyGoalMinutes: number;
}): Promise<{ familyId: string; inviteCode: string }> {
  const familyId = createShortId('fam');
  const inviteCode = generateInviteCode();
  const safeFamilyName = clampString(params.familyName, LIMITS.FAMILY_NAME_MAX) || '우리집 하루공책';
  const safeParentName = clampString(params.parentName, LIMITS.PARENT_NAME_MAX) || '엄마';
  const safeChildName = clampString(params.childName, LIMITS.CHILD_NAME_MAX) || '아이';
  const safeDisplayName = clampString(params.displayName, LIMITS.DISPLAY_NAME_MAX) || '가족';
  const safeGoal = clampNumber(
    params.dailyGoalMinutes,
    LIMITS.DAILY_GOAL_MIN,
    LIMITS.DAILY_GOAL_MAX,
  );

  const path = `families/${familyId}`;
  try {
    const batch = writeBatch(db);
    const familyRef = doc(db, 'families', familyId);
    const memberRef = doc(db, 'families', familyId, 'members', params.uid);
    const inviteRef = doc(db, 'inviteLookup', inviteCode);
    const userRef = doc(db, 'users', params.uid);

    batch.set(familyRef, {
      id: familyId,
      name: safeFamilyName,
      ownerId: params.uid,
      inviteCode,
      parentName: safeParentName,
      childName: safeChildName,
      dailyGoalMinutes: safeGoal,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(memberRef, {
      uid: params.uid,
      familyId,
      displayName: safeDisplayName,
      role: params.role,
      inviteCode,
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(inviteRef, {
      inviteCode,
      familyId,
      familyName: safeFamilyName,
      ownerId: params.uid,
      createdAt: serverTimestamp(),
    });

    batch.update(userRef, {
      familyId,
      role: params.role,
      displayName: safeDisplayName,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return { familyId, inviteCode };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function joinFamilyByCode(params: {
  uid: string;
  displayName: string;
  inviteCode: string;
  role: Role;
}): Promise<{ ok: true; familyId: string; familyName: string } | { ok: false; reason: string }> {
  const code = params.inviteCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!/^[A-Z0-9]{6,10}$/.test(code)) {
    return { ok: false, reason: '초대 코드는 6~10자 영문 대문자와 숫자여야 합니다.' };
  }

  let lookupData: { familyId: string; familyName: string } | null = null;
  try {
    const lookupSnap = await getDoc(doc(db, 'inviteLookup', code));
    if (!lookupSnap.exists()) {
      return { ok: false, reason: '일치하는 가족 공책 초대 코드를 찾지 못했습니다.' };
    }
    lookupData = lookupSnap.data() as { familyId: string; familyName: string };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `inviteLookup/${code}`);
  }

  const familyId = lookupData.familyId;
  const safeDisplayName = clampString(params.displayName, LIMITS.DISPLAY_NAME_MAX) || '가족';

  try {
    const batch = writeBatch(db);
    const memberRef = doc(db, 'families', familyId, 'members', params.uid);
    const userRef = doc(db, 'users', params.uid);

    batch.set(memberRef, {
      uid: params.uid,
      familyId,
      displayName: safeDisplayName,
      role: params.role,
      inviteCode: code,
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.update(userRef, {
      familyId,
      role: params.role,
      displayName: safeDisplayName,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return { ok: true, familyId, familyName: lookupData.familyName };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `families/${familyId}/members/${params.uid}`);
  }
}

export async function updateFamilySettings(
  family: Family,
  updates: {
    name: string;
    parentName: string;
    childName: string;
    dailyGoalMinutes: number;
  },
): Promise<void> {
  const path = `families/${family.id}`;
  try {
    await updateDoc(doc(db, 'families', family.id), {
      name: clampString(updates.name, LIMITS.FAMILY_NAME_MAX) || family.name,
      parentName: clampString(updates.parentName, LIMITS.PARENT_NAME_MAX) || family.parentName,
      childName: clampString(updates.childName, LIMITS.CHILD_NAME_MAX) || family.childName,
      dailyGoalMinutes: clampNumber(
        updates.dailyGoalMinutes,
        LIMITS.DAILY_GOAL_MIN,
        LIMITS.DAILY_GOAL_MAX,
      ),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCurrentRole(
  familyId: string,
  uid: string,
  role: Role,
  displayName: string,
): Promise<void> {
  const safeName = clampString(displayName, LIMITS.DISPLAY_NAME_MAX) || '가족';
  const path = `families/${familyId}/members/${uid}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'families', familyId, 'members', uid), {
      role,
      displayName: safeName,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', uid), {
      role,
      displayName: safeName,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function leaveFamily(familyId: string, uid: string): Promise<void> {
  const path = `families/${familyId}/members/${uid}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'families', familyId, 'members', uid));
    batch.update(doc(db, 'users', uid), {
      familyId: '',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createTask(params: {
  familyId: string;
  dateKey: string;
  title: string;
  subject: Subject;
  targetMinutes: number;
  assignedBy: Role;
  authorId: string;
}): Promise<void> {
  const id = createShortId('tsk');
  const title = clampString(params.title, LIMITS.TASK_TITLE_MAX);
  if (!title) return;
  const path = `families/${params.familyId}/tasks/${id}`;
  try {
    await setDoc(doc(db, 'families', params.familyId, 'tasks', id), {
      id,
      familyId: params.familyId,
      dateKey: params.dateKey,
      title,
      subject: params.subject,
      targetMinutes: clampNumber(
        params.targetMinutes,
        LIMITS.TASK_MIN_MINUTES,
        LIMITS.TASK_MAX_MINUTES,
      ),
      completed: false,
      assignedBy: params.assignedBy,
      authorId: params.authorId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleTaskCompleted(task: StudyTask): Promise<void> {
  const path = `families/${task.familyId}/tasks/${task.id}`;
  try {
    await updateDoc(doc(db, 'families', task.familyId, 'tasks', task.id), {
      completed: !task.completed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeTask(familyId: string, taskId: string): Promise<void> {
  const path = `families/${familyId}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'families', familyId, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createStudyLog(params: {
  familyId: string;
  dateKey: string;
  subject: Subject;
  minutes: number;
  memo: string;
  recordedByRole: Role;
  authorId: string;
}): Promise<void> {
  const id = createShortId('log');
  const path = `families/${params.familyId}/studyLogs/${id}`;
  try {
    await setDoc(doc(db, 'families', params.familyId, 'studyLogs', id), {
      id,
      familyId: params.familyId,
      dateKey: params.dateKey,
      subject: params.subject,
      minutes: clampNumber(params.minutes, LIMITS.LOG_MIN_MINUTES, LIMITS.LOG_MAX_MINUTES),
      memo: clampString(params.memo, LIMITS.MEMO_MAX),
      recordedByRole: params.recordedByRole,
      authorId: params.authorId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateStudyLog(
  log: StudyLog,
  updates: { subject: Subject; minutes: number; memo: string },
): Promise<void> {
  const path = `families/${log.familyId}/studyLogs/${log.id}`;
  try {
    await updateDoc(doc(db, 'families', log.familyId, 'studyLogs', log.id), {
      subject: updates.subject,
      minutes: clampNumber(updates.minutes, LIMITS.LOG_MIN_MINUTES, LIMITS.LOG_MAX_MINUTES),
      memo: clampString(updates.memo, LIMITS.MEMO_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeStudyLog(familyId: string, logId: string): Promise<void> {
  const path = `families/${familyId}/studyLogs/${logId}`;
  try {
    await deleteDoc(doc(db, 'families', familyId, 'studyLogs', logId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createPomodoroLog(params: {
  familyId: string;
  dateKey: string;
  label: string;
  focusMinutes: number;
  authorId: string;
}): Promise<void> {
  const id = createShortId('pomo');
  const path = `families/${params.familyId}/pomodoroLogs/${id}`;
  const safeLabel = clampString(params.label, LIMITS.POMODORO_LABEL_MAX) || '집중 타이머';
  try {
    await setDoc(doc(db, 'families', params.familyId, 'pomodoroLogs', id), {
      id,
      familyId: params.familyId,
      dateKey: params.dateKey,
      label: safeLabel,
      focusMinutes: clampNumber(
        params.focusMinutes,
        LIMITS.POMO_MIN_MINUTES,
        LIMITS.POMO_MAX_MINUTES,
      ),
      authorId: params.authorId,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removePomodoroLog(familyId: string, pomodoroId: string): Promise<void> {
  const path = `families/${familyId}/pomodoroLogs/${pomodoroId}`;
  try {
    await deleteDoc(doc(db, 'families', familyId, 'pomodoroLogs', pomodoroId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveDayNote(params: {
  familyId: string;
  dateKey: string;
  existingNote: DayNote | null;
  childMood: Mood;
  childReflection: string;
  parentPraise: string;
  stamp: Stamp;
  updatedBy: string;
}): Promise<void> {
  const path = `families/${params.familyId}/dayNotes/${params.dateKey}`;
  const ref = doc(db, 'families', params.familyId, 'dayNotes', params.dateKey);
  const safeReflection = clampString(params.childReflection, LIMITS.NOTE_MAX);
  const safePraise = clampString(params.parentPraise, LIMITS.NOTE_MAX);

  try {
    if (!params.existingNote) {
      await setDoc(ref, {
        dateKey: params.dateKey,
        familyId: params.familyId,
        childMood: params.childMood,
        childReflection: safeReflection,
        parentPraise: safePraise,
        stamp: params.stamp,
        updatedBy: params.updatedBy,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        childMood: params.childMood,
        childReflection: safeReflection,
        parentPraise: safePraise,
        stamp: params.stamp,
        updatedBy: params.updatedBy,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

import { useState, type FormEvent } from 'react';
import { Check, Copy, LogOut } from 'lucide-react';
import {
  leaveFamily,
  updateCurrentRole,
  updateFamilySettings,
} from '../lib/firestoreApi';
import { LIMITS, type Family, type FamilyMember, type Role } from '../types';

interface FamilySettingsPanelProps {
  uid: string;
  family: Family;
  members: FamilyMember[];
  currentRole: Role;
  currentDisplayName: string;
  onSignOut: () => Promise<void>;
  onLeftFamily: () => void;
}

export function FamilySettingsPanel({
  uid,
  family,
  members,
  currentRole,
  currentDisplayName,
  onSignOut,
  onLeftFamily,
}: FamilySettingsPanelProps) {
  const [copied, setCopied] = useState(false);
  const [name, setName] = useState(family.name);
  const [parentName, setParentName] = useState(family.parentName);
  const [childName, setChildName] = useState(family.childName);
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(family.dailyGoalMinutes);
  const [myDisplayName, setMyDisplayName] = useState(currentDisplayName);
  const [myRole, setMyRole] = useState<Role>(currentRole);

  const [savingFamily, setSavingFamily] = useState(false);
  const [savingRole, setSavingRole] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(family.inviteCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  }

  async function handleSaveFamily(e: FormEvent) {
    e.preventDefault();
    setSavingFamily(true);
    setSavedMsg(null);
    try {
      await updateFamilySettings(family, {
        name,
        parentName,
        childName,
        dailyGoalMinutes,
      });
      setSavedMsg('공책 설정을 저장했습니다.');
    } finally {
      setSavingFamily(false);
    }
  }

  async function handleSaveMyRole(e: FormEvent) {
    e.preventDefault();
    setSavingRole(true);
    setSavedMsg(null);
    try {
      await updateCurrentRole(family.id, uid, myRole, myDisplayName);
      setSavedMsg('내 역할과 이름을 변경했습니다.');
    } finally {
      setSavingRole(false);
    }
  }

  async function handleLeave() {
    if (family.ownerId === uid) return;
    await leaveFamily(family.id, uid);
    onLeftFamily();
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <section className="lg:col-span-6 bg-white border border-zinc-200 rounded-xl p-6 space-y-6">
        <div>
          <h2 className="text-lg font-bold text-zinc-900">다른 기기에서 함께 쓰기</h2>
          <p className="mt-1 text-sm text-zinc-600 leading-relaxed">
            엄마 휴대폰과 아이 태블릿에서 각각 Google 로그인 후 아래 초대 코드를 입력하면 같은
            공책을 실시간으로 공유합니다.
          </p>
        </div>

        <div className="p-4 bg-[#F7F7F5] border border-zinc-200 rounded-xl flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-zinc-500">가족 초대 코드</p>
            <p className="mt-1 text-2xl font-bold font-mono-num tracking-widest text-zinc-900">
              {family.inviteCode}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-zinc-800 bg-white border border-zinc-200 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
            {copied ? '복사됨' : '코드 복사'}
          </button>
        </div>

        <div className="pt-2 border-t border-zinc-100">
          <h3 className="text-sm font-semibold text-zinc-900">연결된 가족 ({members.length}명)</h3>
          <ul className="mt-3 divide-y divide-zinc-100">
            {members.map((m) => (
              <li key={m.uid} className="py-2.5 flex items-center justify-between text-sm">
                <span className="font-medium text-zinc-900">
                  {m.displayName}
                  {m.uid === uid ? ' (나)' : ''}
                </span>
                <span className="text-xs text-zinc-500">
                  {m.role === 'parent' ? '부모' : '아이'}
                  {m.uid === family.ownerId ? ' · 관리자' : ''}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <form onSubmit={handleSaveMyRole} className="pt-4 border-t border-zinc-100 space-y-4">
          <h3 className="text-sm font-semibold text-zinc-900">이 기기에서의 내 역할</h3>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMyRole('parent')}
              className={`py-2 px-3 text-sm font-medium rounded-lg border cursor-pointer ${
                myRole === 'parent'
                  ? 'border-blue-800 bg-blue-50 text-blue-900'
                  : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
              }`}
            >
              부모 ({family.parentName})
            </button>
            <button
              type="button"
              onClick={() => setMyRole('child')}
              className={`py-2 px-3 text-sm font-medium rounded-lg border cursor-pointer ${
                myRole === 'child'
                  ? 'border-blue-800 bg-blue-50 text-blue-900'
                  : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
              }`}
            >
              아이 ({family.childName})
            </button>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              required
              maxLength={LIMITS.DISPLAY_NAME_MAX}
              value={myDisplayName}
              onChange={(e) => setMyDisplayName(e.target.value)}
              className="flex-1 px-3 py-2 text-sm border border-zinc-300 rounded-lg"
            />
            <button
              type="submit"
              disabled={savingRole}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-800 hover:bg-blue-900 rounded-lg cursor-pointer whitespace-nowrap"
            >
              {savingRole ? '저장 중' : '적용'}
            </button>
          </div>
        </form>
      </section>

      <section className="lg:col-span-6 bg-white border border-zinc-200 rounded-xl p-6 space-y-6">
        <h2 className="text-lg font-bold text-zinc-900">공책 기본 설정</h2>
        <form onSubmit={handleSaveFamily} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-800 mb-1.5">공책 이름</label>
            <input
              type="text"
              required
              maxLength={LIMITS.FAMILY_NAME_MAX}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-800 mb-1.5">부모 호칭</label>
              <input
                type="text"
                required
                maxLength={LIMITS.PARENT_NAME_MAX}
                value={parentName}
                onChange={(e) => setParentName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-800 mb-1.5">아이 이름</label>
              <input
                type="text"
                required
                maxLength={LIMITS.CHILD_NAME_MAX}
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-800 mb-1.5">
              하루 목표 공부 시간 (분)
            </label>
            <input
              type="number"
              required
              min={LIMITS.DAILY_GOAL_MIN}
              max={LIMITS.DAILY_GOAL_MAX}
              value={dailyGoalMinutes}
              onChange={(e) => setDailyGoalMinutes(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-sm font-mono-num border border-zinc-300 rounded-lg"
            />
          </div>

          <button
            type="submit"
            disabled={savingFamily}
            className="px-4 py-2.5 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg cursor-pointer"
          >
            {savingFamily ? '저장 중...' : '설정 저장'}
          </button>
        </form>

        {savedMsg && (
          <p className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2">
            {savedMsg}
          </p>
        )}

        <div className="pt-5 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            로그아웃
          </button>

          {family.ownerId !== uid && (
            <button
              type="button"
              onClick={() => void handleLeave()}
              className="px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
            >
              이 가족 공책에서 나가기
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

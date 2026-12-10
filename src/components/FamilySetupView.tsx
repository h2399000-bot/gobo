import { useState, type FormEvent } from 'react';
import { createFamilySpace, joinFamilyByCode } from '../lib/firestoreApi';
import { LIMITS, type Role } from '../types';

interface FamilySetupViewProps {
  uid: string;
  defaultDisplayName: string;
  onCompleted: (familyId: string) => void;
}

export function FamilySetupView({
  uid,
  defaultDisplayName,
  onCompleted,
}: FamilySetupViewProps) {
  const [tab, setTab] = useState<'create' | 'join'>('create');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Create form state
  const [familyName, setFamilyName] = useState('우리집 하루공책');
  const [parentName, setParentName] = useState('엄마');
  const [childName, setChildName] = useState('아이');
  const [createRole, setCreateRole] = useState<Role>('parent');
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(120);

  // Join form state
  const [inviteCode, setInviteCode] = useState('');
  const [joinRole, setJoinRole] = useState<Role>('child');
  const [joinDisplayName, setJoinDisplayName] = useState(defaultDisplayName || '아이');

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const displayName = createRole === 'parent' ? parentName : childName;
      const res = await createFamilySpace({
        uid,
        displayName,
        familyName,
        parentName,
        childName,
        role: createRole,
        dailyGoalMinutes,
      });
      onCompleted(res.familyId);
    } catch (err) {
      setError(err instanceof Error ? err.message : '가족 공책 생성 중 오류가 발생했습니다.');
    } finally {
      setBusy(false);
    }
  }

  async function handleJoin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await joinFamilyByCode({
        uid,
        displayName: joinDisplayName,
        inviteCode,
        role: joinRole,
      });
      if (!res.ok) {
        setError(res.reason);
      } else {
        onCompleted(res.familyId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '초대 코드 연결 중 오류가 발생했습니다.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="max-w-xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white border border-zinc-200 rounded-xl p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-zinc-900">가족 하루공책 연결하기</h1>
        <p className="mt-2 text-sm text-zinc-600 leading-relaxed">
          새 가족 공책을 만들거나, 다른 기기에서 만든 초대 코드를 입력해 엄마와 아이의 기록을 함께
          연결하세요.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-lg">
          <button
            type="button"
            onClick={() => {
              setTab('create');
              setError(null);
            }}
            className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'create'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            새 공책 만들기
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('join');
              setError(null);
            }}
            className={`py-2 px-3 text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'join'
                ? 'bg-white text-zinc-900 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            초대 코드로 합류
          </button>
        </div>

        {error && (
          <p className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
            {error}
          </p>
        )}

        {tab === 'create' ? (
          <form onSubmit={handleCreate} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                공책 이름
              </label>
              <input
                type="text"
                required
                maxLength={LIMITS.FAMILY_NAME_MAX}
                value={familyName}
                onChange={(e) => setFamilyName(e.target.value)}
                placeholder="예: 민준이네 하루공책"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                  부모(엄마) 호칭
                </label>
                <input
                  type="text"
                  required
                  maxLength={LIMITS.PARENT_NAME_MAX}
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  placeholder="예: 엄마"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                  아이 이름
                </label>
                <input
                  type="text"
                  required
                  maxLength={LIMITS.CHILD_NAME_MAX}
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                  placeholder="예: 서연"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                이 기기에서 주로 사용하는 사람
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCreateRole('parent')}
                  className={`py-2.5 px-4 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                    createRole === 'parent'
                      ? 'border-blue-800 bg-blue-50 text-blue-900'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  부모 ({parentName || '엄마'})
                </button>
                <button
                  type="button"
                  onClick={() => setCreateRole('child')}
                  className={`py-2.5 px-4 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                    createRole === 'child'
                      ? 'border-blue-800 bg-blue-50 text-blue-900'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  아이 ({childName || '아이'})
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                하루 공부 목표 시간 (분)
              </label>
              <div className="flex items-center gap-2">
                {[60, 90, 120, 180].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDailyGoalMinutes(preset)}
                    className={`px-3 py-2 text-xs font-mono-num font-medium rounded-lg border cursor-pointer ${
                      dailyGoalMinutes === preset
                        ? 'border-blue-800 bg-blue-50 text-blue-900'
                        : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                    }`}
                  >
                    {preset}분
                  </button>
                ))}
                <input
                  type="number"
                  min={LIMITS.DAILY_GOAL_MIN}
                  max={LIMITS.DAILY_GOAL_MAX}
                  value={dailyGoalMinutes}
                  onChange={(e) => setDailyGoalMinutes(Number(e.target.value))}
                  className="w-24 px-3 py-2 text-sm font-mono-num bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full mt-2 py-3 px-4 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 disabled:opacity-60 rounded-lg transition-colors cursor-pointer min-h-[44px]"
            >
              {busy ? '만드는 중...' : '가족 공책 만들기'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleJoin} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                가족 초대 코드 (6자리)
              </label>
              <input
                type="text"
                required
                maxLength={10}
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="예: HARU24"
                className="w-full px-3.5 py-2.5 text-base font-mono-num tracking-widest uppercase bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                내 이름 / 호칭
              </label>
              <input
                type="text"
                required
                maxLength={LIMITS.DISPLAY_NAME_MAX}
                value={joinDisplayName}
                onChange={(e) => setJoinDisplayName(e.target.value)}
                placeholder="예: 민준"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-800 mb-1.5">
                역할 선택
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setJoinRole('parent')}
                  className={`py-2.5 px-4 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                    joinRole === 'parent'
                      ? 'border-blue-800 bg-blue-50 text-blue-900'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  엄마 / 부모
                </button>
                <button
                  type="button"
                  onClick={() => setJoinRole('child')}
                  className={`py-2.5 px-4 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                    joinRole === 'child'
                      ? 'border-blue-800 bg-blue-50 text-blue-900'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  아이
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full mt-2 py-3 px-4 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 disabled:opacity-60 rounded-lg transition-colors cursor-pointer min-h-[44px]"
            >
              {busy ? '연결하는 중...' : '초대 코드로 합류하기'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

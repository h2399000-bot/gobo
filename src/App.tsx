/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { DaybookWorkspace } from './components/DaybookWorkspace';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FamilySetupView } from './components/FamilySetupView';
import { LandingView } from './components/LandingView';
import { TopBar } from './components/TopBar';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './lib/firebase';
import { ensureUserProfile } from './lib/firestoreApi';
import type { NavSection, UserProfile } from './types';

function HaruApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<NavSection>('today');
  const [studyModalOpen, setStudyModalOpen] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        setProfileLoading(true);
        try {
          const initial = await ensureUserProfile(nextUser);
          setUserProfile(initial);
        } catch (err) {
          console.error(err);
        } finally {
          setProfileLoading(false);
        }
      } else {
        setUserProfile(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    const path = `users/${user.uid}`;
    const unsub = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      },
    );
    return unsub;
  }, [authReady, user]);

  async function handleSignIn() {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '로그인에 실패했습니다.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Google 로그인 중 문제가 발생했습니다. 팝업 차단을 확인한 뒤 다시 시도해 주세요.');
      }
    } finally {
      setIsSigningIn(false);
    }
  }

  async function handleSignOut() {
    await signOut(auth);
    setUserProfile(null);
    setActiveSection('today');
  }

  if (!authReady || (user && profileLoading && !userProfile)) {
    return (
      <div className="min-h-screen bg-[#F7F7F5] flex flex-col">
        <header className="h-16 border-b border-zinc-200 bg-[#F7F7F5]" />
        <main className="max-w-[1280px] w-full mx-auto px-4 sm:px-8 py-12 space-y-4">
          <div className="h-10 w-56 bg-zinc-200/70 rounded-lg animate-pulse" />
          <div className="h-64 bg-white border border-zinc-200 rounded-xl animate-pulse" />
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F7F7F5] flex flex-col">
        <TopBar
          mode="landing"
          onPrimaryAction={() => void handleSignIn()}
          primaryLabel={isSigningIn ? '로그인 중...' : 'Google로 시작하기'}
          isBusy={isSigningIn}
        />
        <div className="flex-1">
          <LandingView
            onSignIn={() => void handleSignIn()}
            isSigningIn={isSigningIn}
            authError={authError}
          />
        </div>
        <footer className="border-t border-zinc-200 py-6 text-center text-xs text-zinc-500">
          하루공책 · 엄마와 아이가 함께 쓰는 가족 공부 기록
        </footer>
      </div>
    );
  }

  const familyId = userProfile?.familyId || '';

  if (!familyId) {
    return (
      <div className="min-h-screen bg-[#F7F7F5] flex flex-col">
        <TopBar
          mode="setup"
          onPrimaryAction={() => void handleSignOut()}
          primaryLabel="로그아웃"
        />
        <div className="flex-1">
          <FamilySetupView
            uid={user.uid}
            defaultDisplayName={userProfile?.displayName || user.displayName || '가족'}
            onCompleted={(newFamilyId) => {
              setUserProfile((prev) =>
                prev
                  ? { ...prev, familyId: newFamilyId }
                  : {
                      uid: user.uid,
                      displayName: user.displayName || '가족',
                      familyId: newFamilyId,
                      role: 'parent',
                    },
              );
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F7F5] flex flex-col">
      <TopBar
        mode="workspace"
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onPrimaryAction={() => {
          setActiveSection('today');
          setStudyModalOpen(true);
        }}
        primaryLabel="+ 공부 기록"
      />
      <div className="flex-1">
        <DaybookWorkspace
          uid={user.uid}
          userProfile={userProfile!}
          familyId={familyId}
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          studyModalOpen={studyModalOpen}
          onOpenStudyModal={() => setStudyModalOpen(true)}
          onCloseStudyModal={() => setStudyModalOpen(false)}
          onSignOut={handleSignOut}
          onLeftFamily={() =>
            setUserProfile((prev) => (prev ? { ...prev, familyId: '' } : null))
          }
        />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <HaruApp />
    </ErrorBoundary>
  );
}

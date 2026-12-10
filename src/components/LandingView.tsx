import { useState } from 'react';
import { BookOpen, Clock, CheckSquare, Users } from 'lucide-react';

interface LandingViewProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  authError: string | null;
}

export function LandingView({ onSignIn, isSigningIn, authError }: LandingViewProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const features = [
    {
      icon: CheckSquare,
      title: '오늘의 공부 계획표',
      desc: '엄마와 아이가 함께 오늘 할 과목과 목표 시간을 적고, 끝난 공부는 바로 체크합니다.',
    },
    {
      icon: Clock,
      title: '공부 시간 기록 & 주간 흐름',
      desc: '실제로 집중한 공부 시간을 과목별로 남겨 하루 목표 달성률과 7일 흐름을 한눈에 봅니다.',
    },
    {
      icon: BookOpen,
      title: '독립 뽀모도로 타이머',
      desc: '25분 집중 타이머로 리듬을 맞추세요. 뽀모도로 타이머 시간은 공부 시간에 자동 합산되지 않아 기록이 섞이지 않습니다.',
    },
    {
      icon: Users,
      title: '다른 기기에서도 실시간 연결',
      desc: '가족 초대 코드 하나로 엄마 휴대폰과 아이 태블릿이 같은 하루공책을 실시간으로 공유합니다.',
    },
  ];

  return (
    <main id="top" className="max-w-[1280px] mx-auto px-4 sm:px-8 py-10 sm:py-16">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center py-2">
          <p className="text-xs font-medium text-zinc-500 tracking-wide">
            엄마와 아이가 함께 쓰는 가족 학습 공책
          </p>
          <h1
            className="mt-3 text-3xl sm:text-5xl font-bold tracking-tight text-zinc-900 leading-[1.18]"
            style={{ textWrap: 'balance' }}
          >
            오늘의 공부와 마음을 차곡차곡 적는 하루공책
          </h1>
          <p className="mt-5 text-base text-zinc-600 leading-relaxed max-w-xl">
            계획을 세우고, 공부한 시간을 직접 기록하고, 아이의 하루 한 줄과 엄마의 칭찬 한마디를
            남기는 조용한 가족 공책입니다. 각자의 기기에서 언제든 열어보고 이어서 기록할 수 있습니다.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              disabled={isSigningIn}
              onClick={onSignIn}
              className="px-6 py-3 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
            >
              {isSigningIn ? '로그인 중...' : 'Google 계정으로 시작하기'}
            </button>
            <span className="text-xs text-zinc-500">
              가족 공책 만들기 · 초대 코드로 바로 연결
            </span>
          </div>

          {authError && (
            <p className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
              {authError}
            </p>
          )}
        </div>

        <div className="lg:col-span-6">
          <div className="h-full min-h-[280px] lg:min-h-[380px] rounded-xl border border-zinc-200 bg-white overflow-hidden">
            {!imgFailed ? (
              <img
                src="/src/assets/images/haru_study_desk_1796903491773.jpg"
                alt="모눈 공책과 만년필, 아날로그 탁상 타이머가 놓인 책상"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full min-h-[320px] bg-zinc-100 flex flex-col items-center justify-center p-8 text-center">
                <BookOpen className="w-10 h-10 text-blue-800 mb-3" />
                <p className="text-base font-semibold text-zinc-900">하루공책</p>
                <p className="mt-1 text-sm text-zinc-600">
                  오늘의 계획 · 공부 시간 · 뽀모도로 · 하루 일기
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section id="features" className="mt-14 pt-12 border-t border-zinc-200">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="bg-white border border-zinc-200 rounded-xl p-6 flex flex-col"
              >
                <Icon className="w-5 h-5 text-blue-800 mb-4 shrink-0" />
                <h2 className="text-base font-semibold text-zinc-900">{f.title}</h2>
                <p className="mt-2 text-sm text-zinc-600 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}

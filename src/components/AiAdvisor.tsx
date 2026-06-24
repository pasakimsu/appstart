import React, { useState } from 'react';
import { Sparkles, Brain, MessageSquare, Copy, Check, Info, Coins, Send } from 'lucide-react';

interface AiAdvisorProps {
  onDirectAddRecord: (record: {
    type: 'sent';
    eventType: any;
    name: string;
    amount: number;
    relationship: string;
    memo: string;
    attended: boolean;
    mealOption: any;
  }) => void;
}

export default function AiAdvisor({ onDirectAddRecord }: AiAdvisorProps) {
  const [activeSubTab, setActiveSubTab] = useState<'calculator' | 'messenger'>('calculator');

  // Calculator form states
  const [eventType, setEventType] = useState('wedding');
  const [relationship, setRelationship] = useState('colleague');
  const [attendance, setAttendance] = useState('attend');
  const [mealOption, setMealOption] = useState('eat');
  const [customContext, setCustomContext] = useState('');
  const [calcLoading, setCalcLoading] = useState(false);
  const [calcResult, setCalcResult] = useState<{
    recommendedAmount: number;
    rangeMin: number;
    rangeMax: number;
    reasoning: string;
    etiquetteTip: string;
    funVerdict: string;
  } | null>(null);

  // Messenger form states
  const [msgEventType, setMsgEventType] = useState('wedding');
  const [msgRelationship, setMsgRelationship] = useState('colleague');
  const [msgTone, setMsgTone] = useState('polite');
  const [msgExtraInfo, setMsgExtraInfo] = useState('');
  const [msgLoading, setMsgLoading] = useState(false);
  const [msgSuggestions, setMsgSuggestions] = useState<Array<{ title: string; content: string }> | null>(null);

  // Clipboard copies trackers
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [copiedTip, setCopiedTip] = useState(false);

  // Calculate standard bojogum matching AI
  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCalcLoading(true);
    setCalcResult(null);

    try {
      const response = await fetch('/api/gemini/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventType,
          relationship,
          attendance,
          mealOption,
          customContext,
        }),
      });
      const data = await response.json();
      if (response.ok) {
        setCalcResult(data);
      } else {
        alert(data.error || 'AI 계산 도중 에러가 발생했습니다.');
      }
    } catch (err) {
      console.error(err);
      alert('서버 응답 속도 지연 또는 일시적 통신 오류입니다.');
    } finally {
      setCalcLoading(false);
    }
  };

  // Generate condolence / wedding messages
  const handleGenerateMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsgLoading(true);
    setMsgSuggestions(null);

    try {
      const response = await fetch('/api/gemini/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventType: msgEventType,
          relationship: msgRelationship,
          tone: msgTone,
          extraInfo: msgExtraInfo,
        }),
      });
      const data = await response.json();
      if (response.ok) {
        setMsgSuggestions(data.suggestions || []);
      } else {
        alert(data.error || 'AI 축하해 문구 구성 중 요건을 만족할 수 없습니다.');
      }
    } catch (err) {
      console.error(err);
      alert('일시적인 서버 오버로드입니다.');
    } finally {
      setMsgLoading(false);
    }
  };

  const handleCopyText = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  // Save AI calculation output directly to my transactions ledger
  const handleImportToLedger = () => {
    if (!calcResult) return;
    
    const relLabels: Record<string, string> = {
      family: '가족(친밀)', relative: '가까운 친척',
      best_friend: '절친한 친구', friend: '보통 친구',
      colleague: '직장 동료', acquaintance: '지인/매너관계',
      other: '기타관계'
    };

    const targetRelation = relLabels[relationship] || relationship;

    onDirectAddRecord({
      type: 'sent',
      eventType: eventType as any,
      name: `임시 상대 (${targetRelation})`,
      amount: calcResult.recommendedAmount,
      relationship: targetRelation,
      memo: `AI 추천 부조금 반영: ${calcResult.funVerdict}. ${calcResult.etiquetteTip}`,
      attended: attendance === 'attend',
      mealOption: mealOption as any
    });

    setCopiedTip(true);
    setTimeout(() => setCopiedTip(false), 3000);
  };

  return (
    <div className="space-y-6 animate-fade-in" id="ai_advisor_panel">
      
      {/* Editorial Navigation Tab Bar */}
      <div className="flex border-b border-[#1A1A1A]/10 bg-white" id="ai_tab_nav">
        <button
          id="tab_ai_calc"
          onClick={() => setActiveSubTab('calculator')}
          className={`flex items-center gap-2 py-4 px-6 text-xs uppercase tracking-widest font-bold focus:outline-none transition border-b-2 cursor-pointer ${
            activeSubTab === 'calculator'
              ? 'border-[#1A1A1A] text-[#1A1A1A]'
              : 'border-transparent text-[#1A1A1A]/40 hover:text-[#1A1A1A]/80'
          }`}
        >
          <Brain className="w-4 h-4" />
          Intellectual AI 지혜 계산기
        </button>
        <button
          id="tab_ai_msg"
          onClick={() => setActiveSubTab('messenger')}
          className={`flex items-center gap-2 py-4 px-6 text-xs uppercase tracking-widest font-bold focus:outline-none transition border-b-2 cursor-pointer ${
            activeSubTab === 'messenger'
              ? 'border-[#1A1A1A] text-[#1A1A1A]'
              : 'border-transparent text-[#1A1A1A]/40 hover:text-[#1A1A1A]/80'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          품격 메시지 자문 초안
        </button>
      </div>

      {activeSubTab === 'calculator' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="calc_container">
          
          {/* Inputs Panel / Left Column */}
          <form onSubmit={handleCalculate} className="bg-white p-6 border border-[#1A1A1A]/10 space-y-5 lg:col-span-5 h-fit" id="ai_calc_form">
            <h3 className="font-serif italic font-bold text-[#1A1A1A] text-sm flex items-center gap-1.5 border-b border-[#1A1A1A]/10 pb-3 uppercase tracking-wider">
              <Coins className="w-4.5 h-4.5 text-[#1A1A1A]/70" />
              경조 소통 역학 지표 설정
            </h3>

            {/* Event code */}
            <div className="space-y-1.5">
              <label htmlFor="ai_event" className="text-[10px] uppercase tracking-widest font-bold text-[#1A1A1A]/50">행사 대상 구분</label>
              <select
                id="ai_event"
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                className="w-full text-xs bg-white border border-[#1A1A1A]/10 py-2 px-3 focus:outline-none focus:border-[#1A1A1A] font-serif text-[#1A1A1A] italic"
              >
                <option value="wedding">💍 결혼식 (축의금)</option>
                <option value="funeral">🕯️ 장례식 (조의금)</option>
                <option value="birthday">👶 돌잔치 (축하금)</option>
                <option value="sixty">🎂 환갑/칠순잔치 (축하금)</option>
                <option value="other">🎉 기타 경조사</option>
              </select>
            </div>

            {/* Closeness weight */}
            <div className="space-y-1.5">
              <label htmlFor="ai_rel" className="text-[10px] uppercase tracking-widest font-bold text-[#1A1A1A]/50">관계 지형도 매트릭스</label>
              <select
                id="ai_rel"
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                className="w-full text-xs bg-white border border-[#1A1A1A]/10 py-2 px-3 focus:outline-none focus:border-[#1A1A1A] font-serif text-[#1A1A1A] italic"
              >
                <option value="family">가족 / 직계 형제자매 / 부모님</option>
                <option value="relative">가까운 사촌 / 일가 친척</option>
                <option value="best_friend">평생 갈 세젤친 / 베프 / 소꿉친구</option>
                <option value="friend">일반 고교/대학 학창시절 친구</option>
                <option value="colleague">같은 부서 직장 동료 / 상사 / 인사팀 동료</option>
                <option value="acquaintance">소속은 같으나 가끔 인사만 나누는 단순 지인</option>
                <option value="other">인맥 관계 형의상학 내역 / 기타</option>
              </select>
            </div>

            {/* Attendance state */}
            <div className="space-y-1.5">
              <span className="text-[10px] uppercase tracking-widest font-bold text-[#1A1A1A]/50 block">참석 형태 약정</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { setAttendance('attend'); setMealOption('eat'); }}
                  className={`flex-1 py-2 text-xs font-bold border transition cursor-pointer ${
                    attendance === 'attend'
                      ? 'bg-[#1A1A1A] border-[#1A1A1A] text-white'
                      : 'bg-white border-[#1A1A1A]/10 text-[#1A1A1A]/40 hover:border-[#1A1A1A]/30'
                  }`}
                >
                  직접 당일 참석
                </button>
                <button
                  type="button"
                  onClick={() => { setAttendance('absent'); setMealOption('none'); }}
                  className={`flex-1 py-2 text-xs font-bold border transition cursor-pointer ${
                    attendance === 'absent'
                      ? 'bg-[#1A1A1A] border-[#1A1A1A] text-white'
                      : 'bg-white border-[#1A1A1A]/10 text-[#1A1A1A]/40 hover:border-[#1A1A1A]/30'
                  }`}
                >
                  장원 조의 불참
                </button>
              </div>
            </div>

            {/* Meal option depending on attendance */}
            {attendance === 'attend' && (
              <div className="space-y-1.5">
                <label htmlFor="ai_meal" className="text-[10px] uppercase tracking-widest font-bold text-[#1A1A1A]/50">식사 회합 전개</label>
                <select
                  id="ai_meal"
                  value={mealOption}
                  onChange={(e) => setMealOption(e.target.value)}
                  className="w-full text-xs bg-white border border-[#1A1A1A]/10 py-2 px-3 focus:outline-none focus:border-[#1A1A1A] font-serif text-[#1A1A1A] italic"
                >
                  <option value="none">식사를 생략하거나 봉투만 직접 전달</option>
                  <option value="eat">나 홀로 맛있는 뷔페 1인 식사 진행</option>
                  <option value="with_guest">동반 가솔 및 하객 동행 식사</option>
                </select>
              </div>
            )}

            {/* Context/Stories */}
            <div className="space-y-1.5">
              <label htmlFor="ai_context" className="text-[10px] uppercase tracking-widest font-bold text-[#1A1A1A]/50 block">추가 인연 히스토리 및 지리적 배경</label>
              <textarea
                id="ai_context"
                placeholder="예: 우리 조부상 때 고속도로를 뚫고 찾아온 소중한 은인. 식장 위치는 강남 중심지의 프라이빗 전용 식장임."
                value={customContext}
                onChange={(e) => setCustomContext(e.target.value)}
                className="w-full px-3 py-2 border border-[#1A1A1A]/15 bg-white text-xs text-[#1A1A1A] focus:outline-none focus:border-[#1A1A1A] h-24 resize-none leading-normal placeholder-[#1A1A1A]/30 font-serif italic"
              />
            </div>

            <button
              id="request_ai_calc_btn"
              type="submit"
              disabled={calcLoading}
              className="w-full py-3 bg-[#1A1A1A] hover:bg-black text-[#F5F2ED] text-xs font-bold uppercase tracking-widest transition cursor-pointer disabled:opacity-40 flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              {calcLoading ? '역학 시스템 평가 지수 추산 중...' : '부조금 균형 최적 지점 산출'}
            </button>
          </form>

          {/* Results Output screen / Right Column */}
          <div className="lg:col-span-7 flex flex-col h-full" id="ai_calc_result_panel">
            {calcLoading ? (
              <div className="flex-1 bg-white border border-[#1A1A1A]/10 p-12 flex flex-col items-center justify-center space-y-4" id="ai_calc_loading">
                <div className="relative w-12 h-12 flex items-center justify-center">
                  <div className="absolute inset-0 border-2 border-[#1A1A1A]/10 border-t-[#1A1A1A] animate-spin"></div>
                  <Brain className="w-5 h-5 text-[#1A1A1A] animate-pulse" />
                </div>
                <div className="text-center space-y-1">
                  <p className="font-serif italic font-bold text-[#1A1A1A] text-sm">경조 품앗이 지수 다형 대조 연산 중...</p>
                  <p className="text-[10px] text-[#1A1A1A]/50 max-w-sm">학술적 데이터 지각 물가 지수와 인간 심리 관계 가치의 황금 분할 지대를 분석 중입니다.</p>
                </div>
              </div>
            ) : calcResult ? (
              <div className="bg-[#FAF8F5] border border-[#1A1A1A]/10 p-6 md:p-8 space-y-6 animate-scale-up" id="ai_calc_result_content">
                
                {/* Result Title */}
                <div className="flex items-center justify-between border-b border-[#1A1A1A]/10 pb-4">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-[#1A1A1A]/5 border border-[#1A1A1A]/10 text-[#1A1A1A]">
                      <Sparkles className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <h4 className="font-serif font-bold italic text-[#1A1A1A] text-sm">AI 현명한 균형 진단 종합 결과</h4>
                      <p className="text-[#1A1A1A]/50 text-[10px] uppercase mt-0.5 tracking-wider">The Golden Mean of Mutual Reciprocity</p>
                    </div>
                  </div>
                  <span className="text-[9px] tracking-widest uppercase font-bold text-[#1A1A1A] bg-white border border-[#1A1A1A]/20 px-2.5 py-1">
                    Verified Plan
                  </span>
                </div>

                {/* Big Amount Circular / Box Display */}
                <div className="text-center py-6 bg-white border border-[#1A1A1A]/10 space-y-2">
                  <p className="text-[10px] font-bold text-[#1A1A1A]/50 uppercase tracking-widest">권장 부조 정성 정위</p>
                  <div className="text-4xl font-serif font-light text-[#1A1A1A] tracking-tight">
                    ₩{calcResult.recommendedAmount.toLocaleString()}
                  </div>
                  {/* Min-Max Bar decoration */}
                  <div className="max-w-xs mx-auto px-4 mt-2">
                    <div className="w-full h-[1px] bg-[#1A1A1A]/20 flex">
                      <div className="w-1/4 bg-transparent border-r border-[#1A1A1A]/10"></div>
                      <div className="w-1/2 bg-[#1A1A1A]"></div>
                      <div className="w-1/4 bg-transparent border-l border-[#1A1A1A]/10"></div>
                    </div>
                    <div className="flex justify-between text-[10px] text-[#1A1A1A]/50 mt-1.5 font-bold">
                      <span>최하 ₩{calcResult.rangeMin.toLocaleString()}</span>
                      <span>최대 ₩{calcResult.rangeMax.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                {/* Deep Analysis */}
                <div className="space-y-4 text-xs text-[#1A1A1A] leading-relaxed" id="ai_calc_reasoning">
                  <div className="bg-white p-5 border border-[#1A1A1A]/15 space-y-1.5">
                    <h5 className="font-bold text-[#1A1A1A]/50 text-[10px] uppercase tracking-widest flex items-center gap-1">
                      <Brain className="w-3.5 h-3.5 text-[#1A1A1A]/70" />
                      이유론적 근거 분석
                    </h5>
                    <p className="text-xs text-[#1A1A1A] font-medium leading-relaxed font-serif">{calcResult.reasoning}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white p-4 border border-[#1A1A1A]/10 space-y-1">
                      <h6 className="font-bold text-[#8E3B29] text-[10px] uppercase tracking-widest flex items-center gap-1">
                        <Info className="w-3.5 h-3.5" />
                        식장 에티켓 가이드
                      </h6>
                      <p className="text-[11px] text-[#1A1A1A]/70 leading-normal font-serif italic">{calcResult.etiquetteTip}</p>
                    </div>

                    <div className="bg-white p-4 border border-[#1A1A1A]/10 space-y-1">
                      <h6 className="font-bold text-[#3E523A] text-[10px] uppercase tracking-widest flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" />
                        한 눈 정합 총평
                      </h6>
                      <p className="text-[11px] text-[#1A1A1A]/80 leading-normal font-semibold">"{calcResult.funVerdict}"</p>
                    </div>
                  </div>
                </div>

                {/* Result Actions */}
                <div className="flex items-center gap-3 pt-3 border-t border-[#1A1A1A]/10" id="ai_calc_actions">
                  <button
                    id="import_draft_btn"
                    onClick={handleImportToLedger}
                    className="flex-1 py-3 bg-[#1A1A1A] hover:bg-black font-bold text-[#F5F2ED] text-xs uppercase tracking-widest transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    이 추천금액 장부 임포트 (보낸 마음 대장 기록 추가)
                  </button>
                </div>

                {copiedTip && (
                  <div className="p-3 bg-[#EBF7EF] text-[#3E523A] text-xs text-center font-bold border border-[#8C9A86]/20 transition animate-fade-in">
                    ✓ 추천 가치가 장부 대장에 기록되었습니다! [대장 관리] 탭에서 이름을 자유롭게 바꾸실 수 있습니다.
                  </div>
                )}

              </div>
            ) : (
              <div className="flex-1 bg-white border border-[#1A1A1A]/10 p-16 flex flex-col items-center justify-center text-center space-y-3" id="ai_calc_empty">
                <Brain className="w-12 h-12 text-[#1A1A1A]/20 stroke-1" />
                <div>
                  <p className="font-serif italic font-semibold text-[#1A1A1A]/70 text-sm">지능 자문단 분석 대기 중</p>
                  <p className="text-xs text-[#1A1A1A]/50 mt-1 lines-normal">좌측 대화 기록에 인맥 상황과 경조 조건을 수립하고 실행하면,<br />Gemini 모델의 독창적인 세부 자술 기획서가 인쇄 및 전시됩니다.</p>
                </div>
              </div>
            )}
          </div>

        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="msg_container">
          
          {/* Inputs Panel / Left Column */}
          <form onSubmit={handleGenerateMessage} className="bg-white p-6 border border-[#1A1A1A]/10 space-y-5 lg:col-span-5 h-fit" id="ai_msg_form">
            <h3 className="font-serif italic font-bold text-[#1A1A1A] text-sm flex items-center gap-1.5 border-b border-[#1A1A1A]/10 pb-3 uppercase tracking-wider">
              <MessageSquare className="w-4.5 h-4.5 text-[#1A1A1A]/70" />
              메시지 발송 상황 일치
            </h3>

            {/* Event code */}
            <div className="space-y-1.5">
              <label htmlFor="msg_event" className="text-[10px] uppercase tracking-widest font-bold text-[#1A1A1A]/50">보낼 인사 분위기</label>
              <select
                id="msg_event"
                value={msgEventType}
                onChange={(e) => setMsgEventType(e.target.value)}
                className="w-full text-xs bg-white border border-[#1A1A1A]/10 py-2 px-3 focus:outline-none focus:border-[#1A1A1A] font-serif text-[#1A1A1A] italic"
              >
                <option value="wedding">💍 결혼 축하</option>
                <option value="funeral">🕯️ 부고 위로 (삼가 고인의 명복)</option>
                <option value="birthday">👶 첫 돌잔치 축하</option>
                <option value="sixty">🎂 환갑/칠순 생신 축해</option>
                <option value="other">🎉 기타 감사 인사/기념일</option>
              </select>
            </div>

            {/* Relationship */}
            <div className="space-y-1.5">
              <label htmlFor="msg_rel" className="text-[10px] uppercase tracking-widest font-bold text-[#1A1A1A]/50">수신자와의 사회적 거리</label>
              <select
                id="msg_rel"
                value={msgRelationship}
                onChange={(e) => setMsgRelationship(e.target.value)}
                className="w-full text-xs bg-white border border-[#1A1A1A]/10 py-2 px-3 focus:outline-none focus:border-[#1A1A1A] font-serif text-[#1A1A1A] italic"
              >
                <option value="colleague">직장 동료 / 상사 / 비즈니스 인맥</option>
                <option value="best_friend">친한 친구 / 절친한 소꿉친구</option>
                <option value="friend">그냥 일반적인 고향/대학/동창 친구</option>
                <option value="family">가족 / 친지 어르신들 / 부모님</option>
                <option value="acquaintance">만난 지 얼마 대지 않은 단순 지인</option>
              </select>
            </div>

            {/* Message Tone */}
            <div className="space-y-1.5">
              <span className="text-[10px] uppercase tracking-widest font-bold text-[#1A1A1A]/50 block">말투 및 전달 톤앤매너</span>
              <div className="grid grid-cols-3 gap-2" id="msg_tone_group">
                <button
                  type="button"
                  onClick={() => setMsgTone('polite')}
                  className={`py-2 text-[10px] tracking-wider uppercase font-bold border transition text-center cursor-pointer ${
                    msgTone === 'polite'
                      ? 'bg-[#1A1A1A] border-[#1A1A1A] text-white'
                      : 'bg-white border-[#1A1A1A]/10 text-[#1A1A1A]/40 hover:border-[#1A1A1A]/30'
                  }`}
                >
                  기품 정중형
                </button>
                <button
                  type="button"
                  onClick={() => setMsgTone('friendly')}
                  className={`py-2 text-[10px] tracking-wider uppercase font-bold border transition text-center cursor-pointer ${
                    msgTone === 'friendly'
                      ? 'bg-[#1A1A1A] border-[#1A1A1A] text-white'
                      : 'bg-white border-[#1A1A1A]/10 text-[#1A1A1A]/40 hover:border-[#1A1A1A]/30'
                  }`}
                >
                  다정 감성형
                </button>
                <button
                  type="button"
                  onClick={() => setMsgTone('witty_quick')}
                  className={`py-2 text-[10px] tracking-wider uppercase font-bold border transition text-center cursor-pointer ${
                    msgTone === 'witty_quick'
                      ? 'bg-[#1A1A1A] border-[#1A1A1A] text-white'
                      : 'bg-white border-[#1A1A1A]/10 text-[#1A1A1A]/40 hover:border-[#1A1A1A]/30'
                  }`}
                >
                  유쾌 촉진형
                </button>
              </div>
            </div>

            {/* Custom info */}
            <div className="space-y-1.5">
              <label htmlFor="msg_extra" className="text-[10px] uppercase tracking-widest font-bold text-[#1A1A1A]/50 block">참조할 상대적 정황 사유</label>
              <textarea
                id="msg_extra"
                placeholder="예: 지인의 이름은 민우 부장님. 저축 격려 이력도 덧붙여 주면 좋겠음."
                value={msgExtraInfo}
                onChange={(e) => setMsgExtraInfo(e.target.value)}
                className="w-full px-3 py-2 border border-[#1A1A1A]/15 bg-white text-xs text-[#1A1A1A] focus:outline-none focus:border-[#1A1A1A] h-20 resize-none leading-normal placeholder-[#1A1A1A]/30 font-serif italic"
              />
            </div>

            <button
              id="request_ai_msg_btn"
              type="submit"
              disabled={msgLoading}
              className="w-full py-3 bg-[#1A1A1A] hover:bg-black text-[#F5F2ED] text-xs font-bold uppercase tracking-widest transition cursor-pointer disabled:opacity-40 flex items-center justify-center gap-1.5"
            >
              <Send className="w-4 h-4" />
              {msgLoading ? '서체 조립 공정 진행 중...' : '메시지 레이아웃 추천안 직조'}
            </button>
          </form>

          {/* Messages Output Column / Right Column */}
          <div className="lg:col-span-7 flex flex-col h-full" id="ai_msg_result_panel">
            {msgLoading ? (
              <div className="flex-1 bg-white border border-[#1A1A1A]/10 p-12 flex flex-col items-center justify-center space-y-4" id="ai_msg_loading">
                <span className="w-6 h-6 border-2 border-[#1A1A1A]/10 border-t-[#1A1A1A] animate-spin"></span>
                <p className="text-xs font-serif italic text-[#1A1A1A]">상대에게 부끄럽지 않을 문장의 격조를 직용 중...</p>
              </div>
            ) : msgSuggestions ? (
              <div className="space-y-4" id="ai_msg_result_content">
                {msgSuggestions.map((s, index) => (
                  <div key={index} className="bg-white p-6 border border-[#1A1A1A]/10 flex flex-col justify-between space-y-3 relative hover:border-[#1A1A1A]/30 transition">
                    
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] tracking-widest uppercase font-bold px-2.5 py-1 bg-[#1A1A1A]/5 text-[#1A1A1A] border border-[#1A1A1A]/10">
                        {s.title}
                      </span>
                      <button
                        onClick={() => handleCopyText(s.content, index)}
                        className="px-2.5 py-1 text-[9px] uppercase tracking-widest bg-white border border-[#1A1A1A]/10 hover:border-[#1A1A1A] text-[#1A1A1A]/50 hover:text-black transition cursor-pointer flex items-center gap-1 font-semibold"
                        title="이 초안 복사하기"
                      >
                        {copiedIndex === index ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#3E523A]" />
                            <span className="text-[#3E523A]">복사완료</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>인쇄 복사</span>
                          </>
                        )}
                      </button>
                    </div>

                    <p className="text-xs md:text-sm text-[#1A1A1A] leading-relaxed font-serif whitespace-pre-wrap select-all">
                      {s.content}
                    </p>

                  </div>
                ))}
              </div>
            ) : (
              <div className="flex-1 bg-white border border-[#1A1A1A]/10 p-16 flex flex-col items-center justify-center text-center space-y-3" id="ai_msg_empty">
                <MessageSquare className="w-12 h-12 text-[#1A1A1A]/20 stroke-1" />
                <div>
                  <p className="font-serif italic font-semibold text-[#1A1A1A]/70 text-sm">추천 메시지 대기 중</p>
                  <p className="text-xs text-[#1A1A1A]/50 mt-1 lines-normal">상대와의 사회적 거리와 어투 테마를 조정한 뒤 도출을 누르면,<br />상대의 마음을 명징하게 울릴 클래식 자문 제안단문이 인쇄전시됩니다.</p>
                </div>
              </div>
            )}
          </div>
          
        </div>
      )}

    </div>
  );
}

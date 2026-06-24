import React, { useState } from 'react';
import { 
  Settings, 
  Cloud, 
  CloudOff, 
  Upload, 
  Sparkles, 
  RefreshCw, 
  CheckCircle,
  Database,
  ArrowRight
} from 'lucide-react';

interface SettingsPanelProps {
  onOpenFirebase: () => void;
  onOpenExcel: () => void;
  onNavigateToAi: () => void;
  firebaseSync: boolean;
  firebaseConnected: boolean;
  recordsCount: number;
}

export default function SettingsPanel({
  onOpenFirebase,
  onOpenExcel,
  onNavigateToAi,
  firebaseSync,
  firebaseConnected,
  recordsCount
}: SettingsPanelProps) {
  const [resetting, setResetting] = useState(false);

  const handleReset = () => {
    if (confirm("⚠️ 보조금 메모리의 모든 데이터를 삭제하고 리셋하시겠습니까? (로컬 브라우저 캐시에서 정리됩니다)")) {
      setResetting(true);
      setTimeout(() => {
        localStorage.removeItem('BOJOGUM_RECORDS');
        window.location.reload();
      }, 800);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in font-sans" id="settings_panel_view">
      
      {/* Settings Profile Header */}
      <div className="bg-white border border-zinc-100 p-5 rounded-[16px] shadow-[0_4px_20px_rgba(0,0,0,0.01)] flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-[#E8F5E9] text-[#4F7A6E] flex items-center justify-center">
          <Settings className="w-6 h-6 stroke-[1.8]" />
        </div>
        <div>
          <h4 className="text-[15px] font-black text-zinc-950">환경 설정 및 서비스 관리</h4>
          <p className="text-[11px] text-zinc-400 font-medium">모바일 스마트 대장 v1.2</p>
        </div>
      </div>

      {/* Cloud integration state card */}
      <div className="bg-white border border-zinc-100 p-5 rounded-[16px] shadow-[0_4px_20px_rgba(0,0,0,0.01)] space-y-3.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-zinc-950">Firebase 클라우드 연동</span>
          {firebaseSync && firebaseConnected ? (
            <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-extrabold border border-emerald-950/5">
              <Cloud className="w-3 h-3" /> 연동 상태 양호
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-zinc-100 text-zinc-500 font-normal">
              <CloudOff className="w-3 h-3" /> 로컬 단독 보관
            </span>
          )}
        </div>

        <p className="text-xs text-zinc-500 leading-relaxed font-normal">
          실시간 클라우드 DB 연동 규칙을 활용하면, 기기 분실 시에도 마음의 기록 대장을 안전하게 영구 보호하고 보답 정성을 유지할 수 있습니다.
        </p>

        <button
          onClick={onOpenFirebase}
          className="w-full py-2.5 bg-zinc-950 hover:bg-black text-white text-xs font-extrabold rounded-lg inline-flex items-center justify-center gap-1.5 transition select-none cursor-pointer"
        >
          클라우드 파이어베이스 환경 설정 <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Advanced Action Cards */}
      <div className="bg-white border border-zinc-100 p-2 rounded-[16px] shadow-[0_4px_20px_rgba(0,0,0,0.01)] divide-y divide-zinc-50">
        
        {/* Bulk upload trigger */}
        <button
          onClick={onOpenExcel}
          className="w-full p-4 flex items-center justify-between text-left hover:bg-zinc-50/50 transition cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <Upload className="w-4 h-4 text-zinc-500" />
            <div>
              <span className="text-[13px] font-bold text-zinc-950 block">엑셀 / CSV 한눈에 일괄 업로드</span>
              <span className="text-[10px] text-zinc-400 block font-normal">엑셀 양식을 끌어넣어 일시 대량 입력</span>
            </div>
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-zinc-300" />
        </button>

        {/* AI helper navigation */}
        <button
          onClick={onNavigateToAi}
          className="w-full p-4 flex items-center justify-between text-left hover:bg-zinc-50/50 transition cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <Sparkles className="w-4 h-4 text-[#82AC9F]" />
            <div>
              <span className="text-[13px] font-bold text-zinc-950 block">AI 인공지능 지혜 탐색</span>
              <span className="text-[10px] text-zinc-405 block font-normal">경조 상황별 조력 수준과 부조금 정밀 계산</span>
            </div>
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-zinc-300" />
        </button>
      </div>

      {/* System info / Data Reset Button */}
      <div className="bg-[#FAF8F5] border border-zinc-100 p-4 rounded-[16px] space-y-3">
        <span className="text-[10px] uppercase font-bold text-zinc-400 block tracking-wider">시스템 데이터 자가 진단</span>
        
        <div className="flex items-center justify-between text-xs text-zinc-500">
          <span>기입된 보조금 대장 총계</span>
          <span className="font-mono text-zinc-900 font-bold">{recordsCount} 건</span>
        </div>

        <button
          onClick={handleReset}
          disabled={resetting}
          className="w-full py-2.5 bg-rose-50 hover:bg-rose-100/80 text-rose-800 hover:text-rose-900 text-xs font-bold rounded-lg inline-flex items-center justify-center gap-1.5 transition select-none cursor-pointer border border-rose-950/5 disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
          {resetting ? '데이터 지우는 중...' : '로컬 모바일 임시 메모리 전체 리셋'}
        </button>
      </div>

    </div>
  );
}

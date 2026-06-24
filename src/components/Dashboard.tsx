import React, { useMemo, useState } from 'react';
import { BojogumRecord, EventType } from '../types';
import { 
  Search,
  TrendingDown,
  TrendingUp,
  ChevronRight,
  Plus,
  User,
  Calendar,
  Clock,
  Edit,
  Trash2,
  X,
  MoreVertical
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

interface DashboardProps {
  records: BojogumRecord[];
  onNavigate: (tab: string) => void;
  onQuickAdd?: (type: 'sent' | 'received') => void;
  onDateSelect?: (date: string) => void;
  onEditRecord?: (record: BojogumRecord) => void;
  onDeleteRecord?: (id: string) => void;
}

const EVENT_LABELS: Record<string, string> = {
  wedding: '💍 결혼식',
  funeral: '🕯️ 장례식',
  birthday: '👶 돌잔치',
  sixty: '🎂 환갑/칠순',
  other: '🎉 기타'
};

// --- Swipe Item Component for Mobile ---
const SwipeableRecordItem = ({
  record,
  onEdit,
  onDelete,
  formatAmount
}: {
  record: BojogumRecord,
  onEdit: (r: BojogumRecord) => void,
  onDelete: (id: string) => void,
  formatAmount: (n: number) => string
}) => {
  const [startX, setStartX] = useState(0);
  const [currentX, setCurrentX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const ACTION_WIDTH = 140; // 수정 + 삭제 버튼 합계 너비

  const onTouchStart = (e: React.TouchEvent) => {
    setStartX(e.touches[0].clientX);
    setIsSwiping(true);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (!isSwiping) return;
    const diff = e.touches[0].clientX - startX;

    // 왼쪽으로만 스와이프 허용 (음수 값)
    let move = menuOpen ? diff - ACTION_WIDTH : diff;
    move = Math.min(0, Math.max(-ACTION_WIDTH * 1.3, move));

    setCurrentX(move);
  };

  const onTouchEnd = () => {
    setIsSwiping(false);
    // 메뉴가 절반 이상 열렸을 때 고정
    if (currentX < -ACTION_WIDTH / 2) {
      setCurrentX(-ACTION_WIDTH);
      setMenuOpen(true);
    } else {
      setCurrentX(0);
      setMenuOpen(false);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-xl bg-zinc-100">
      {/* Background Action Buttons */}
      <div className="absolute inset-0 flex justify-end items-stretch">
        <button
          onClick={() => { onEdit(record); setCurrentX(0); setMenuOpen(false); }}
          className="w-[70px] bg-zinc-800 text-white flex flex-col items-center justify-center gap-1 active:bg-zinc-700"
        >
          <Edit className="w-4 h-4" />
          <span className="text-[9px] font-bold">수정</span>
        </button>
        <button
          onClick={() => { onDelete(record.id); setCurrentX(0); setMenuOpen(false); }}
          className="w-[70px] bg-rose-600 text-white flex flex-col items-center justify-center gap-1 active:bg-rose-700"
        >
          <Trash2 className="w-4 h-4" />
          <span className="text-[9px] font-bold">삭제</span>
        </button>
      </div>

      {/* Foreground Content Card */}
      <div
        style={{ transform: `translateX(${currentX}px)` }}
        className="relative bg-zinc-50 border border-zinc-100 p-3 flex items-center justify-between transition-transform duration-200 ease-out select-none cursor-grab active:cursor-grabbing"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        <div className="flex items-center gap-3">
          <div className="p-2 bg-white rounded-lg shadow-xs shrink-0">
            <Clock className="w-4 h-4 text-zinc-400" />
          </div>
          <div>
            <div className="text-sm font-bold text-zinc-900">{record.name}</div>
            <div className="text-[10px] text-zinc-500 flex items-center gap-1">
              <Calendar className="w-3 h-3" /> {record.date}
            </div>
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="flex items-center justify-end gap-1.5 mb-0.5">
            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold text-white ${record.type === 'sent' ? 'bg-rose-600' : 'bg-emerald-600'}`}>
              {record.type === 'sent' ? '보냄' : '받음'}
            </span>
            <div className={`text-sm font-black ${record.type === 'sent' ? 'text-rose-700' : 'text-emerald-700'}`}>
              {formatAmount(record.amount)}
            </div>
          </div>
          <div className="text-[9px] text-zinc-400">{EVENT_LABELS[record.eventType] || '기타'}</div>
        </div>
      </div>
    </div>
  );
};

export default function Dashboard({
  records,
  onNavigate,
  onQuickAdd,
  onDateSelect,
  onEditRecord,
  onDeleteRecord
}: DashboardProps) {
  const [searchName, setSearchName] = useState('');
  // Derived Search Results (Computed automatically when records change)
  const searchResult = useMemo(() => {
    const query = searchName.trim().toLowerCase();
    if (!query) return null;

    return records.filter(r => {
      if (r.amount <= 0) return false;
      const targetName = r.name.toLowerCase();
      if (targetName.includes(query)) return true;
      if (query.length >= 2 && query.includes(targetName) && targetName.length >= 2) return true;
      return false;
    });
  }, [records, searchName]);

  const { currentYear, currentMonth } = useMemo(() => {
    const now = new Date();
    return { currentYear: now.getFullYear(), currentMonth: now.getMonth() + 1 };
  }, []);

  const currentMonthLabel = useMemo(() => `${currentMonth}월`, [currentMonth]);

  const thisMonthRecords = useMemo(() => {
    return records.filter(r => {
      if (!r.date) return false;
      const [year, month] = r.date.split('-').map(num => parseInt(num, 10));
      return year === currentYear && month === currentMonth;
    });
  }, [records, currentYear, currentMonth]);

  const pureSchedulesForThisMonth = useMemo(() => {
    return thisMonthRecords.filter(r => r.amount === 0);
  }, [thisMonthRecords]);

  const stats = useMemo(() => {
    let sent = 0; let received = 0;
    const monetaryRecords = thisMonthRecords.filter(r => r.amount > 0);
    monetaryRecords.forEach(r => {
      if (r.type === 'sent') sent += 1; else received += 1;
    });
    return { sent, received, totalTransactions: monetaryRecords.length };
  }, [thisMonthRecords]);

  const handleSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
  };

  const formatAmount = (num: number) => `₩${num.toLocaleString()}`;

  return (
    <div className="space-y-4 animate-fade-in font-sans pb-20" id="dashboard_panel">
      {/* 1. QUICK ACTIONS */}
      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => onQuickAdd?.('sent')} className="bg-white hover:bg-zinc-50 p-5 h-[120px] rounded-[16px] border border-zinc-100 flex flex-col items-center justify-center shadow-sm"><TrendingDown className="w-8 h-8 text-[#8E3B29] mb-2" /><span className="text-[15px] font-bold text-zinc-950">보내기</span></button>
        <button onClick={() => onQuickAdd?.('received')} className="bg-[#E8F5E9] hover:bg-[#deece8] p-5 h-[120px] rounded-[16px] border border-[#d2e7d4] flex flex-col items-center justify-center shadow-sm"><TrendingUp className="w-8 h-8 text-[#4F7A6E] mb-2" /><span className="text-[15px] font-bold text-zinc-950">받기</span></button>
      </div>

      {/* 2. SEARCH SECTION */}
      <div className="bg-white border border-zinc-100 p-5 rounded-[16px] shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input type="text" placeholder="상대방 이름을 입력하세요" value={searchName} onChange={(e) => setSearchName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSearch()} className="w-full pl-9 pr-3 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:border-zinc-400 transition" />
          </div>
          <button onClick={() => handleSearch()} className="px-5 py-2.5 bg-[#1A1A1A] text-white text-sm font-bold rounded-xl hover:bg-black transition">검색</button>
        </div>

        {/* Search Results Display with SWIPE ACTION */}
        {searchResult !== null && (
          <div className="pt-2 animate-fade-in">
            <h4 className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-3">검색 결과 ({searchResult.length})</h4>
            {searchResult.length > 0 ? (
              <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                {searchResult.map(record => (
                  <SwipeableRecordItem
                    key={record.id}
                    record={record}
                    onEdit={(r) => onEditRecord?.(r)}
                    onDelete={(id) => onDeleteRecord?.(id)}
                    formatAmount={formatAmount}
                  />
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-zinc-400 text-xs italic bg-zinc-50 border border-dashed border-zinc-200 rounded-xl">내역이 없습니다.</div>
            )}
            <button onClick={() => { setSearchName(''); setSearchResult(null); }} className="w-full mt-3 py-2 text-[11px] text-zinc-400 font-medium">검색 결과 닫기</button>
          </div>
        )}
      </div>

      {/* 3. THIS MONTH SCHEDULE */}
      <div className="bg-white border border-zinc-100 p-5 rounded-[16px] shadow-sm flex flex-col space-y-3">
        <div className="flex items-center justify-between pb-1"><h3 className="text-[16px] font-black text-zinc-950 tracking-tight">이번달 일정</h3><button onClick={() => onNavigate('records')} className="text-[11px] text-[#4F7A6E] font-semibold hover:underline transition flex items-center gap-0.5">전체보기 <ChevronRight className="w-3.5 h-3.5" /></button></div>
        <div className="space-y-2">
          {pureSchedulesForThisMonth.length > 0 ? pureSchedulesForThisMonth.slice(0, 5).map((record) => (
            <div key={record.id} onClick={() => onDateSelect?.(record.date)} className="p-3 bg-zinc-50 border border-zinc-100 rounded-xl flex items-center justify-between cursor-pointer active:bg-zinc-200 transition"><div className="flex items-center gap-3"><div className="p-2 bg-white rounded-lg shadow-xs"><Clock className="w-4 h-4 text-zinc-400" /></div><div className="flex flex-col"><div className="text-[10px] text-zinc-500 font-medium">{record.date.split('-')[2]}일</div><div className="text-sm font-bold text-zinc-900">{record.name}</div></div></div></div>
          )) : <div className="py-4 text-center text-zinc-400 text-xs italic">이번 달 등록된 일정이 없습니다.</div>}
        </div>
      </div>

      {/* 4. SUMMARY REPORT */}
      <div className="bg-[#FAF8F5] border border-zinc-100 p-4 rounded-[16px] shadow-sm space-y-3.5">
        <div className="flex items-center justify-between"><span className="text-[10px] uppercase font-bold text-zinc-450 tracking-wider">이번달 누적 현황</span><span className="text-[10px] font-mono text-zinc-400 font-semibold">{thisMonthRecords.length}건</span></div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="bg-white p-3 border border-zinc-100 rounded-lg text-center"><span className="text-zinc-400 text-[10px] block mb-1 font-medium">당월 지출</span><div className="font-mono text-sm font-bold text-zinc-900">{stats.sent.toLocaleString()} 건</div></div>
          <div className="bg-white p-3 border border-zinc-100 rounded-lg text-center"><span className="text-zinc-400 text-[10px] block mb-1 font-medium">당월 수입</span><div className="font-mono text-sm font-bold text-zinc-900">{stats.received.toLocaleString()} 건</div></div>
        </div>
      </div>
    </div>
  );
}

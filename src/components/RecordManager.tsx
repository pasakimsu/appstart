import React, { useState, useMemo, useEffect, useRef } from 'react';
import { BojogumRecord, EventType, RecordType } from '../types';
import { requestNotificationPermission, scheduleNotification, cancelNotification } from '../lib/notificationHelper';
import {
  Plus, 
  Search, 
  Trash2, 
  Edit, 
  Calendar as CalendarIcon,
  User, 
  TrendingUp, 
  TrendingDown,
  AlertCircle,
  X,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Bell,
  BellOff
} from 'lucide-react';

interface RecordManagerProps {
  records: BojogumRecord[];
  onAddRecord: (record: Omit<BojogumRecord, 'id'>) => void;
  onUpdateRecord: (id: string, record: Partial<BojogumRecord>) => void;
  onDeleteRecord: (id: string) => void;
  onOpenExcelImport?: () => void;
  quickAddType?: 'sent' | 'received' | null;
  onClearQuickAdd?: () => void;
  isHomeQuickAdd?: boolean;
  externalSelectedDate?: string;
  onExternalDateChange?: (date: string) => void;
  editingRecord?: BojogumRecord | null;
}

const EVENT_BUBBLES: Record<EventType, { label: string; bg: string; text: string; border: string }> = {
  wedding: { label: '💍 결혼식', bg: 'bg-white', text: 'text-[#1A1A1A]', border: 'border-[#1A1A1A]/20' },
  funeral: { label: '🕯️ 장례식', bg: 'bg-[#1A1A1A]/5', text: 'text-[#1A1A1A]', border: 'border-[#1A1A1A]/30' },
  birthday: { label: '👶 돌잔치', bg: 'bg-white', text: 'text-[#1A1A1A]/80', border: 'border-[#1A1A1A]/20' },
  sixty: { label: '🎂 환갑/칠순', bg: 'bg-white', text: 'text-[#1A1A1A]/80', border: 'border-[#1A1A1A]/20' },
  other: { label: '🎉 기타', bg: 'bg-white', text: 'text-[#1A1A1A]/70', border: 'border-[#1A1A1A]/20' }
};

export default function RecordManager({ 
  records, 
  onAddRecord, 
  onUpdateRecord, 
  onDeleteRecord,
  onOpenExcelImport,
  quickAddType,
  onClearQuickAdd,
  isHomeQuickAdd = false,
  externalSelectedDate,
  onExternalDateChange,
  editingRecord
}: RecordManagerProps) {
  // 1. States
  const [viewDate, setViewDate] = useState(new Date());
  const [selectedDateStr, setSelectedDateStr] = useState(externalSelectedDate || new Date().toISOString().split('T')[0]);
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [type, setType] = useState<RecordType>('sent');
  const [eventType, setEventType] = useState<EventType>('wedding');
  const [name, setName] = useState('');
  const [amountStr, setAmountStr] = useState('0');
  const [date, setDate] = useState(selectedDateStr);
  const [relationship, setRelationship] = useState('친구');
  const [memo, setMemo] = useState('');
  const [attended, setAttended] = useState(true);
  const [mealOption, setMealOption] = useState<'none' | 'eat' | 'with_guest'>('eat');
  const [isNotify, setIsNotify] = useState(false);
  const [notifyDays, setNotifyDays] = useState<'1' | '2' | '3' | 'custom'>('1');

  const [notifyYear, setNotifyYear] = useState(new Date().getFullYear());
  const [notifyMonth, setNotifyMonth] = useState(new Date().getMonth() + 1);
  const [notifyDay, setNotifyDay] = useState(new Date().getDate());
  const [notifyHour, setNotifyHour] = useState(9);
  const [notifyMinute, setNotifyMinute] = useState(0);

  // 2. Effects
  useEffect(() => {
    if (quickAddType) { handleOpenAddForm(quickAddType, new Date().toISOString().split('T')[0]); }
  }, [quickAddType]);

  useEffect(() => {
    if (editingRecord) { handleOpenEditForm(editingRecord); }
  }, [editingRecord]);

  useEffect(() => {
    if (externalSelectedDate) {
      setSelectedDateStr(externalSelectedDate);
      const [y, m] = externalSelectedDate.split('-').map(Number);
      setViewDate(new Date(y, m - 1, 1));
    }
  }, [externalSelectedDate]);

  useEffect(() => { setSelectedRecordId(null); }, [selectedDateStr]);

  // 3. Handlers
  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    if (isHomeQuickAdd) { onClearQuickAdd?.(); }
  };

  const changeMonth = (offset: number) => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + offset, 1));
  const handleYearChange = (e: React.ChangeEvent<HTMLSelectElement>) => setViewDate(new Date(parseInt(e.target.value), viewDate.getMonth(), 1));
  const handleMonthChange = (e: React.ChangeEvent<HTMLSelectElement>) => setViewDate(new Date(viewDate.getFullYear(), parseInt(e.target.value), 1));

  const handleOpenAddForm = (initialType: RecordType = 'sent', presetDate?: string) => {
    const now = new Date();
    setEditingId(null);
    setType(initialType);
    setEventType('wedding');
    setName('');
    setAmountStr('0');
    setRelationship('친구');
    setMemo('');
    setAttended(true);
    setMealOption('eat');
    setIsNotify(false);
    setNotifyDays('1');
    setNotifyYear(now.getFullYear());
    setNotifyMonth(now.getMonth() + 1);
    setNotifyDay(now.getDate());
    setNotifyHour(9);
    setNotifyMinute(0);
    setDate(presetDate || selectedDateStr);
    setIsFormOpen(true);
  };

  const handleOpenEditForm = (record: BojogumRecord) => {
    setEditingId(record.id);
    setType(record.type);
    setEventType(record.eventType);
    setName(record.name);
    setAmountStr(record.amount.toString());
    setDate(record.date);
    setRelationship(record.relationship);
    setMemo(record.memo);
    setAttended(record.attended);
    setMealOption(record.mealOption);
    setIsNotify(record.memo.includes('🔔'));
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return alert('내용을 입력해 주세요.');
    const parsedAmount = parseInt(amountStr.replace(/,/g, ''), 10) || 0;
    let finalMemo = memo.trim();
    if (!isHomeQuickAdd) {
      const timeStr = `${notifyHour.toString().padStart(2, '0')}:${notifyMinute.toString().padStart(2, '0')}`;
      const dateStr = notifyDays === 'custom' ? `${notifyYear}-${notifyMonth.toString().padStart(2, '0')}-${notifyDay.toString().padStart(2, '0')}` : `${notifyDays}일전`;
      finalMemo = isNotify ? `🔔 ${dateStr} ${timeStr} 알림` : '🔕 알림 해제';
    }
    const payload = { type, eventType, name: name.trim(), amount: parsedAmount, date, relationship: relationship.trim(), memo: finalMemo, attended, mealOption };
    if (editingId) {
      onUpdateRecord(editingId, payload);
      alert('수정되었습니다.');
      if (!isHomeQuickAdd && isNotify) {
        const targetDateStr = notifyDays === 'custom' ? `${notifyYear}-${notifyMonth.toString().padStart(2, '0')}-${notifyDay.toString().padStart(2, '0')}` : date;
        handleScheduleNative(editingId, name, targetDateStr, notifyDays, notifyHour, notifyMinute);
      } else {
        cancelNotification(parseInt(editingId.substring(0, 8), 16) || Math.floor(Math.random() * 100000));
      }
    } else {
      onAddRecord(payload);
      alert('등록되었습니다.');
      if (!isHomeQuickAdd && isNotify) {
        const targetDateStr = notifyDays === 'custom' ? `${notifyYear}-${notifyMonth.toString().padStart(2, '0')}-${notifyDay.toString().padStart(2, '0')}` : date;
        handleScheduleNative(Math.floor(Math.random() * 1000000).toString(), name, targetDateStr, notifyDays, notifyHour, notifyMinute);
      }
    }
    handleCloseForm();
  };

  const handleScheduleNative = async (recordId: string, title: string, eventDate: string, daysBefore: string, h: number, m: number) => {
    const numericId = parseInt(recordId.substring(0, 8), 16) || Math.floor(Math.random() * 100000);
    const targetDate = new Date(eventDate);
    targetDate.setHours(h, m, 0, 0);
    if (daysBefore !== 'custom' && daysBefore !== '0') { targetDate.setDate(targetDate.getDate() - parseInt(daysBefore)); }
    if (targetDate.getTime() > Date.now()) { await scheduleNotification(numericId, "경조사 일정 알림", `[${title}] 일정이 예정되어 있습니다.`, targetDate); }
  };

  // 4. Memos and Derived Data
  const years = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const arr = [];
    for (let i = currentYear - 5; i <= currentYear + 10; i++) arr.push(i);
    return arr;
  }, []);

  const [dYear, dMonth, dDay] = useMemo(() => {
    const parts = date.split('-');
    return [parseInt(parts[0]), parseInt(parts[1]), parseInt(parts[2])];
  }, [date]);

  const daysInMonth = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const lastDate = new Date(year, month + 1, 0).getDate();
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= lastDate; i++) days.push(i);
    return days;
  }, [viewDate]);

  const recordsOnSelectedDate = useMemo(() => records.filter(r => r.date === selectedDateStr && r.amount === 0), [records, selectedDateStr]);
  const hasRecordsOnDate = (day: number) => {
    const dStr = `${viewDate.getFullYear()}-${(viewDate.getMonth() + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
    return records.some(r => r.date === dStr && r.amount === 0);
  };

  const handleDateDropdownChange = (y: number, m: number, d: number) => {
    const lastDay = new Date(y, m, 0).getDate();
    const safeDay = d > lastDay ? lastDay : d;
    setDate(`${y}-${m.toString().padStart(2, '0')}-${safeDay.toString().padStart(2, '0')}`);
  };

  const addPresetAmount = (preset: number) => {
    const current = parseInt(amountStr.replace(/,/g, ''), 10) || 0;
    setAmountStr((current + preset).toLocaleString());
  };

  const currentSelectedRecord = useMemo(() => records.find(r => r.id === selectedRecordId), [records, selectedRecordId]);

  // 5. Render Helpers
  const renderHeaderBadges = () => (
    <div className="flex gap-2">
      <button type="button" onClick={() => setType('sent')} className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1.5 ${type === 'sent' ? 'bg-rose-600 text-white shadow-sm ring-1 ring-rose-700' : 'bg-zinc-100 text-zinc-400 opacity-60'}`}><TrendingDown className={`w-3 h-3 ${type === 'sent' ? 'text-white' : 'text-zinc-400'}`} />보냄</button>
      <button type="button" onClick={() => setType('received')} className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1.5 ${type === 'received' ? 'bg-emerald-600 text-white shadow-sm ring-1 ring-emerald-700' : 'bg-zinc-100 text-zinc-400 opacity-60'}`}><TrendingUp className={`w-3 h-3 ${type === 'received' ? 'text-white' : 'text-zinc-400'}`} />받음</button>
    </div>
  );

  const WheelPicker = ({ items, value, onChange, unit = "" }: { items: number[], value: number, onChange: (val: number) => void, unit?: string }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const ITEM_HEIGHT = 40;
    useEffect(() => {
      if (containerRef.current) {
        const idx = items.indexOf(value);
        if (idx !== -1) { containerRef.current.scrollTop = idx * ITEM_HEIGHT; }
      }
    }, [value, items]);
    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
      const idx = Math.round(e.currentTarget.scrollTop / ITEM_HEIGHT);
      if (items[idx] !== undefined && items[idx] !== value) { onChange(items[idx]); }
    };
    return (
      <div className="relative h-[120px] flex-1 overflow-hidden bg-white border border-zinc-100 rounded-xl">
        <div className="absolute inset-x-0 top-10 h-10 bg-zinc-900/5 pointer-events-none border-y border-zinc-900/10 z-10"></div>
        <div ref={containerRef} onScroll={handleScroll} className="h-full overflow-y-auto snap-y snap-mandatory no-scrollbar relative z-0 pb-[80px] pt-[40px]" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          {items.map(item => (<div key={item} className={`h-[40px] flex items-center justify-center snap-center text-sm transition-all ${item === value ? 'font-black text-zinc-900 text-lg' : 'text-zinc-400'}`}>{item}{unit}</div>))}
        </div>
      </div>
    );
  };

  const renderSimpleForm = () => {
    const notifyMaxDays = new Date(notifyYear, notifyMonth, 0).getDate();
    return (
      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        <div className="space-y-2"><label className="text-xs font-extrabold text-zinc-950 uppercase tracking-tighter">일정 내용 *</label><input type="text" required placeholder="예: 홍길동 결혼식 13:00" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:border-zinc-900 transition font-medium" autoFocus /></div>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-zinc-50 rounded-xl border border-zinc-100">
            <div className="flex items-center gap-3"><div className={`p-2 rounded-full transition-colors ${isNotify ? 'bg-zinc-900 text-white' : 'bg-zinc-200 text-zinc-400'}`}>{isNotify ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}</div><div><p className="text-sm font-bold text-zinc-900">알림 설정</p><p className="text-[10px] text-zinc-400">일정 시작 전 푸시 알림을 받습니다.</p></div></div>
            <button type="button" onClick={async () => { if (!isNotify) { const granted = await requestNotificationPermission(); if (granted) setIsNotify(true); else alert('알림 권한이 거부되었습니다.'); } else { setIsNotify(false); } }} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${isNotify ? 'bg-zinc-900' : 'bg-zinc-200'}`}><span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isNotify ? 'translate-x-6' : 'translate-x-1'}`} /></button>
          </div>
          {isNotify && (
            <div className="animate-fade-in space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest px-1">알림 날짜</label>
                <div className="grid grid-cols-4 gap-2">{[{id:'1',label:'1일전'},{id:'2',label:'2일전'},{id:'3',label:'3일전'},{id:'custom',label:'직접'}].map(opt => (<button key={opt.id} type="button" onClick={() => setNotifyDays(opt.id as any)} className={`py-2 text-[10px] font-bold rounded-lg border transition-all ${notifyDays === opt.id ? 'bg-zinc-800 text-white border-zinc-800 shadow-sm' : 'bg-zinc-100 text-zinc-500 border-zinc-100 hover:border-zinc-300'}`}>{opt.label}</button>))}</div>
                {notifyDays === 'custom' && (
                  <div className="flex gap-2 items-center pt-1 animate-fade-in">
                    <WheelPicker items={years} value={notifyYear} onChange={setNotifyYear} unit="년" />
                    <WheelPicker items={Array.from({length: 12}, (_, i) => i + 1)} value={notifyMonth} onChange={setNotifyMonth} unit="월" />
                    <WheelPicker items={Array.from({length: notifyMaxDays}, (_, i) => i + 1)} value={notifyDay} onChange={setNotifyDay} unit="일" />
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest px-1">알림 시각</label>
                <div className="flex gap-2 items-center">
                  <WheelPicker items={Array.from({length: 24}, (_, i) => i)} value={notifyHour} onChange={setNotifyHour} unit="시" />
                  <WheelPicker items={Array.from({length: 6}, (_, i) => i * 10)} value={notifyMinute} onChange={setNotifyMinute} unit="분" />
                </div>
              </div>
              <p className="text-center text-[10px] text-[#4F7A6E] font-bold bg-[#E8F5E9] py-2 rounded-lg border border-[#d2e7d4]">
                {notifyDays === 'custom' ? `${notifyYear}년 ${notifyMonth}월 ${notifyDay}일` : `${notifyDays}일 전`} {notifyHour >= 12 ? '오후' : '오전'} {notifyHour > 12 ? notifyHour-12 : (notifyHour === 0 ? 12 : notifyHour)}시 {notifyMinute}분에 알림이 울립니다.
              </p>
            </div>
          )}
        </div>
        <div className="flex gap-3 pt-2"><button type="button" onClick={handleCloseForm} className="flex-1 py-3 bg-zinc-100 text-zinc-600 font-bold rounded-xl hover:bg-zinc-200 transition">취소</button><button type="submit" className="flex-1 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-black transition shadow-lg">{editingId ? '수정 완료' : '일정 등록'}</button></div>
      </form>
    );
  };

  const renderFullForm = () => {
    const maxDays = new Date(dYear, dMonth, 0).getDate();
    return (
      <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5"><label className="text-xs font-bold text-zinc-500">성함 *</label><input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 border border-zinc-200 rounded-xl focus:outline-none" /></div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-zinc-500">부조 일자 *</label>
            <div className="flex gap-1.5">
              <select value={dYear} onChange={(e) => handleDateDropdownChange(parseInt(e.target.value), dMonth, dDay)} className="flex-1 bg-zinc-50 border border-zinc-200 rounded-xl px-2 py-2 text-sm">{years.map(y => <option key={y} value={y}>{y}년</option>)}</select>
              <select value={dMonth} onChange={(e) => handleDateDropdownChange(dYear, parseInt(e.target.value), dDay)} className="flex-1 bg-zinc-50 border border-zinc-200 rounded-xl px-2 py-2 text-sm">{Array.from({length: 12}).map((_, i) => <option key={i+1} value={i+1}>{i+1}월</option>)}</select>
              <select value={dDay} onChange={(e) => handleDateDropdownChange(dYear, dMonth, parseInt(e.target.value))} className="flex-1 bg-zinc-50 border border-zinc-200 rounded-xl px-2 py-2 text-sm">{Array.from({length: maxDays}).map((_, i) => <option key={i+1} value={i+1}>{i+1}일</option>)}</select>
            </div>
          </div>
        </div>
        <div className="space-y-1.5"><label className="text-xs font-bold text-zinc-500">경조 사유</label><div className="grid grid-cols-5 gap-1.5">{(['wedding', 'funeral', 'birthday', 'sixty', 'other'] as EventType[]).map(ev => (<button key={ev} type="button" onClick={() => setEventType(ev)} className={`py-2 border text-[10px] font-bold rounded-lg transition ${eventType === ev ? 'bg-zinc-900 text-white' : 'bg-white text-zinc-400'}`}>{EVENT_BUBBLES[ev].label.split(' ')[1]}</button>))}</div></div>
        <div className="space-y-1.5"><label className="text-xs font-bold text-zinc-500">금액 *</label><div className="relative"><input type="text" required value={amountStr} onChange={(e) => { const clean = e.target.value.replace(/[^0-9]/g, ''); setAmountStr(clean ? parseInt(clean, 10).toLocaleString() : '0'); }} className="w-full pl-4 pr-10 py-2.5 border border-zinc-200 rounded-xl font-mono font-bold" /><span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-zinc-400">원</span></div><div className="flex flex-wrap gap-1.5">{[30000, 50000, 100000, 200000].map(p => (<button key={p} type="button" onClick={() => addPresetAmount(p)} className="px-2 py-1 text-[10px] border border-zinc-100 rounded-lg">+{p/10000}만</button>))}</div></div>
        <div className="space-y-1.5"><label className="text-xs font-bold text-zinc-500">관계</label><div className="flex flex-wrap gap-1.5" id="form_rel_presets">{['직장 동료', '친구', '가족/친척', '기타'].map(rel => (<button key={rel} type="button" onClick={() => setRelationship(rel)} className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition ${relationship === rel ? 'bg-zinc-900 text-white border-zinc-900' : 'bg-white text-zinc-400 border-zinc-200 hover:border-zinc-400'}`}>{rel}</button>))}</div></div>
        <div className="space-y-1.5 pt-2"><label className="text-xs font-bold text-zinc-500">참석 여부</label><div className="flex gap-2"><button type="button" onClick={() => setAttended(true)} className={`flex-1 py-2 text-xs font-bold rounded-lg border ${attended ? 'bg-zinc-900 text-white' : 'bg-white'}`}>참석</button><button type="button" onClick={() => setAttended(false)} className={`flex-1 py-2 text-xs font-bold rounded-lg border ${!attended ? 'bg-zinc-900 text-white' : 'bg-white'}`}>불참</button></div></div>
        <div className="flex items-center justify-end gap-2 pt-4 border-t border-zinc-100"><button type="button" onClick={handleCloseForm} className="px-4 py-2 bg-white text-xs font-bold border border-zinc-200 rounded-xl">나가기</button><button type="submit" className="px-6 py-2 bg-zinc-900 text-white text-xs font-bold rounded-xl uppercase">등록</button></div>
      </form>
    );
  };

  // 6. Main Render
  if (isHomeQuickAdd) {
    if (!isFormOpen) return null;
    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fade-in" id="record_form_modal">
        <div className="bg-white w-full max-w-lg shadow-2xl rounded-2xl overflow-hidden transform transition animate-scale-up">
          <div className="flex items-center justify-between p-5 border-b border-zinc-100">{renderHeaderBadges()}<button onClick={handleCloseForm} className="p-1 text-zinc-400 hover:text-zinc-900"><X className="w-6 h-6" /></button></div>
          {renderFullForm()}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in" id="records_panel">
      <div className="bg-white border border-zinc-100 p-5 rounded-2xl shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-1">
            <select value={viewDate.getFullYear()} onChange={handleYearChange} className="bg-transparent font-serif font-black italic text-zinc-900 text-xl focus:outline-none cursor-pointer">{years.map(y => <option key={y} value={y}>{y}년</option>)}</select>
            <select value={viewDate.getMonth()} onChange={handleMonthChange} className="bg-transparent font-serif font-black italic text-zinc-900 text-xl focus:outline-none cursor-pointer">{Array.from({length: 12}).map((_, i) => <option key={i} value={i}>{i+1}월</option>)}</select>
          </div>
          <div className="flex items-center gap-1"><button onClick={() => changeMonth(-1)} className="p-2 hover:bg-zinc-50 rounded-full transition"><ChevronLeft className="w-5 h-5" /></button><button onClick={() => setViewDate(new Date())} className="px-3 py-1 text-[10px] font-bold border border-zinc-200 hover:bg-zinc-900 hover:text-white transition">오늘</button><button onClick={() => changeMonth(1)} className="p-2 hover:bg-zinc-50 rounded-full transition"><ChevronRight className="w-5 h-5" /></button></div>
        </div>
        <div className="grid grid-cols-7 gap-1 mb-2">{['일', '월', '화', '수', '목', '금', '토'].map((d, i) => (<div key={d} className={`text-center text-[10px] font-bold uppercase pb-2 ${i === 0 ? 'text-rose-500' : i === 6 ? 'text-blue-500' : 'text-zinc-400'}`}>{d}</div>))}</div>
        <div className="grid grid-cols-7 gap-1">
          {daysInMonth.map((day, idx) => {
            if (day === null) return <div key={`empty-${idx}`} className="h-12"></div>;
            const dStr = `${viewDate.getFullYear()}-${(viewDate.getMonth() + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
            const isSelected = selectedDateStr === dStr;
            const hasRecord = hasRecordsOnDate(day);
            const isToday = new Date().toISOString().split('T')[0] === dStr;
            return (<button key={dStr} onClick={() => setSelectedDateStr(dStr)} className={`h-12 flex flex-col items-center justify-center relative border transition rounded-lg ${isSelected ? 'bg-zinc-900 text-white border-zinc-900 shadow-md z-10' : isToday ? 'bg-zinc-50 border-zinc-400 text-zinc-900 font-bold' : 'bg-white border-zinc-100 text-zinc-800'}`}><span className="text-xs">{day}</span>{hasRecord && <div className={`w-1.5 h-1.5 rounded-full mt-1 ${isSelected ? 'bg-white' : 'bg-rose-600'}`}></div>}</button>);
          })}
        </div>
      </div>
      <div className="bg-white border border-zinc-100 p-5 rounded-2xl shadow-sm space-y-4 flex flex-col">
        <div className="flex items-center gap-2 pb-2 border-b border-zinc-50"><CalendarIcon className="w-4 h-4 text-zinc-400" /><span className="text-sm font-bold text-zinc-900">{selectedDateStr} 일정</span></div>
        <div className="space-y-2 flex-1 min-h-[100px]">
          {recordsOnSelectedDate.length > 0 ? recordsOnSelectedDate.map(record => (
            <div key={record.id} onClick={() => setSelectedRecordId(record.id)} className={`p-4 rounded-xl border transition cursor-pointer flex items-center justify-between ${selectedRecordId === record.id ? 'bg-zinc-900 border-zinc-900 text-white' : 'bg-zinc-50 border-zinc-100 text-zinc-900 hover:border-zinc-300'}`}><div className="flex items-center gap-3"><div className={`p-2 rounded-lg shadow-xs ${selectedRecordId === record.id ? 'bg-zinc-800' : 'bg-white'}`}><Clock className={`w-4 h-4 ${selectedRecordId === record.id ? 'text-white' : 'text-zinc-400'}`} /></div><div><div className="text-sm font-bold">{record.name}</div><div className={`text-[10px] flex items-center gap-2 ${selectedRecordId === record.id ? 'text-zinc-300' : 'text-zinc-400'}`}><span>{record.memo}</span></div></div></div>{selectedRecordId === record.id && <Check className="w-4 h-4 text-white" />}</div>
          )) : <div className="py-10 text-center text-zinc-400 text-xs italic">등록된 일정이 없습니다.</div>}
        </div>
        <div className="grid grid-cols-3 gap-2 pt-4 border-t border-zinc-50">
          <button onClick={() => handleOpenAddForm('sent', selectedDateStr)} className="px-4 py-3 bg-zinc-900 text-white text-xs font-bold rounded-xl hover:bg-black transition flex items-center justify-center gap-1.5 shadow-sm"><Plus className="w-4 h-4" /> 등록</button>
          <button disabled={!selectedRecordId} onClick={() => currentSelectedRecord && handleOpenEditForm(currentSelectedRecord)} className="px-4 py-3 bg-white border border-zinc-200 text-zinc-700 text-xs font-bold rounded-xl hover:bg-zinc-50 disabled:opacity-30 transition flex items-center justify-center gap-1.5"><Edit className="w-4 h-4" /> 수정</button>
          <button disabled={!selectedRecordId} onClick={() => { if(selectedRecordId && confirm('삭제하시겠습니까?')) onDeleteRecord(selectedRecordId); }} className="px-4 py-3 bg-white border border-rose-100 text-rose-600 text-xs font-bold rounded-xl hover:bg-rose-50 disabled:opacity-30 transition flex items-center justify-center gap-1.5"><Trash2 className="w-4 h-4" /> 삭제</button>
        </div>
      </div>
      {isFormOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white w-full max-w-lg shadow-2xl rounded-2xl overflow-hidden transform transition animate-scale-up">
            <div className="flex items-center justify-between p-5 border-b border-zinc-100"><h3 className="font-bold text-zinc-900">{editingId ? '🗓️ 일정 수정' : '📅 새로운 일정 등록'}</h3><button onClick={handleCloseForm} className="p-1 text-zinc-400 hover:text-zinc-900"><X className="w-6 h-6" /></button></div>
            {(editingId && currentSelectedRecord && currentSelectedRecord.amount > 0) || (quickAddType) ? renderFullForm() : renderSimpleForm()}
          </div>
        </div>
      )}
    </div>
  );
}

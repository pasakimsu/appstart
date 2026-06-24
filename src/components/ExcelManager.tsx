import React from 'react';
import * as XLSX from 'xlsx';
import { BojogumRecord, EventType } from '../types';
import {
  FileSpreadsheet,
  Download,
  Upload,
  FileText,
  ShieldCheck,
  FileUp,
  Info
} from 'lucide-react';

interface ExcelManagerProps {
  records: BojogumRecord[];
  onOpenImport: () => void;
  onRestoreData?: (records: BojogumRecord[]) => void;
}

export default function ExcelManager({ records, onOpenImport, onRestoreData }: ExcelManagerProps) {

  // --- Excel Logic ---
  const downloadTemplate = () => {
    const headers = [['날짜(YYYY-MM-DD)', '성함', '금액', '구분(보냄/받음)', '경조사종류(결혼/장례/돌/환갑)', '관계', '참석여부(참석/불참)', '식사여부(함/안함)', '메모']];
    const data = [['2024-07-06', '홍길동', 50000, '보냄', '결혼식', '친구', '참석', '함', '가이드 샘플']];
    const worksheet = XLSX.utils.aoa_to_sheet([...headers, ...data]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "양식");
    XLSX.writeFile(workbook, '부조금_업로드_양식.xlsx');
  };

  const exportToExcel = () => {
    if (records.length === 0) { alert('추출할 데이터가 없습니다.'); return; }
    const EVENT_LABEL: Record<EventType, string> = { wedding: '결혼식', funeral: '장례식', birthday: '돌잔치', sixty: '환갑/칠순', other: '기타' };
    const exportData = records.map(r => ({
      '날짜': r.date, '성함': r.name, '금액': r.amount, '구분': r.type === 'sent' ? '보냄' : '받음',
      '경조사': EVENT_LABEL[r.eventType] || '기타', '관계': r.relationship, '참석여부': r.attended ? '참석' : '불참',
      '식사여부': r.mealOption === 'none' ? '안함' : '함', '메모': r.memo
    }));
    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "장부내역");
    XLSX.writeFile(workbook, `부조금_장부_추출_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <div className="space-y-6 animate-fade-in pb-20" id="excel_manager_panel">

      {/* Header Info */}
      <div className="bg-white p-6 border border-zinc-100 rounded-2xl shadow-sm space-y-2">
        <h3 className="font-serif font-black italic text-zinc-900 text-[18px] leading-tight">
          가져오기는 간편하게, 보관은 안전하게!
        </h3>
        <p className="text-[11px] text-zinc-500 leading-relaxed">
          엑셀 업로드로 과거 내역을 쉽게 등록하고 편하게 검색하세요. 데이터는 외부 유출 걱정 없이 핸드폰에만 저장되며, 원할 때 언제든 다시 파일로 추출 가능합니다.
        </p>
      </div>

      {/* How to Use Section */}
      <div className="bg-white border border-zinc-100 p-6 rounded-2xl shadow-sm space-y-4">
        <h4 className="text-[13px] font-black text-zinc-900 flex items-center gap-2">
          <Info className="w-4 h-4 text-[#4F7A6E]" />
          장부 데이터 등록 방법
        </h4>

        <div className="space-y-4">
          <div className="flex gap-4">
            <div className="flex-shrink-0 w-6 h-6 bg-zinc-900 text-white text-[11px] font-black rounded-full flex items-center justify-center">1</div>
            <div className="space-y-1">
              <p className="text-[12px] font-bold text-zinc-900">양식 내려받기</p>
              <p className="text-[10px] text-zinc-400 leading-normal">아래 [양식 받기] 버튼을 눌러 엑셀 폼을 저장하세요.</p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex-shrink-0 w-6 h-6 bg-zinc-900 text-white text-[11px] font-black rounded-full flex items-center justify-center">2</div>
            <div className="space-y-1">
              <p className="text-[12px] font-bold text-zinc-900">내역 작성</p>
              <p className="text-[10px] text-zinc-400 leading-normal">받은 엑셀 양식에 맞춰 부조금 정보를 정확히 기입하세요.</p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex-shrink-0 w-6 h-6 bg-zinc-900 text-white text-[11px] font-black rounded-full flex items-center justify-center">3</div>
            <div className="space-y-1">
              <p className="text-[12px] font-bold text-zinc-900">파일 업로드</p>
              <p className="text-[10px] text-zinc-400 leading-normal">[엑셀 파일 업로드]를 눌러 작성한 파일을 선택하면 등록 완료!</p>
            </div>
          </div>
        </div>
      </div>

      {/* Excel Tools Grid */}
      <div className="grid grid-cols-1 gap-3">
        {/* Import */}
        <div className="bg-white border border-zinc-100 p-5 rounded-2xl shadow-sm space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-zinc-100 rounded-lg"><FileUp className="w-5 h-5 text-zinc-900" /></div>
            <div>
              <h4 className="text-sm font-bold text-zinc-900">엑셀 가져오기 (등록)</h4>
              <p className="text-[10px] text-zinc-400">외부 엑셀 파일을 업로드하여 장부에 등록합니다.</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={onOpenImport} className="flex-1 py-3 bg-zinc-900 text-white text-xs font-bold rounded-xl active:scale-95 transition">엑셀 파일 업로드</button>
            <button onClick={downloadTemplate} className="px-4 py-3 bg-white border border-zinc-200 text-zinc-700 text-xs font-bold rounded-xl active:scale-95 transition">양식 받기</button>
          </div>
        </div>

        {/* Export */}
        <div className="bg-white border border-zinc-100 p-5 rounded-2xl shadow-sm flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600"><Download className="w-5 h-5" /></div>
            <div>
              <h4 className="text-sm font-bold text-zinc-900">엑셀 내보내기 (추출)</h4>
              <p className="text-[10px] text-zinc-400">모든 내역을 .xlsx로 추출합니다.</p>
            </div>
          </div>
          <button onClick={exportToExcel} className="px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-lg active:scale-95 transition">추출하기</button>
        </div>
      </div>

      {/* Security Tip */}
      <div className="bg-[#FAF8F5] p-4 border border-zinc-100 rounded-xl flex gap-3 items-start">
        <ShieldCheck className="w-5 h-5 text-zinc-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="text-xs font-bold text-zinc-700">데이터 보안 안내</p>
          <p className="text-[10px] text-zinc-500 leading-relaxed">
            엑셀 파일에는 모든 개인 부조 정보가 포함되어 있습니다. 파일 공유 시 개인정보 유출에 유의하시기 바라며, 중요한 데이터는 정기적으로 추출하여 보관하는 것을 권장합니다.
          </p>
        </div>
      </div>

    </div>
  );
}

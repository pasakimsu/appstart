import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { BojogumRecord, RecordType, EventType } from '../types';
import { 
  X, 
  Upload, 
  FileSpreadsheet, 
  Check, 
  AlertTriangle, 
  Info,
  Calendar,
  DollarSign,
  User,
  HelpCircle,
  FileText
} from 'lucide-react';

interface ExcelImporterProps {
  onClose: () => void;
  onImport: (newRecords: Omit<BojogumRecord, 'id'>[]) => void;
}

interface ParsedRow {
  date: string;
  name: string;
  type: RecordType;
  eventType: EventType;
  amount: number;
  relationship: string;
  attended: boolean;
  mealOption: 'none' | 'eat' | 'with_guest';
  memo: string;
  isValid: boolean;
  errors: string[];
}

export default function ExcelImporter({ onClose, onImport }: ExcelImporterProps) {
  const [dragActive, setDragActive] = useState(false);
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [fileName, setFileName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Advanced Date Parser for Excel
  const parseExcelDate = (val: any): string => {
    if (!val) {
      return new Date().toISOString().split('T')[0];
    }

    // 1. Handle JS Date Object (common when XLSX cellDates: true)
    if (val instanceof Date) {
      // Fix for timezone shifts: just extract YYYY-MM-DD
      const year = val.getFullYear();
      const month = (val.getMonth() + 1).toString().padStart(2, '0');
      const day = val.getDate().toString().padStart(2, '0');
      return `${year}-${month}-${day}`;
    }

    // 2. Handle Excel Serial Number (e.g., 45479)
    if (typeof val === 'number') {
      try {
        const date = new Date(Math.round((val - 25569) * 86400 * 1000));
        if (!isNaN(date.getTime())) {
          return date.toISOString().split('T')[0];
        }
      } catch (e) {}
    }

    // 3. Handle Strings (Clean up various formats)
    const str = String(val).trim();
    const cleaned = str.replace(/[\.\/]/g, '-');

    // YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}/.test(cleaned)) {
      return cleaned.substring(0, 10);
    }

    // YYYYMMDD
    if (/^\d{8}$/.test(cleaned)) {
      return `${cleaned.substring(0,4)}-${cleaned.substring(4,6)}-${cleaned.substring(6,8)}`;
    }

    return new Date().toISOString().split('T')[0];
  };

  const parseType = (val: any): RecordType => {
    const str = String(val || '').trim();
    if (str.includes('받') || str.includes('수입') || str.includes('입금')) return 'received';
    return 'sent';
  };

  const parseEventType = (val: any): EventType => {
    const str = String(val || '').trim();
    if (str.includes('결혼') || str.includes('축의')) return 'wedding';
    if (str.includes('장례') || str.includes('부고') || str.includes('조의')) return 'funeral';
    if (str.includes('돌')) return 'birthday';
    if (str.includes('환갑') || str.includes('칠순') || str.includes('생신')) return 'sixty';
    return 'other';
  };

  const parseAmount = (val: any): number => {
    if (typeof val === 'number') return val;
    const str = String(val || '').replace(/[^0-9]/g, '');
    return parseInt(str, 10) || 0;
  };

  const parseAttended = (val: any): boolean => {
    const str = String(val || '').trim();
    if (str === '불참' || str === 'X' || str === '안함') return false;
    return true;
  };

  const parseMealOption = (val: any, attended: boolean): 'none' | 'eat' | 'with_guest' => {
    if (!attended) return 'none';
    const str = String(val || '').trim();
    if (str === '안함' || str === 'X' || str === '무') return 'none';
    if (str.includes('동반') || str.includes('가족') || str.includes('하객')) return 'with_guest';
    return 'eat';
  };

  const parseSpreadsheetFile = (file: File) => {
    setFileName(file.name);
    setErrorMsg('');
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        if (!data) throw new Error('파일을 읽을 수 없습니다.');
        
        // Use {cellDates: true} to get native JS dates from Excel
        const workbook = XLSX.read(data, { type: 'array', cellDates: true });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
        if (rows.length < 2) throw new Error('데이터가 부족합니다.');

        const headers = rows[0].map(h => String(h || '').trim().toLowerCase());
        
        // Match column indices
        const getIdx = (keywords: string[]) => headers.findIndex(h => keywords.some(k => h.includes(k)));

        const dateIdx = getIdx(['날짜', '일자', 'date']);
        const nameIdx = getIdx(['성함', '이름', 'name']);
        const amountIdx = getIdx(['금액', '액수', 'amount']);
        const typeIdx = getIdx(['구분', '유형', 'type']);
        const eventIdx = getIdx(['종류', '행사', 'event']);
        const relIdx = getIdx(['관계', '소속', 'relationship']);
        const attendIdx = getIdx(['참석', 'attended']);
        const mealIdx = getIdx(['식사', 'meal']);
        const memoIdx = getIdx(['메모', '비고', 'memo']);

        const results: ParsedRow[] = [];

        for (let i = 1; i < rows.length; i++) {
          const row = rows[i];
          if (!row || row.length === 0 || row.every(v => !v)) continue;

          const errors: string[] = [];
          const name = String(row[nameIdx] || '').trim();
          const amount = parseAmount(row[amountIdx]);
          const attended = parseAttended(row[attendIdx]);

          if (!name) errors.push('성함 누락');
          if (amount <= 0) errors.push('금액 오류');

          results.push({
            date: parseExcelDate(row[dateIdx]),
            name,
            type: parseType(row[typeIdx]),
            eventType: parseEventType(row[eventIdx]),
            amount,
            relationship: String(row[relIdx] || '지인').trim(),
            attended,
            mealOption: parseMealOption(row[mealIdx], attended),
            memo: String(row[memoIdx] || '').trim(),
            isValid: errors.length === 0,
            errors
          });
        }

        setParsedRows(results);
      } catch (err: any) {
        setErrorMsg(err.message || '파싱 오류');
      }
    };

    reader.readAsArrayBuffer(file);
  };

  const downloadDemoTemplate = () => {
    const headers = [['날짜(YYYY-MM-DD)', '성함', '금액', '구분(보냄/받음)', '경조사종류', '관계', '참석여부(참석/불참)', '식사여부(함/안함)', '메모']];
    const data = [
      ['2024-07-06', '홍길동', 50000, '보냄', '결혼식', '친구', '참석', '함', '가이드 샘플'],
      ['2024-07-10', '이영희', 100000, '받음', '결혼식', '가족', '참석', '함', '가이드 샘플']
    ];

    const worksheet = XLSX.utils.aoa_to_sheet([...headers, ...data]);
    worksheet['!cols'] = [{ wch: 15 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 15 }, { wch: 10 }, { wch: 12 }, { wch: 10 }, { wch: 20 }];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "양식");
    XLSX.writeFile(workbook, '부조금_업로드_양식.xlsx');
  };

  const EVENT_LABEL: Record<EventType, string> = {
    wedding: '💍 결혼식', funeral: '🕯️ 장례식', birthday: '👶 돌잔치', sixty: '🎂 환갑/칠순', other: '🎉 기타'
  };

  return (
    <div className="fixed inset-0 bg-[#1A1A1A]/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in" id="excel_import_modal">
      <div className="bg-[#FAF8F5] w-full max-w-4xl shadow-2xl border-2 border-[#1A1A1A] overflow-hidden transform transition animate-scale-up flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[#1A1A1A]/15 bg-[#EFECE6] shrink-0">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-[#1A1A1A]" />
            <h3 className="font-serif font-bold italic text-[#1A1A1A] text-lg">엑셀 장부 일괄 업로드</h3>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-[#1A1A1A]/5 text-[#1A1A1A]/70 transition cursor-pointer"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {errorMsg && <div className="bg-rose-50 border border-rose-200 p-4 text-rose-700 text-sm font-bold">{errorMsg}</div>}

          {parsedRows.length === 0 ? (
            <div className="space-y-6">
              <div
                onDragOver={(e) => {e.preventDefault(); setDragActive(true);}}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {e.preventDefault(); setDragActive(false); if(e.dataTransfer.files?.[0]) parseSpreadsheetFile(e.dataTransfer.files[0]);}}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed p-10 text-center cursor-pointer transition ${dragActive ? 'border-[#1A1A1A] bg-[#1A1A1A]/5' : 'border-[#1A1A1A]/20 hover:border-[#1A1A1A] bg-white'}`}
              >
                <input type="file" ref={fileInputRef} onChange={(e) => e.target.files?.[0] && parseSpreadsheetFile(e.target.files[0])} accept=".xlsx, .xls, .csv" className="hidden" />
                <Upload className="w-12 h-12 text-[#1A1A1A]/30 mx-auto stroke-1 mb-3 animate-pulse" />
                <p className="text-sm font-semibold text-[#1A1A1A]">파일을 여기로 끌어오거나 클릭하세요</p>
                <p className="text-[11px] text-[#1A1A1A]/40 mt-1.5">사용자가 작성한 날짜와 한글을 정확히 인식합니다.</p>
              </div>

              <div className="bg-white border border-[#1A1A1A]/10 p-5 rounded-sm flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-[#1A1A1A]">정확한 양식이 필요하신가요?</p>
                  <p className="text-[11px] text-[#1A1A1A]/50">한글 깨짐 없는 표준 엑셀 양식을 다운로드하여 작성해 보세요.</p>
                </div>
                <button onClick={downloadDemoTemplate} className="px-4 py-2 bg-[#1A1A1A] text-[#F5F2ED] text-xs font-bold flex items-center gap-2 hover:bg-black transition">
                  <FileText className="w-4 h-4" /> 양식 다운로드
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4 animate-scale-up">
              <div className="flex justify-between items-end">
                <p className="text-xs font-bold text-zinc-500">데이터 검증 결과 ({parsedRows.length}행)</p>
                <button onClick={() => setParsedRows([])} className="text-[10px] underline text-zinc-400 font-bold">파일 다시 선택</button>
              </div>
              <div className="border border-[#1A1A1A]/15 bg-white max-h-80 overflow-y-auto">
                <table className="w-full text-center border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-[#FAF8F5] border-b font-bold text-[#1A1A1A]/50">
                      <th className="py-2.5 border-r">날짜</th><th className="py-2.5 border-r">성함</th><th className="py-2.5 border-r">금액</th><th className="py-2.5 border-r">구분</th><th className="py-2.5">경조사</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {parsedRows.map((r, i) => (
                      <tr key={i} className={!r.isValid ? 'bg-rose-50 text-rose-700' : 'hover:bg-zinc-50 transition'}>
                        <td className="py-2 border-r font-mono">{r.date}</td>
                        <td className="py-2 border-r font-bold">{r.name}</td>
                        <td className="py-2 border-r">₩{r.amount.toLocaleString()}</td>
                        <td className="py-2 border-r">{r.type === 'sent' ? '보냄' : '받음'}</td>
                        <td className="py-2">{EVENT_LABEL[r.eventType]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!parsedRows.every(r => r.isValid) && (
                <p className="text-[10px] text-rose-600 font-bold">! 일부 행에 오류가 있습니다. 붉게 표시된 데이터는 기입에서 제외됩니다.</p>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 p-5 border-t border-[#1A1A1A]/10 bg-[#FAF8F5] shrink-0">
          <button onClick={onClose} className="px-4 py-2 bg-white text-xs font-bold border border-zinc-200">취소</button>
          {parsedRows.length > 0 && (
            <button
              onClick={() => {
                const valid = parsedRows.filter(r => r.isValid);
                if (valid.length > 0) {
                  onImport(valid);
                  alert(`${valid.length}건의 기록이 성공적으로 장부에 기입되었습니다.`);
                  onClose();
                } else {
                  alert('등록할 수 있는 정상 데이터가 없습니다.');
                }
              }}
              className="px-5 py-2 bg-[#1A1A1A] text-white text-xs font-bold shadow-md hover:bg-black transition"
            >
              장부 일괄 기입 완료 ({parsedRows.filter(r => r.isValid).length}건)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

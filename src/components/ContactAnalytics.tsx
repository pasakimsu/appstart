import { useMemo, useState } from 'react';
import { BojogumRecord, ContactSummary } from '../types';
import { 
  Users, 
  Search, 
  PlusCircle, 
  Info
} from 'lucide-react';

interface ContactAnalyticsProps {
  records: BojogumRecord[];
  onQuickAddFromContact: (name: string, relationship: string) => void;
}

export default function ContactAnalytics({ records, onQuickAddFromContact }: ContactAnalyticsProps) {
  const [searchQuery, setSearchQuery] = useState('');

  // Aggregate stats per Person
  const contactBalances = useMemo(() => {
    const list: Record<string, ContactSummary> = {};

    records.forEach(r => {
      const cleanName = r.name.trim();
      if (!list[cleanName]) {
        list[cleanName] = {
          name: cleanName,
          relationship: r.relationship,
          sentTotal: 0,
          receivedTotal: 0,
          balance: 0,
          records: []
        };
      }

      // Update values
      if (r.type === 'sent') {
        list[cleanName].sentTotal += r.amount;
      } else {
        list[cleanName].receivedTotal += r.amount;
      }

      // Sync relationship to latest recorded one if needed
      list[cleanName].relationship = r.relationship;
      list[cleanName].records.push(r);
    });

    // Compute balance for each (Received - Sent)
    Object.keys(list).forEach(key => {
      list[key].balance = list[key].receivedTotal - list[key].sentTotal;
      // Sort individual contact records by date descending
      list[key].records.sort((a,b) => b.date.localeCompare(a.date));
    });

    return Object.values(list);
  }, [records]);

  // Filter contacts by search query
  const filteredContacts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return contactBalances;
    return contactBalances.filter(c => 
      c.name.toLowerCase().includes(query) || 
      c.relationship.toLowerCase().includes(query)
    );
  }, [contactBalances, searchQuery]);

  return (
    <div className="space-y-6 animate-fade-in" id="contact_analytics_panel">
      
      {/* Search Header */}
      <div className="bg-white p-6 border border-[#1A1A1A]/10 shadow-3xs space-y-4" id="contacts_filter_card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-serif italic font-bold text-[#1A1A1A] text-lg flex items-center gap-1.5 uppercase tracking-wide">
              <Users className="w-5 h-5 text-[#1A1A1A]/70" />
              인맥 교류 품앗이 평정 장부 (互惠 대조표)
            </h3>
            <p className="text-xs text-[#1A1A1A]/50">인물 관계별 누적 은혜와 정성의 기브앤테이크 수지 밸런스를 측정하고, 결례 없는 품격을 검증합니다.</p>
          </div>
          
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1A1A1A]/40" />
            <input 
              id="contacts_search_input"
              type="text"
              placeholder="상대 성명 또는 소속 검색..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-[#FAF8F5] border border-[#1A1A1A]/10 text-xs text-[#1A1A1A] placeholder-[#1A1A1A]/40 focus:outline-none focus:border-[#1A1A1A] font-serif italic"
            />
          </div>
        </div>
      </div>

      {/* Grid List explaining results */}
      {filteredContacts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="contacts_grid">
          {filteredContacts.map(c => {
            const isZero = c.balance === 0;
            const isPositive = c.balance > 0; // Means they paid me more than I paid them (I need to return favors)
            const isNegative = c.balance < 0; // Means I paid them more than they paid me (They owe me or I took care of them)
            
            return (
              <div key={c.name} className="bg-white p-5 border border-[#1A1A1A]/10 shadow-3xs hover:border-[#1A1A1A]/30 transition flex flex-col justify-between space-y-4" id={`contact_card_${c.name}`}>
                
                {/* Contact Card Header */}
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-serif font-bold text-base text-[#1A1A1A] flex items-center gap-1">
                      {c.name}
                    </h4>
                    <span className="text-[9px] tracking-widest uppercase font-bold px-2 py-0.5 mt-1 inline-block bg-[#FAF8F5] border border-[#1A1A1A]/10 text-[#1A1A1A]/60">
                      {c.relationship}
                    </span>
                  </div>

                  <button 
                    id={`contact_quick_add_${c.name}`}
                    onClick={() => onQuickAddFromContact(c.name, c.relationship)}
                    className="px-2.5 py-1 text-[9px] uppercase tracking-widest bg-white border border-[#1A1A1A]/10 hover:border-[#1A1A1A] text-[#1A1A1A]/50 hover:text-black transition cursor-pointer flex items-center gap-1.5 font-semibold"
                    type="button"
                    title="이 상대방의 새 장부 속성 임포트 추가"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    새 기입
                  </button>
                </div>

                {/* Sub-balances columns */}
                <div className="grid grid-cols-2 gap-2 bg-[#FAF8F5] p-3 border border-[#1A1A1A]/5">
                  <div className="text-center md:text-left">
                    <span className="text-[9px] font-bold text-[#1A1A1A]/40 block uppercase tracking-wider">내가 보낸 총액</span>
                    <span className="text-xs font-mono font-semibold text-[#1A1A1A] block mt-0.5 whitespace-nowrap">₩{c.sentTotal.toLocaleString()}</span>
                  </div>
                  <div className="text-center md:text-left border-l border-[#1A1A1A]/10 pl-3">
                    <span className="text-[9px] font-bold text-[#1A1A1A]/40 block uppercase tracking-wider">내가 받은 총액</span>
                    <span className="text-xs font-mono font-semibold text-[#1A1A1A] block mt-0.5 whitespace-nowrap">₩{c.receivedTotal.toLocaleString()}</span>
                  </div>
                </div>

                {/* Net balance slider status */}
                <div className="space-y-1">
                  <span className="text-[9px] font-bold text-[#1A1A1A]/40 block uppercase tracking-wider">부조 수지 결산</span>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs uppercase tracking-widest font-bold font-serif ${
                      isZero ? 'text-[#1A1A1A]/70' : isPositive ? 'text-[#3E523A]' : 'text-[#8E3B29]'
                    }`}>
                      {isZero ? '⚖️ 거래 균형 일치' : isPositive ? `⏳ 답례 무거움 (+₩${c.balance.toLocaleString()})` : `🌱 정성 투자중 (₩${c.balance.toLocaleString()})`}
                    </span>
                    <span className="text-[9px] font-mono font-bold text-[#1A1A1A]/40">
                      거래 {c.records.length}회
                    </span>
                  </div>
                  
                  {/* Status Tip */}
                  <p className="text-[10px] text-[#1A1A1A]/50 leading-relaxed font-serif italic">
                    {isZero && "상호간의 은혜 분양이 완전 균형 상태를 유지하고 있습니다."}
                    {isPositive && "이 상대께서 저의 경조사에 더욱 헌신해주셨습니다. 추후 반드시 보답하십시오."}
                    {isNegative && "제가 경조사 지출을 선도하여 전달했습니다. 관계의 가치가 무르익고 있습니다."}
                  </p>
                </div>

                {/* mini logs of transaction history to look back instantly */}
                <div className="border-t border-[#1A1A1A]/5 pt-3 space-y-1.5">
                  <span className="text-[9px] font-bold text-[#1A1A1A]/40 uppercase tracking-wider block">과거 교류 타임라인</span>
                  <div className="space-y-1 max-h-24 overflow-y-auto pr-1" id={`timeline_${c.name}`}>
                    {c.records.map(rec => (
                      <div key={rec.id} className="flex items-center justify-between text-[11px] text-[#1A1A1A]/70 py-0.5 border-b border-dashed border-[#1A1A1A]/5 last:border-0 font-serif">
                        <span className="truncate max-w-[130px] italic" title={rec.memo}>
                          {rec.date.substring(5)} {rec.eventType === 'wedding' ? '💍결혼' : rec.eventType === 'funeral' ? '🕯️부고' : '🎉기타'} 
                          {rec.attended ? '(참석)' : '(불참)'}
                        </span>
                        <span className={`font-mono font-bold shrink-0 text-xs ${
                          rec.type === 'sent' ? 'text-[#8E3B29]' : 'text-[#3E523A]'
                        }`}>
                          {rec.type === 'sent' ? '-' : '+'}₩{(rec.amount).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white p-16 text-center border border-[#1A1A1A]/10 shadow-3xs" id="contacts_empty_fallback">
          <Users className="w-12 h-12 text-[#1A1A1A]/20 mx-auto stroke-1 mb-3" />
          <p className="text-sm font-semibold text-[#1A1A1A]/70">등록된 인맥 교환 데이터가 없습니다.</p>
          <p className="text-xs text-[#1A1A1A]/40 mt-1 lines-normal">장부 대장에 새로운 경조사 내역을 기입해주시는 즉시,<br />거래 인물별로 통계 및 타임라인이 알아서 빌드됩니다.</p>
        </div>
      )}

      {/* Guide notice explaining traditional manners */}
      <div className="bg-[#FAF8F5] p-5 border border-[#1A1A1A]/10 flex gap-2 items-start" id="giver_tips_notice">
        <Info className="w-4.5 h-4.5 text-[#1A1A1A]/50 shrink-0 mt-0.5" />
        <p className="text-xs text-[#1A1A1A]/60 leading-relaxed font-serif">
          💡 <strong>품앗이 매너 지침</strong>: 대한민국 축의금 및 조의금 수지 균형은 상호 보완적으로 작용합니다.<br />
          일반적으로 상대방이 나의 과거 경조사에 기여한 가치와 동일하게, 혹은 최근의 식장 단가 상승분을 조금 가산하여 돌려드리는 것이 인간관계 평화의 기본 토대입니다.
        </p>
      </div>

    </div>
  );
}

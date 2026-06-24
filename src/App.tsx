import { useState, useEffect } from 'react';
import { BojogumRecord } from './types';
import { INITIAL_RECORDS } from './mockData';
import Dashboard from './components/Dashboard';
import RecordManager from './components/RecordManager';
import AiAdvisor from './components/AiAdvisor';
import ExcelManager from './components/ExcelManager';
import FirebaseSetupModal from './components/FirebaseSetupModal';
import ExcelImporter from './components/ExcelImporter';
import SettingsPanel from './components/SettingsPanel';
import { 
  Menu,
  Bell,
  X,
  Settings,
  Battery,
  Wifi,
  Signal,
  Home,
  Heart,
  Upload,
  Calendar,
  FileSpreadsheet
} from 'lucide-react';
import {
  isFirebaseSyncEnabled,
  getSavedFirebaseConfig,
  fetchRecordsFromFirestore,
  addRecordToFirestore,
  updateRecordInFirestore,
  deleteRecordFromFirestore,
  setFirebaseSyncEnabled,
  saveFirebaseConfig,
  syncAllRecordsToFirestore,
  initFirebase
} from './lib/firebaseClient';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [records, setRecords] = useState<BojogumRecord[]>([]);
  const [firebaseSync, setFirebaseSync] = useState<boolean>(isFirebaseSyncEnabled());
  const [firebaseConnected, setFirebaseConnected] = useState<boolean>(false);
  const [firebaseConfigError, setFirebaseConfigError] = useState<string>('');
  const [fcLoading, setFcLoading] = useState<boolean>(false);
  
  const [isFirebaseSetupOpen, setIsFirebaseSetupOpen] = useState(false);
  const [isExcelImporterOpen, setIsExcelImporterOpen] = useState(false);

  // Mobile menu open/close tracker
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Quick action preset tracker
  const [quickAddType, setQuickAddType] = useState<'sent' | 'received' | null>(null);
  const [globalEditingRecord, setGlobalEditingRecord] = useState<BojogumRecord | null>(null);

  // Load initial data
  useEffect(() => {
    async function loadData() {
      if (isFirebaseSyncEnabled()) {
        const config = getSavedFirebaseConfig();
        if (config) {
          setFcLoading(true);
          try {
            initFirebase(config);
            const dbRecords = await fetchRecordsFromFirestore();
            setRecords(dbRecords);
            setFirebaseConnected(true);
            setFirebaseSync(true);
            return;
          } catch (e: any) {
            console.error("Firebase load on mount failed:", e);
            setFirebaseConfigError(e.message || 'Firebase 연결 도중 오류가 발생했습니다.');
            setFirebaseConnected(false);
          } finally {
            setFcLoading(false);
          }
        }
      }
      
      try {
        const saved = localStorage.getItem('BOJOGUM_RECORDS');
        if (saved) {
          setRecords(JSON.parse(saved));
        } else {
          setRecords(INITIAL_RECORDS);
        }
      } catch (e) {
        console.error("Local load failed:", e);
        setRecords(INITIAL_RECORDS);
      }
    }
    loadData();
  }, [firebaseSync]);

  useEffect(() => {
    try {
      localStorage.setItem('BOJOGUM_RECORDS', JSON.stringify(records));
    } catch (e) {
      console.error("Failed to persist records:", e);
    }
  }, [records]);

  const handleAddRecord = async (record: Omit<BojogumRecord, 'id'>) => {
    const newRecord: BojogumRecord = {
      ...record,
      id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString()
    };
    setRecords(prev => [newRecord, ...prev]);

    if (firebaseSync && firebaseConnected) {
      try {
        await addRecordToFirestore(newRecord);
      } catch (e) {
        console.error("Firestore write failed:", e);
      }
    }
  };

  const handleUpdateRecord = async (id: string, updatedFields: Partial<BojogumRecord>) => {
    setRecords(prev => prev.map(r => r.id === id ? { ...r, ...updatedFields } : r));

    if (firebaseSync && firebaseConnected) {
      try {
        await updateRecordInFirestore(id, updatedFields);
      } catch (e) {
        console.error("Firestore update failed:", e);
      }
    }
  };

  const handleDeleteRecord = async (id: string) => {
    setRecords(prev => prev.filter(r => r.id !== id));

    if (firebaseSync && firebaseConnected) {
      try {
        await deleteRecordFromFirestore(id);
      } catch (e) {
        console.error("Firestore delete failed:", e);
      }
    }
  };

  const handleBulkImport = async (importedRecords: Omit<BojogumRecord, 'id'>[]) => {
    const mapped = importedRecords.map(r => ({
      ...r,
      id: crypto.randomUUID ? crypto.randomUUID() : Date.now().toString()
    }));
    
    setRecords(prev => [...mapped, ...prev]);

    if (firebaseSync && firebaseConnected) {
      try {
        await syncAllRecordsToFirestore(mapped);
      } catch (e) {
        console.error("Firestore bulk write failed:", e);
      }
    }
  };

  const handleDirectAddFromAi = (record: any) => {
    const todayStr = new Date().toISOString().split('T')[0];
    handleAddRecord({
      ...record,
      date: todayStr
    });
  };

  return (
    <div className="min-h-screen bg-[#EBE7DF] font-sans text-[#1A1A1A] flex items-center justify-center p-0 md:p-4 selection:bg-[#4F7A6E]/20" id="app_frame">
      
      {/* 📱 Real App-Centric Container */}
      <div className="relative w-full max-w-[430px] h-screen md:h-[850px] bg-[#F4F6F8] md:rounded-[32px] md:shadow-2xl overflow-hidden flex flex-col" id="phone_screen">
        
        {/* 1. NATIVE STATUS BAR SPACING (Adaptive to Notches) */}
        <div className="w-full bg-[#F4F6F8] shrink-0 z-50 pt-[env(safe-area-inset-top,12px)]" id="native_top_spacing"></div>

        {/* 2. APP TOP HEADER (Refined for Mobile) */}
        <header className="w-full px-5 py-3 bg-[#F4F6F8] flex items-center justify-between shrink-0 z-40" id="phone_header">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 -ml-2 text-zinc-800 active:scale-90 transition-transform"
          >
            <Menu className="w-5 h-5 stroke-[2.2]" />
          </button>

          <h1 className="font-sans font-black text-[#1A1A1A] text-[17px] tracking-tight">부조금 스마트 노트</h1>

          <button
            onClick={() => alert("알림이 없습니다.")}
            className="p-2 -mr-2 text-zinc-800 active:scale-90 transition-transform relative"
          >
            <Bell className="w-5 h-5 stroke-[2.2]" />
            <span className="absolute top-2 right-2 w-1.5 h-1.5 bg-rose-500 rounded-full border border-[#F4F6F8]"></span>
          </button>
        </header>

        {/* 3. MAIN CONTENT (Smooth Elastic Scrolling) */}
        <main
          className="flex-1 w-full overflow-y-auto no-scrollbar"
          id="phone_app_content"
          style={{ WebkitOverflowScrolling: 'touch', overscrollBehaviorY: 'contain' }}
        >
          <div className="p-4 pb-10 space-y-4">
            {activeTab === 'dashboard' && (
              <Dashboard
                records={records}
                onNavigate={setActiveTab}
                onQuickAdd={setQuickAddType}
                onDateSelect={(date) => { setSelectedDate(date); setActiveTab('records'); }}
                onEditRecord={setGlobalEditingRecord}
                onDeleteRecord={(id) => confirm('삭제하시겠습니까?') && handleDeleteRecord(id)}
              />
            )}
            {activeTab === 'records' && (
              <RecordManager
                records={records}
                onAddRecord={handleAddRecord}
                onUpdateRecord={handleUpdateRecord}
                onDeleteRecord={handleDeleteRecord}
                onOpenExcelImport={() => setIsExcelImporterOpen(true)}
                externalSelectedDate={selectedDate}
                onExternalDateChange={setSelectedDate}
              />
            )}
            {activeTab === 'advisor' && <AiAdvisor onDirectAddRecord={handleDirectAddFromAi} />}
            {activeTab === 'contacts' && <ExcelManager records={records} onOpenImport={() => setIsExcelImporterOpen(true)} />}
            {activeTab === 'settings' && (
              <SettingsPanel
                onOpenFirebase={() => setIsFirebaseSetupOpen(true)}
                onOpenExcel={() => setIsExcelImporterOpen(true)}
                onNavigateToAi={() => setActiveTab('advisor')}
                firebaseSync={firebaseSync}
                firebaseConnected={firebaseConnected}
                recordsCount={records.length}
              />
            )}
          </div>
        </main>

        {/* 4. BOTTOM NAV TAB (Native App Height & Safe Area) */}
        <nav className="w-full bg-white/95 backdrop-blur-md border-t border-zinc-200/50 flex justify-around items-center shrink-0 z-40 px-2 pt-2 pb-[calc(env(safe-area-inset-bottom,12px)+8px)]" id="phone_nav_bottom">
          {[
            { id: 'dashboard', label: '홈', icon: Home },
            { id: 'records', label: '일정', icon: Calendar },
            { id: 'contacts', label: '엑셀 관리', icon: FileSpreadsheet },
            { id: 'settings', label: '설정', icon: Settings },
          ].map(tab => {
            const isSelected = activeTab === tab.id;
            const activeColor = tab.id === 'dashboard' ? 'text-[#4F7A6E]' : 'text-zinc-900';

            return (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id); setMobileMenuOpen(false); }}
                className={`flex flex-col items-center justify-center w-full py-1.5 transition-all active:scale-90 ${isSelected ? activeColor : 'text-zinc-400'}`}
              >
                <tab.icon className={`w-[22px] h-[22px] mb-1 transition-transform ${isSelected ? 'stroke-[2.5] scale-110' : 'stroke-[1.8]'}`} />
                <span className={`text-[10px] ${isSelected ? 'font-black' : 'font-medium'}`}>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Virtual Home Bar Spacing */}
        <div className="md:hidden h-[env(safe-area-inset-bottom,0px)] bg-white w-full"></div>
      </div>

      {/* Overlays & Modals */}
      {(quickAddType || globalEditingRecord) && activeTab !== 'records' && (
        <RecordManager
          records={records}
          onAddRecord={handleAddRecord}
          onUpdateRecord={handleUpdateRecord}
          onDeleteRecord={handleDeleteRecord}
          quickAddType={quickAddType}
          onClearQuickAdd={() => { setQuickAddType(null); setGlobalEditingRecord(null); }}
          isHomeQuickAdd={true}
          editingRecord={globalEditingRecord}
        />
      )}

      {isFirebaseSetupOpen && (
        <FirebaseSetupModal
          onClose={() => setIsFirebaseSetupOpen(false)}
          currentSync={firebaseSync}
          connected={firebaseConnected}
          error={firebaseConfigError}
          records={records}
          onConfigSuccess={(loadedRecords) => {
            setRecords(loadedRecords);
            setFirebaseSync(true);
            setFirebaseConnected(true);
            setFirebaseConfigError('');
          }}
          onDisconnect={() => {
            setFirebaseSync(false);
            setFirebaseConnected(false);
            setFirebaseConfigError('');
          }}
        />
      )}

      {isExcelImporterOpen && (
        <ExcelImporter
          onClose={() => setIsExcelImporterOpen(false)}
          onImport={handleBulkImport}
        />
      )}

      {/* Side Menu Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 bg-[#1A1A1A]/40 backdrop-blur-xs z-[60] animate-fade-in" onClick={() => setMobileMenuOpen(false)}>
          <div
            className="w-64 h-full bg-[#F4F6F8] shadow-2xl flex flex-col p-5 animate-slide-in-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3 mb-6">
              <div className="flex items-center gap-1.5">
                <Heart className="w-4 h-4 fill-rose-500 text-rose-500" />
                <span className="font-bold text-xs text-zinc-900 tracking-tight">부조금 스마트 도구</span>
              </div>
              <button onClick={() => setMobileMenuOpen(false)} className="text-zinc-400 hover:text-zinc-600"><X className="w-4.5 h-4.5" /></button>
            </div>

            <div className="space-y-4">
              <button onClick={() => { setIsFirebaseSetupOpen(true); setMobileMenuOpen(false); }} className="w-full text-left p-3 rounded-xl bg-white border border-zinc-100 flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-700">Firebase 연동</span>
                <Settings className="w-3.5 h-3.5 text-zinc-400" />
              </button>
              <button onClick={() => { setIsExcelImporterOpen(true); setMobileMenuOpen(false); }} className="w-full text-left p-3 rounded-xl bg-white border border-zinc-100 flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-700">엑셀 업로드</span>
                <Upload className="w-3.5 h-3.5 text-zinc-400" />
              </button>
            </div>

            <div className="mt-auto pt-4 border-t border-zinc-200 text-[10px] text-zinc-400 text-center font-mono">
              Version 1.5.0 Premium
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

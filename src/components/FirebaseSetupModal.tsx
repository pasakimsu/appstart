import React, { useState, useEffect } from 'react';
import { 
  X, 
  DatabaseBackup, 
  Check, 
  AlertTriangle, 
  Info, 
  Settings, 
  HelpCircle,
  TrendingDown,
  ArrowRight,
  Database
} from 'lucide-react';
import { 
  FirebaseConfig, 
  getSavedFirebaseConfig, 
  saveFirebaseConfig, 
  testFirebaseConnection, 
  syncAllRecordsToFirestore, 
  fetchRecordsFromFirestore, 
  clearFirebaseConfig, 
  setFirebaseSyncEnabled 
} from '../lib/firebaseClient';
import { BojogumRecord } from '../types';

interface FirebaseSetupModalProps {
  onClose: () => void;
  currentSync: boolean;
  connected: boolean;
  error: string;
  records: BojogumRecord[];
  onConfigSuccess: (records: BojogumRecord[]) => void;
  onDisconnect: () => void;
}

export default function FirebaseSetupModal({
  onClose,
  currentSync,
  connected,
  error,
  records,
  onConfigSuccess,
  onDisconnect
}: FirebaseSetupModalProps) {
  const [apiKey, setApiKey] = useState('');
  const [authDomain, setAuthDomain] = useState('');
  const [projectId, setProjectId] = useState('');
  const [storageBucket, setStorageBucket] = useState('');
  const [messagingSenderId, setMessagingSenderId] = useState('');
  const [appId, setAppId] = useState('');

  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ status: 'none' | 'success' | 'fail'; message: string }>({
    status: 'none',
    message: ''
  });

  // Load existing credentials if any
  useEffect(() => {
    const config = getSavedFirebaseConfig();
    if (config) {
      setApiKey(config.apiKey || '');
      setAuthDomain(config.authDomain || '');
      setProjectId(config.projectId || '');
      setStorageBucket(config.storageBucket || '');
      setMessagingSenderId(config.messagingSenderId || '');
      setAppId(config.appId || '');
    }
  }, []);

  const handleTestAndConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey || !projectId || !appId) {
      alert('API Key, Project ID, App ID 등 필수 필드를 작성해 주세요.');
      return;
    }

    setTesting(true);
    setTestResult({ status: 'none', message: '' });

    const config: FirebaseConfig = {
      apiKey: apiKey.trim(),
      authDomain: authDomain.trim(),
      projectId: projectId.trim(),
      storageBucket: storageBucket.trim(),
      messagingSenderId: messagingSenderId.trim(),
      appId: appId.trim()
    };

    try {
      const isOk = await testFirebaseConnection(config);
      if (isOk) {
        setTestResult({
          status: 'success',
          message: '파이어베이스 연결 테스트에 성공했습니다! 내 파이어스토어 데이터베이스와 연결할 준비가 완료되었습니다.'
        });
      }
    } catch (err: any) {
      console.error(err);
      setTestResult({
        status: 'fail',
        message: `연결 테스트 실패: ${err.message || '설정 키값과 파이어스토어 Rules(규칙) 권한을 확인해 주세요.'}`
      });
    } finally {
      setTesting(false);
    }
  };

  const handleFinishConnection = async (syncDirection: 'upload' | 'download' | 'empty') => {
    const config: FirebaseConfig = {
      apiKey: apiKey.trim(),
      authDomain: authDomain.trim(),
      projectId: projectId.trim(),
      storageBucket: storageBucket.trim(),
      messagingSenderId: messagingSenderId.trim(),
      appId: appId.trim()
    };

    try {
      setTesting(true);
      // Save settings
      saveFirebaseConfig(config);
      setFirebaseSyncEnabled(true);

      let targetRecords = [...records];

      if (syncDirection === 'upload') {
        // Upload browser local records tofirestore
        await syncAllRecordsToFirestore(records);
      } else if (syncDirection === 'download') {
        // Overwrite browser with cloud firestore data
        targetRecords = await fetchRecordsFromFirestore();
      } else {
        // Just empty / fresh connect
        targetRecords = [];
      }

      onConfigSuccess(targetRecords);
      alert('축하합니다! 이제 실시간으로 개인 파이어스토어와 데이터가 무기한 백업 및 동기화됩니다.');
      onClose();
    } catch (e: any) {
      console.error(e);
      alert(`최종 연동 도중 오류가 발생했습니다: ${e.message}`);
    } finally {
      setTesting(false);
    }
  };

  const handleDisableSync = () => {
    if (confirm('완전히 개인 파이어베이스 연동을 종료하고 브라우저 로컬 저장소 모드로 환원하시겠습니까? 데이터는 로컬스토리지로 분리 유지됩니다.')) {
      clearFirebaseConfig();
      onDisconnect();
      alert('파이어베이스 연동이 무력화되었습니다. 장부는 이제 브라우저 내부 로컬 메모리에만 영속됩니다.');
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-[#1A1A1A]/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in" id="firebase_config_modal">
      <div className="bg-[#FAF8F5] w-full max-w-2xl shadow-2xl border-2 border-[#1A1A1A] overflow-hidden transform transition animate-scale-up flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-[#1A1A1A]/15 bg-[#EFECE6] shrink-0">
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-[#1A1A1A]" />
            <h3 className="font-serif font-bold italic text-[#1A1A1A] text-lg">
              개인 파이어베이스(Firebase Firestore) 연동 설정
            </h3>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-[#1A1A1A]/5 text-[#1A1A1A]/70 transition cursor-pointer border border-transparent hover:border-[#1A1A1A]/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          
          {/* Status Bar Indicator */}
          <div className="flex items-center justify-between bg-white border border-[#1A1A1A]/10 p-4" id="sync_status_strip">
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${connected && currentSync ? 'bg-[#3E523A] animate-pulse' : 'bg-[#8E3B29]'}`} />
              <div>
                <span className="text-xs font-bold text-[#1A1A1A]">현재 동기화 상태:</span>
                <span className={`text-xs ml-1.5 font-bold ${connected && currentSync ? 'text-[#3E523A]' : 'text-[#8E3B29]'}`}>
                  {connected && currentSync ? '🟢 내 Firestore 실시간 연동 중 (ACTIVE)' : '🔴 비활성화 및 로컬 저장소 모드'}
                </span>
              </div>
            </div>

            {currentSync && (
              <button
                type="button"
                onClick={handleDisableSync}
                className="px-3 py-1 bg-[#FAF0ED] text-[10px] text-[#8E3B29] font-bold tracking-widest uppercase border border-[#8E3B29]/20 hover:bg-[#8E3B29] hover:text-[#FAF0ED] transition cursor-pointer"
              >
                연동 끊기
              </button>
            )}
          </div>

          <div className="bg-[#FAF8F5] p-4 border border-[#1A1A1A]/5 rounded-sm flex gap-2 items-start" id="firebase_guide_strip">
            <Info className="w-4 h-4 text-[#1A1A1A]/60 mt-0.5 shrink-0" />
            <div className="text-[10px] text-[#1A1A1A]/70 leading-relaxed font-serif">
              <strong>💡 내 파이어베이스 연동 가이드</strong>:<br />
              구글 파이어베이스 콘솔(<a href="https://console.firebase.google.com" target="_blank" rel="noopener noreferrer" className="underline font-bold text-[#1A1A1A]">console.firebase.google.com</a>)에서 생성하신 프로젝트의 <u>웹 앱 설정</u>에서 발급된 <strong>firebaseConfig</strong> 항목을 기입해 주시면 브라우저 로컬 저장 메모리를 넘어서 어떤 기기에서도 동일 내역이 무제한 실시간 보장됩니다.
              <br />
              <span className="text-[#8E3B29] font-semibold">* 주의: FireStore 데이터베이스가 생성되어 있어야 하며, 외부 웹 클라이언트 읽기/쓰기가 가능하도록 Firebase Rules(보안 규칙) 환경을 적합하게 설정해 주셔야 합니다.</span>
            </div>
          </div>

          <form onSubmit={handleTestAndConnect} className="space-y-4" id="firebase_form">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              <div className="space-y-1">
                <label className="text-[10px] tracking-widest uppercase font-bold text-[#1A1A1A]/60 block">API Key *</label>
                <input
                  type="password"
                  required
                  placeholder="AIzaSy..."
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="w-full px-3 py-2 border border-[#1A1A1A]/15 bg-white text-xs font-mono focus:outline-none focus:border-[#1A1A1A]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] tracking-widest uppercase font-bold text-[#1A1A1A]/60 block">Project ID *</label>
                <input
                  type="text"
                  required
                  placeholder="my-personal-ledger-123"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="w-full px-3 py-2 border border-[#1A1A1A]/15 bg-white text-xs font-mono focus:outline-none focus:border-[#1A1A1A]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] tracking-widest uppercase font-bold text-[#1A1A1A]/60 block">App ID *</label>
                <input
                  type="text"
                  required
                  placeholder="1:123456789:web:abcdefgh"
                  value={appId}
                  onChange={(e) => setAppId(e.target.value)}
                  className="w-full px-3 py-2 border border-[#1A1A1A]/15 bg-white text-xs font-mono focus:outline-none focus:border-[#1A1A1A]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] tracking-widest uppercase font-bold text-[#1A1A1A]/60 block">Auth Domain</label>
                <input
                  type="text"
                  placeholder="my-personal-ledger-123.firebaseapp.com"
                  value={authDomain}
                  onChange={(e) => setAuthDomain(e.target.value)}
                  className="w-full px-3 py-2 border border-[#1A1A1A]/15 bg-white text-xs font-mono focus:outline-none focus:border-[#1A1A1A]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] tracking-widest uppercase font-bold text-[#1A1A1A]/60 block">Storage Bucket</label>
                <input
                  type="text"
                  placeholder="my-personal-ledger-123.appspot.com"
                  value={storageBucket}
                  onChange={(e) => setStorageBucket(e.target.value)}
                  className="w-full px-3 py-2 border border-[#1A1A1A]/15 bg-white text-xs font-mono focus:outline-none focus:border-[#1A1A1A]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] tracking-widest uppercase font-bold text-[#1A1A1A]/60 block">Messaging Sender ID</label>
                <input
                  type="text"
                  placeholder="1234567890"
                  value={messagingSenderId}
                  onChange={(e) => setMessagingSenderId(e.target.value)}
                  className="w-full px-3 py-2 border border-[#1A1A1A]/15 bg-white text-xs font-mono focus:outline-none focus:border-[#1A1A1A]"
                />
              </div>

            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={testing}
                className="w-full md:w-auto px-5 py-2.5 bg-transparent hover:bg-[#1A1A1A] text-[#1A1A1A] hover:text-[#FAF8F5] border border-[#1A1A1A] text-xs font-bold tracking-widest uppercase transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {testing ? '통신 채널 대조 측정 중...' : '🔔 파이어베이스 연결 테스트하기'}
              </button>
            </div>
          </form>

          {/* Test connection report feedback */}
          {testResult.status !== 'none' && (
            <div className={`p-4 border animate-scale-up space-y-4 ${
              testResult.status === 'success' ? 'bg-[#EBF7EF] border-[#8C9A86]/30 text-[#3E523A]' : 'bg-[#FAF0ED] border-[#C38472]/30 text-[#8E3B29]'
            }`}>
              <div className="flex gap-2 items-start text-xs">
                {testResult.status === 'success' ? (
                  <Check className="w-4 h-4 text-[#3E523A] mt-0.5 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-[#8E3B29] mt-0.5 shrink-0" />
                )}
                <p className="font-semibold leading-relaxed font-serif">{testResult.message}</p>
              </div>

              {testResult.status === 'success' && (
                <div className="border-t border-[#1A1A1A]/10 pt-4 space-y-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider block text-[#1A1A1A]/60">
                    💡 연동 완료를 위한 초기 데이터 통합 방향 설정:
                  </span>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    
                    <button
                      type="button"
                      onClick={() => handleFinishConnection('upload')}
                      className="p-3 bg-white hover:bg-[#EBF7EF] text-left border border-[#1A1A1A]/10 cursor-pointer transition space-y-1 block"
                    >
                      <h5 className="text-[11px] font-bold text-[#1A1A1A] flex items-center gap-1">
                        내 브라우저 로컬 데이터 보존 <ArrowRight className="w-3 h-3" /> 클라우드
                      </h5>
                      <p className="text-[9px] text-[#1A1A1A]/50 font-serif leading-normal leading-relaxed">
                        현재 화면상에 있는 {records.length}개의 로컬 부조금 데이터를 내 파이어스토어로 즉시 백업하고 이주합니다.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleFinishConnection('download')}
                      className="p-3 bg-white hover:bg-[#EBF7EF] text-left border border-[#1A1A1A]/10 cursor-pointer transition space-y-1 block"
                    >
                      <h5 className="text-[11px] font-bold text-[#1A1A1A] flex items-center gap-1">
                        클라우드 Firestore 데이터 가져오기 <ArrowRight className="w-3 h-3" /> 로컬
                      </h5>
                      <p className="text-[9px] text-[#1A1A1A]/50 font-serif leading-normal leading-relaxed">
                        이미 내 파이어스토어 서버에 백업되어 저장되어 있던 대장기록 데이터를 가져와 로컬 화면을 덮어씁니다.
                      </p>
                    </button>

                  </div>

                </div>
              )}
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="flex items-center justify-end p-5 border-t border-[#1A1A1A]/10 bg-[#FAF8F5] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-[#1A1A1A] text-white text-xs font-bold tracking-widest uppercase hover:bg-black cursor-pointer transition shadow-sm"
          >
            대기 및 닫기
          </button>
        </div>

      </div>
    </div>
  );
}

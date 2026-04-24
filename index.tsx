import React, { useState, useEffect, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { 
  AlertTriangle, 
  FileText, 
  DollarSign, 
  Menu, 
  ChevronRight, 
  Users, 
  BarChart2, 
  List, 
  Settings, 
  LogOut, 
  RefreshCw, 
  UploadCloud, 
  WifiOff,
  CheckCircle2,
  X,
  LayoutDashboard,
  ClipboardCheck,
  Cloud,
  Clock,
  Briefcase
} from 'lucide-react';

import { Employee, DeductionCode, DeductionRecord, IncentiveTier, UserSession, AppConfig } from './types';
import { 
  INITIAL_EMPLOYEES, 
  INITIAL_DEDUCTION_CODES, 
  INITIAL_RECORDS, 
  INITIAL_INCENTIVE_TIERS, 
  INITIAL_CONFIG 
} from './data';

import { RecordDeductionView } from './views/RecordDeductionView';
import { EmployeeListView } from './views/EmployeeListView';
import { DeductionCodeListView } from './views/DeductionCodeListView';
import { IncentiveSettingsView } from './views/IncentiveSettingsView';
import { FinanceView } from './views/FinanceView';
import { LoginView } from './views/LoginView';
import { EmployeePortalView } from './views/EmployeePortalView';
import { DashboardView } from './views/DashboardView';
import { MonthlyReportView } from './views/MonthlyReportView';

const API_URL = 'https://script.google.com/macros/s/AKfycbweIktVpIc-LxBZNABAmAjcXTiZ03DHElabkAk6mvCQcfSBP_lQmG8WSuJLh41dRzzO/exec';
const PRESERVE_ID = 'PRESERVE_HEADER';

const NavItem = ({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
      active 
        ? 'bg-blue-600 text-white shadow-md' 
        : 'text-slate-400 hover:bg-slate-800 hover:text-white'
    }`}
  >
    {icon}
    <span className="font-medium text-sm">{label}</span>
    {active && <ChevronRight size={16} className="ml-auto" />}
  </button>
);

const CustomModal = ({ isOpen, title, message, type, onConfirm, onClose, isLoading }: any) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-in zoom-in duration-200">
        <div className="p-6 text-center">
          <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
            type === 'success' ? 'bg-green-100 text-green-600' : 
            type === 'error' ? 'bg-red-100 text-red-600' : 
            'bg-orange-100 text-orange-600'
          }`}>
             {type === 'success' ? <CheckCircle2 size={32} /> : 
              type === 'error' ? <X size={32} /> : 
              <AlertTriangle size={32} />}
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-2">{title}</h3>
          <p className="text-slate-500 text-sm mb-6 whitespace-pre-line leading-relaxed">{message}</p>
          
          <div className="flex gap-3">
            {onConfirm && (
              <button 
                onClick={onClose} 
                disabled={isLoading}
                className="flex-1 py-2.5 border border-slate-300 rounded-xl text-slate-700 font-bold hover:bg-slate-50 disabled:opacity-50 transition-colors"
              >
                ยกเลิก
              </button>
            )}
            <button 
              onClick={onConfirm ? () => onConfirm() : onClose}
              disabled={isLoading}
              className={`flex-1 py-2.5 rounded-xl text-white font-bold shadow-lg disabled:opacity-50 flex items-center justify-center gap-2 transition-transform active:scale-95 ${
                 type === 'success' ? 'bg-green-600 hover:bg-green-700' : 
                 type === 'error' ? 'bg-red-600 hover:bg-red-700' : 
                 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {isLoading && <RefreshCw size={16} className="animate-spin" />}
              {onConfirm ? (isLoading ? 'กำลังบันทึก...' : 'ยืนยัน') : 'ตกลง'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const App = () => {
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [activeMenu, setActiveMenu] = useState<string>('dashboard');
  const [employees, setEmployees] = useState<Employee[]>(INITIAL_EMPLOYEES);
  const [deductionCodes, setDeductionCodes] = useState<DeductionCode[]>(INITIAL_DEDUCTION_CODES);
  const [deductionRecords, setDeductionRecords] = useState<DeductionRecord[]>(INITIAL_RECORDS);
  const [incentiveTiers, setIncentiveTiers] = useState<IncentiveTier[]>(INITIAL_INCENTIVE_TIERS);
  const [config, setConfig] = useState<AppConfig>(INITIAL_CONFIG);
  
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState<Date | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    type: 'confirm' | 'alert' | 'success' | 'error';
    title: string;
    message: string;
    onConfirm?: () => void;
  }>({ isOpen: false, type: 'alert', title: '', message: '' });

  const closeModal = () => setModalState(prev => ({ ...prev, isOpen: false }));

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(`${API_URL}?nocache=${Date.now()}`, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!response.ok) throw new Error('Network response was not ok');
      
      const data = await response.json();
      
      let fetchedRecords: DeductionRecord[] = [];
      if (data.records) {
         fetchedRecords = data.records
            .filter((r: any) => r.id !== PRESERVE_ID)
            .map((r: any) => {
                let normalizedDate = r.date;
                try {
                    if (r.date && !r.date.match(/^\d{4}-\d{2}-\d{2}$/)) {
                        const d = new Date(r.date);
                        if (!isNaN(d.getTime())) {
                            normalizedDate = d.toISOString().split('T')[0];
                        }
                    }
                } catch (e) {}
                return { ...r, date: normalizedDate };
            });
         setDeductionRecords(fetchedRecords);
      }

      const now = new Date();
      const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

      if (data.employees) {
          const sanitizedEmployees = data.employees
              .filter((e: any) => e.id !== PRESERVE_ID)
              .map((e: any) => {
                const empMonthRecords = fetchedRecords.filter(r => 
                    String(r.employeeId).trim() === String(e.id).trim() && 
                    r.date.startsWith(currentMonth)
                );
                
                const currentMonthDeductions = empMonthRecords.reduce((sum, r) => sum + (Number(r.points) || 0), 0);
                const calculatedScore = Math.max(0, 100 - currentMonthDeductions);

                return {
                  ...e,
                  id: String(e.id).trim(),
                  password: e.password ? String(e.password).trim() : '',
                  score: calculatedScore,
                  baseSalary: Number(e.baseSalary) || 0,
                  positionAllowance: Number(e.positionAllowance) || 0,
                  pendingDeductionPoints: Number(e.pendingDeductionPoints) || 0,
                };
            });
          setEmployees(sanitizedEmployees);
      }

      if (data.deductionCodes) setDeductionCodes(data.deductionCodes.filter((d: any) => d.id !== PRESERVE_ID));
      if (data.incentiveTiers) setIncentiveTiers(data.incentiveTiers.filter((t: any) => t.id !== PRESERVE_ID));
      if (data.config) setConfig(data.config);
      
      setLastSavedTime(new Date()); 
      setIsOfflineMode(false);
    } catch (error) {
      console.warn("Failed to fetch data:", error);
      setIsOfflineMode(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const initiateSync = () => {
      const warnings = [];
      if (employees.length === 0) warnings.push("ข้อมูลพนักงาน");
      if (deductionCodes.length === 0) warnings.push("รหัสการหักคะแนน");
      if (incentiveTiers.length === 0) warnings.push("เกณฑ์รายได้");
      if (deductionRecords.length === 0) warnings.push("ประวัติการหักคะแนน");

      let title = "ยืนยันการบันทึกข้อมูล";
      let message = "ข้อมูลทั้งหมดใน Google Sheets จะถูกแทนที่ด้วยข้อมูลปัจจุบัน\nคุณแน่ใจหรือไม่?";
      let type = 'confirm';

      if (isOfflineMode) {
          title = "⚠️ ยืนยันการบันทึก (Offline Mode)";
          message = "ระบบทำงานใน Offline Mode การบันทึกอาจทำให้ข้อมูลสูญหาย";
          type = 'alert';
      } else if (warnings.length > 0) {
          title = "ยืนยันการล้างข้อมูล";
          message = `⚠️ รายการต่อไปนี้ไม่มีข้อมูล:\n- ${warnings.join('\n- ')}\n\nต้องการยืนยันหรือไม่?`;
          type = 'alert';
      }

      setModalState({
          isOpen: true,
          type: type as any,
          title,
          message,
          onConfirm: () => executeSync(false)
      });
  };

  const executeSync = async (isSilent: boolean = false) => {
    if (isSyncing || isAutoSaving) return;

    if (isSilent) setIsAutoSaving(true);
    else setIsSyncing(true);

    try {
      const safeEmployees = employees.length > 0 ? employees : [{
          id: PRESERVE_ID, prefix: '', firstName: '', lastName: '', position: '', department: '',
          score: 0, baseSalary: 0, positionAllowance: 0, avatarUrl: '', signatureUrl: '',
          noPositionAllowance: false, pendingDeductionPoints: 0, password: ''
      }];

      const safeCodes = deductionCodes.length > 0 ? deductionCodes : [{
          id: PRESERVE_ID, code: '', category: '', description: '', points: 0
      }];

      const safeTiers = incentiveTiers.length > 0 ? incentiveTiers : [{
          id: PRESERVE_ID, name: '', minScore: 0, maxScore: 0, amount: 0
      }];

      const safeRecords = deductionRecords.length > 0 ? deductionRecords : [{
          id: PRESERVE_ID, employeeId: '', deductionCodeId: '', deductionCodeCode: '', 
          deductionDescription: '', date: new Date().toISOString().split('T')[0], 
          points: 0, fineAmount: 0, remark: '', carriedOverPoints: 0
      }];

      const payload = {
          action: 'saveAll',
          data: {
            Employees: safeEmployees,
            DeductionCodes: safeCodes,
            Records: safeRecords,
            IncentiveTiers: safeTiers,
            Config: config,
            employees: safeEmployees,
            deductionCodes: safeCodes,
            records: safeRecords,
            incentiveTiers: safeTiers,
            config: config,
            codes: safeCodes, 
            tiers: safeTiers
          }
      };

      const response = await fetch(API_URL, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });

      const text = await response.text();
      let result;
      try {
          result = JSON.parse(text);
      } catch (e) {
          throw new Error(`Server Response Error: ${text.substring(0, 100)}...`);
      }
      
      if (result.status === 'success') {
          setIsOfflineMode(false);
          setLastSavedTime(new Date());

          if (!isSilent) {
              setModalState({
                  isOpen: true,
                  type: 'success',
                  title: 'บันทึกสำเร็จ',
                  message: 'ข้อมูลทั้งหมดถูกอัปเดตลงฐานข้อมูลเรียบร้อยแล้ว',
                  onConfirm: undefined
              });
          }
      } else {
          throw new Error(result.message || 'Server returned error status');
      }
    } catch (error: any) {
      console.error("Sync failed:", error);
      if (!isSilent) {
          setModalState({
              isOpen: true,
              type: 'error',
              title: 'บันทึกไม่สำเร็จ',
              message: `เกิดข้อผิดพลาด: ${error.message}`,
              onConfirm: undefined
          });
      }
    } finally {
      if (isSilent) setIsAutoSaving(false);
      else setIsSyncing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!currentUser || isOfflineMode || isLoading) return;
    const intervalId = setInterval(() => {
        if (!isSyncing && !isAutoSaving) {
            executeSync(true);
        }
    }, 30000);
    return () => clearInterval(intervalId);
  }, [employees, deductionRecords, deductionCodes, incentiveTiers, config, currentUser, isOfflineMode, isLoading, isSyncing, isAutoSaving]);

  const handleNavigate = (menu: string) => {
    setActiveMenu(menu);
    setIsMobileMenuOpen(false);
  };

  const handleLogout = () => {
      setCurrentUser(null);
      setActiveMenu('record');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white p-6">
        <RefreshCw className="w-12 h-12 text-blue-500 animate-spin mb-4" />
        <h2 className="text-xl font-bold">กำลังโหลดข้อมูลจาก Google Sheets...</h2>
        <p className="text-slate-400 text-sm mt-2">ระบบกำลังดึงข้อมูลและคำนวณคะแนนประจำเดือนนี้</p>
      </div>
    );
  }

  if (!currentUser) {
      return <LoginView employees={employees} config={config} onLogin={setCurrentUser} />;
  }

  if (currentUser.role === 'employee') {
      const currentEmp = employees.find(e => e.id === currentUser.employeeId);
      if (!currentEmp) return <div className="p-10 text-center text-red-500">Error: Employee data not found</div>;

      return (
          <EmployeePortalView 
             currentEmployee={currentEmp}
             records={deductionRecords}
             incentiveTiers={incentiveTiers}
             deductionCodes={deductionCodes}
             config={config}
             setConfig={setConfig}
             onLogout={handleLogout}
             onRefresh={fetchData}
             apiUrl={API_URL}
          />
      );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 text-slate-800 font-sans">
      <aside className="hidden md:flex flex-col w-64 bg-slate-900 text-slate-300 h-screen sticky top-0">
        <div className="p-6 bg-slate-800 flex items-center gap-3">
          <div className={`${currentUser.role === 'manager' ? 'bg-orange-500' : 'bg-blue-600'} p-2 rounded-lg`}>
             {currentUser.role === 'manager' ? <Briefcase className="w-6 h-6 text-white" /> : <AlertTriangle className="w-6 h-6 text-white" />}
          </div>
          <div>
            <h1 className="font-bold text-white leading-tight">Driver Score</h1>
            <p className="text-xs text-slate-400">{currentUser.role === 'manager' ? 'Manager View' : 'System Admin'}</p>
          </div>
        </div>
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <NavItem icon={<LayoutDashboard size={20} />} label="ภาพรวมระบบ" active={activeMenu === 'dashboard'} onClick={() => handleNavigate('dashboard')} />
          <NavItem icon={<FileText size={20} />} label="บันทึกการหักคะแนน" active={activeMenu === 'record'} onClick={() => handleNavigate('record')} />
          <NavItem icon={<ClipboardCheck size={20} />} label="รายงานประจำเดือน" active={activeMenu === 'monthlyReport'} onClick={() => handleNavigate('monthlyReport')} />
          <NavItem icon={<DollarSign size={20} />} label="ประวัติการจ่ายค่าตำแหน่ง" active={activeMenu === 'finance'} onClick={() => handleNavigate('finance')} />
          <NavItem icon={<Users size={20} />} label="รายชื่อพนักงาน" active={activeMenu === 'employees'} onClick={() => handleNavigate('employees')} />
          <NavItem icon={<List size={20} />} label="รหัสการหักคะแนน" active={activeMenu === 'codes'} onClick={() => handleNavigate('codes')} />
          <NavItem icon={<Settings size={20} />} label="ตั้งค่าเกณฑ์รายได้" active={activeMenu === 'settings'} onClick={() => handleNavigate('settings')} />
        </nav>
        
        <div className="p-4 border-t border-slate-700 bg-slate-800/50">
           {isOfflineMode && (
              <div className="mb-3 px-3 py-2 bg-orange-500/20 text-orange-400 rounded-lg text-xs font-bold flex items-center gap-2 border border-orange-500/30">
                  <WifiOff size={14} /> Offline Mode
              </div>
           )}

           <div className="mb-3 px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between border border-slate-700/50 bg-slate-800/50">
              <div className="flex items-center gap-2 text-slate-400">
                  {isAutoSaving ? <RefreshCw size={12} className="animate-spin text-blue-400" /> : <Cloud size={14} className="text-green-500" />}
                  <span>{isAutoSaving ? 'กำลังบันทึก...' : 'Auto Save'}</span>
              </div>
              {lastSavedTime && (
                <div className="text-[10px] text-slate-500 flex items-center gap-1">
                   <Clock size={10} />
                   {lastSavedTime.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}
                </div>
              )}
           </div>
           
           <button 
              onClick={fetchData} 
              disabled={isSyncing || isAutoSaving}
              className="w-full mb-3 flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-bold bg-slate-700 hover:bg-slate-600 text-slate-200 hover:text-white transition-all border border-slate-600 hover:border-slate-500 active:scale-95"
           >
              <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
              {isLoading ? 'กำลังโหลด...' : 'รีเฟรชข้อมูล'}
           </button>

           <button 
              onClick={initiateSync}
              disabled={isSyncing || isAutoSaving}
              className={`w-full flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-bold transition-all ${
                (isSyncing || isAutoSaving)
                  ? 'bg-slate-700 text-slate-500 cursor-not-allowed' 
                  : 'bg-green-600 hover:bg-green-700 text-white shadow-lg shadow-green-900/20 active:scale-95'
              }`}
           >
              {(isSyncing || isAutoSaving) ? <RefreshCw size={16} className="animate-spin" /> : <UploadCloud size={16} />}
              {(isSyncing || isAutoSaving) ? 'กำลังบันทึก...' : 'บันทึกทันที'}
           </button>
        </div>

        <div className="p-4 border-t border-slate-700">
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-8 h-8 rounded-full ${currentUser.role === 'manager' ? 'bg-orange-500' : 'bg-blue-500'} flex items-center justify-center text-white font-bold text-xs`}>
                {currentUser.role === 'manager' ? 'MG' : 'AD'}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm text-white truncate">{currentUser.name}</p>
              <p className="text-xs text-slate-500">Online</p>
            </div>
          </div>
          <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-red-900/50 text-slate-400 hover:text-red-400 py-2 rounded-lg text-sm transition-colors">
              <LogOut size={16} /> ออกจากระบบ
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-full relative overflow-hidden">
        {activeMenu === 'dashboard' && (
          <DashboardView 
            employees={employees} 
            records={deductionRecords} 
            deductionCodes={deductionCodes}
            incentiveTiers={incentiveTiers}
            onNavigate={handleNavigate}
          />
        )}
        {activeMenu === 'monthlyReport' && (
            <MonthlyReportView 
                employees={employees} 
                records={deductionRecords} 
                incentiveTiers={incentiveTiers} 
                deductionCodes={deductionCodes}
                config={config}
                setConfig={setConfig}
            />
        )}
        {activeMenu === 'record' && <RecordDeductionView employees={employees} setEmployees={setEmployees} deductionCodes={deductionCodes} records={deductionRecords} setRecords={setDeductionRecords} />}
        {activeMenu === 'employees' && <EmployeeListView employees={employees} setEmployees={setEmployees} records={deductionRecords} />}
        {activeMenu === 'codes' && <DeductionCodeListView codes={deductionCodes} setCodes={setDeductionCodes} />}
        {activeMenu === 'settings' && <IncentiveSettingsView tiers={incentiveTiers} setTiers={setIncentiveTiers} />}
        {activeMenu === 'finance' && <FinanceView employees={employees} records={deductionRecords} incentiveTiers={incentiveTiers} />}
      </main>

      <CustomModal 
         isOpen={modalState.isOpen}
         title={modalState.title}
         message={modalState.message}
         type={modalState.type}
         onConfirm={modalState.onConfirm}
         onClose={closeModal}
         isLoading={isSyncing}
      />
    </div>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
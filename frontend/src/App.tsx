import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldAlert, 
  Terminal, 
  Zap,
  Play,
  RotateCcw,
  Plus,
  ArrowRight,
  Server,
  Shield,
  Cpu
} from 'lucide-react';
import { BlueprintCar, type EcuNode } from './features/blueprint/BlueprintCar';
import { EcuSearch } from './features/blueprint/EcuSearch';

// Initial ECUs
const INITIAL_ECUS: EcuNode[] = [
  { id: 'ecu_collector', name: 'Data Collector (SecManager)', x: 50, y: 50, type: 'collector' },
  { id: 'ecu_engine', name: 'Engine Control Module', x: 25, y: 70, type: 'compute' },
  { id: 'ecu_gateway', name: 'Central Gateway (IdSM)', x: 40, y: 40, type: 'gateway' },
  { id: 'ecu_telematics', name: 'Telematics Unit', x: 60, y: 30, type: 'sensor' },
  { id: 'ecu_door_fl', name: 'Door FL', x: 35, y: 60, type: 'sensor' },
];

function App() {
  const [ecus, setEcus] = useState<EcuNode[]>(INITIAL_ECUS);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEcu, setSelectedEcu] = useState<EcuNode | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [isAddingMode, setIsAddingMode] = useState(false);
  const [logs, setLogs] = useState<any[]>([
    { time: '10:00:01', level: 'INFO', msg: 'System initialized. Waiting for signals...' },
  ]);
  
  const logsEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of logs
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  // Filter ECUs based on search
  const highlightedEcuId = useMemo(() => {
    if (!searchTerm) return selectedEcu?.id || null;
    const match = ecus.find(e => e.name.toLowerCase().includes(searchTerm.toLowerCase()));
    return match ? match.id : null;
  }, [searchTerm, selectedEcu, ecus]);

  const handleEcuClick = (ecu: EcuNode) => {
    setSelectedEcu(ecu);
    setSearchTerm(''); 
  };

  const handleAddEcu = (x: number, y: number) => {
    const name = prompt("Enter ECU Name:");
    if (name) {
      const newEcu: EcuNode = {
        id: `ecu_${Date.now()}`,
        name,
        x,
        y,
        type: 'sensor' // Default type
      };
      setEcus([...ecus, newEcu]);
      setIsAddingMode(false);
    }
  };

  const injectAttack = async () => {
    if (!selectedEcu) return;
    setIsSimulating(true);
    setLogs(prev => [...prev, { time: new Date().toLocaleTimeString(), level: 'WARN', msg: `Injecting DoS Attack on ${selectedEcu.name}...` }]);

    try {
      // Call the Python Backend
      const response = await fetch(`http://localhost:8000/api/run-scenario?scenario_id=dos_${selectedEcu.id}`, {
        method: 'POST'
      });
      
      if (!response.ok) throw new Error('Backend failed');
      
      const data = await response.json();
      setLogs(prev => [...prev, { time: new Date().toLocaleTimeString(), level: 'SUCCESS', msg: `Backend: ${data.message}` }]);
    } catch (error) {
      setLogs(prev => [...prev, { time: new Date().toLocaleTimeString(), level: 'ERROR', msg: `Attack Failed: ${error}` }]);
    } finally {
      setIsSimulating(false);
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col p-4 gap-4 bg-background text-white font-sans overflow-hidden">
      
      {/* --- HEADER --- */}
      <header className="h-16 bg-surface rounded-xl border border-secondary/20 flex items-center justify-between px-6 shadow-lg shadow-black/50 shrink-0">
        <div className="flex items-center gap-3">
          <ShieldAlert className="text-primary h-8 w-8" />
          <div>
            <h1 className="text-xl font-bold tracking-widest text-white">SENTINEL <span className="text-primary text-xs ml-2 border border-primary px-1 rounded">PRO</span></h1>
            <p className="text-xs text-secondary">DIGITAL TWIN INTERFACE</p>
          </div>
        </div>
        
        <div className="flex gap-6 text-xs font-mono">
          <StatusBadge label="CANoe AGENT" status="online" />
          <StatusBadge label="DATA COLLECTOR" status="online" />
          <StatusBadge label="CLOUD API" status="online" />
        </div>
      </header>

      {/* --- MAIN CONTENT --- */}
      <div className="flex-1 flex gap-4 overflow-hidden">
        
        {/* LEFT: BLUEPRINT CANVAS (70%) */}
        <main className="flex-[3] flex flex-col gap-4 overflow-y-auto pr-2">
          
          <div className="flex justify-between items-center">
             <EcuSearch searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
             <button 
               onClick={() => setIsAddingMode(!isAddingMode)}
               className={`flex items-center gap-2 px-4 py-2 rounded border transition-colors ${isAddingMode ? 'bg-primary text-black border-primary' : 'bg-surface border-secondary/30 text-secondary hover:text-white'}`}
             >
               <Plus size={16} /> <span className="text-xs font-bold">ADD ECU</span>
             </button>
          </div>

          {/* The Car */}
          <div className="flex-1 relative flex flex-col gap-4">
             <BlueprintCar 
                ecus={ecus}
                highlightedEcuId={highlightedEcuId} 
                onEcuClick={handleEcuClick}
                onAddEcu={handleAddEcu}
                isSimulating={isSimulating}
                isAddingMode={isAddingMode}
             />

             {/* PIPELINE VISUALIZATION (Bottom Panel) */}
             <div className="h-32 bg-surface/50 rounded-xl border border-secondary/20 p-4 flex items-center justify-center gap-4 relative overflow-hidden">
                <div className="absolute top-2 left-2 text-[10px] text-gray-500 font-mono uppercase">Live Signal Path</div>
                
                {/* 1. Source */}
                <PipelineStage 
                   label={selectedEcu ? selectedEcu.name : "Select ECU"} 
                   active={!!selectedEcu} 
                   type="source"
                />
                
                <ArrowRight className={`text-gray-600 ${isSimulating ? 'text-primary animate-pulse' : ''}`} />

                {/* 2. IdSM */}
                <PipelineStage label="IdSM (Gateway)" active={isSimulating} icon={<Shield size={16}/>} />

                <ArrowRight className={`text-gray-600 ${isSimulating ? 'text-primary animate-pulse delay-75' : ''}`} />

                {/* 3. Data Collector */}
                <PipelineStage label="Data Collector" sublabel="Security Manager" active={isSimulating} icon={<Server size={16}/>} isCentral />

                <ArrowRight className={`text-gray-600 ${isSimulating ? 'text-primary animate-pulse delay-150' : ''}`} />

                {/* 4. Cloud */}
                <PipelineStage label="Cloud Backend" active={isSimulating} type="cloud" />
             </div>

             {/* Context Menu */}
             <AnimatePresence>
               {selectedEcu && !isAddingMode && (
                 <motion.div 
                   initial={{ opacity: 0, scale: 0.9 }}
                   animate={{ opacity: 1, scale: 1 }}
                   exit={{ opacity: 0, scale: 0.9 }}
                   className="absolute top-4 right-4 bg-surface/95 backdrop-blur border border-primary/50 p-4 rounded-xl shadow-2xl w-64 z-50"
                 >
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-primary font-bold text-sm">{selectedEcu.name}</h3>
                        <p className="text-xs text-gray-400 font-mono">Type: {selectedEcu.type}</p>
                      </div>
                      <button onClick={() => setSelectedEcu(null)} className="text-gray-500 hover:text-white">✕</button>
                    </div>

                    <div className="grid grid-cols-1 gap-2">
                       <button 
                         onClick={injectAttack}
                         disabled={isSimulating}
                         className="flex items-center justify-center gap-2 p-2 bg-danger/10 border border-danger/50 rounded hover:bg-danger hover:text-white transition-colors group"
                       >
                          <Zap size={14} className="group-hover:animate-pulse" />
                          <span className="text-xs font-bold">INJECT DOS ATTACK</span>
                       </button>
                       <button className="flex items-center justify-center gap-2 p-2 bg-primary/10 border border-primary/50 rounded hover:bg-primary hover:text-black transition-colors">
                          <Play size={14} />
                          <span className="text-xs font-bold">REPLAY LOG FILE</span>
                       </button>
                    </div>
                 </motion.div>
               )}
             </AnimatePresence>
          </div>
        </main>

        {/* RIGHT: FLIGHT RECORDER (30%) */}
        <aside className="flex-1 bg-black rounded-xl border border-gray-800 p-4 font-mono text-sm flex flex-col">
          <h2 className="text-gray-400 font-bold uppercase tracking-widest text-xs flex items-center gap-2 mb-4 pb-2 border-b border-gray-800">
            <Terminal size={14} /> Flight Recorder
          </h2>
          <div className="flex-1 overflow-y-auto space-y-2">
            {logs.map((log, i) => (
              <div key={i} className="flex gap-3 text-xs border-l-2 border-transparent hover:border-gray-700 pl-2 py-1">
                 <span className="text-gray-600">[{log.time}]</span>
                 <span className={`font-bold ${
                    log.level === 'INFO' ? 'text-blue-400' : 
                    log.level === 'WARN' ? 'text-warning' : 'text-success'
                 }`}>{log.level}</span>
                 <span className="text-gray-300 break-words">{log.msg}</span>
              </div>
            ))}
            <div ref={logsEndRef} />
          </div>
          <div className="mt-4 pt-2 border-t border-gray-800 flex justify-between">
             <button onClick={() => setLogs([])} className="text-xs text-gray-500 hover:text-white flex items-center gap-1">
               <RotateCcw size={10} /> CLEAR
             </button>
             <span className="text-xs text-success">● LIVE</span>
          </div>
        </aside>

      </div>
    </div>
  );
}

const PipelineStage = ({ label, sublabel, active, icon, isCentral, type }: any) => (
  <div className={`flex flex-col items-center gap-2 p-3 rounded-lg border transition-all duration-500 ${active ? 'bg-surface border-primary shadow-[0_0_15px_rgba(102,252,241,0.2)]' : 'border-transparent opacity-50'}`}>
     <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isCentral ? 'bg-primary text-black' : 'bg-secondary/20 text-primary'}`}>
        {icon || (type === 'cloud' ? <Server size={18}/> : <Cpu size={18}/>)}
     </div>
     <div className="text-center">
       <div className="text-[10px] font-bold text-gray-300">{label}</div>
       {sublabel && <div className="text-[8px] text-primary">{sublabel}</div>}
     </div>
  </div>
);

const StatusBadge = ({ label, status }: { label: string, status: string }) => (
  <div className="flex items-center gap-2">
    <div className={`w-2 h-2 rounded-full ${status === 'online' ? 'bg-success shadow-[0_0_8px_#2ECC71]' : 'bg-danger'}`}></div>
    <span className="text-gray-400">{label}</span>
  </div>
);

export default App;

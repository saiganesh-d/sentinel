import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { Zap, Shield, Cpu, Wifi, Plus, Server } from 'lucide-react';

export interface EcuNode {
  id: string;
  name: string;
  x: number; // Percentage from left
  y: number; // Percentage from top
  type: 'sensor' | 'gateway' | 'compute' | 'collector';
}

interface BlueprintCarProps {
  ecus: EcuNode[];
  highlightedEcuId?: string | null;
  onEcuClick: (ecu: EcuNode) => void;
  onAddEcu?: (x: number, y: number) => void;
  isSimulating: boolean;
  isAddingMode: boolean;
}

export const BlueprintCar: React.FC<BlueprintCarProps> = ({ 
  ecus, 
  highlightedEcuId, 
  onEcuClick, 
  onAddEcu,
  isSimulating,
  isAddingMode 
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // Find the Data Collector (Target for animations)
  const collector = ecus.find(e => e.type === 'collector');

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (isAddingMode && onAddEcu && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      onAddEcu(x, y);
    }
  };

  return (
    <div 
      ref={containerRef}
      className={`relative w-full aspect-[2.2/1] bg-surface/30 rounded-xl border border-secondary/20 overflow-hidden p-8 transition-colors ${isAddingMode ? 'cursor-crosshair border-primary/50 bg-primary/5' : ''}`}
      onClick={handleCanvasClick}
    >
      {/* Grid Background */}
      <div className="absolute inset-0 opacity-10 pointer-events-none" 
           style={{ backgroundImage: 'linear-gradient(#45A29E 1px, transparent 1px), linear-gradient(90deg, #45A29E 1px, transparent 1px)', backgroundSize: '40px 40px' }}>
      </div>

      {/* Professional Car Wireframe SVG */}
      <svg viewBox="0 0 1000 400" className="w-full h-full opacity-60 pointer-events-none drop-shadow-[0_0_10px_rgba(102,252,241,0.1)]">
        <defs>
          <linearGradient id="wireframeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#45A29E" stopOpacity="0.3" />
            <stop offset="50%" stopColor="#66FCF1" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#45A29E" stopOpacity="0.3" />
          </linearGradient>
        </defs>
        
        {/* Chassis / Body Line */}
        <path 
          d="M 100,300 
             L 230,300 Q 260,300 260,260 Q 260,220 290,220 L 710,220 Q 740,220 740,260 Q 740,300 770,300 
             L 900,300 Q 920,300 920,280 L 920,220 Q 920,180 850,160 L 650,110 L 350,110 L 150,160 Q 80,180 80,220 L 80,280 Q 80,300 100,300 Z"
          fill="none" 
          stroke="url(#wireframeGradient)" 
          strokeWidth="2" 
        />
        
        {/* Windows */}
        <path 
          d="M 360,120 L 640,120 L 820,170 L 330,170 Z"
          fill="none"
          stroke="#45A29E"
          strokeWidth="1"
          className="opacity-50"
        />
        
        {/* Wheel Arches */}
        <path d="M 230,300 A 40,40 0 0 1 290,300" fill="none" stroke="#45A29E" strokeWidth="1" />
        <path d="M 710,300 A 40,40 0 0 1 770,300" fill="none" stroke="#45A29E" strokeWidth="1" />

        {/* Wheels */}
        <circle cx="260" cy="300" r="35" className="stroke-secondary fill-transparent opacity-40" strokeWidth="2" />
        <circle cx="740" cy="300" r="35" className="stroke-secondary fill-transparent opacity-40" strokeWidth="2" />
      </svg>

      {/* Connection Lines (Dynamic) */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none">
        {ecus.map(ecu => {
          if (ecu.type === 'collector') return null;
          if (!collector) return null;
          // Draw faint line to collector
          return (
            <line 
              key={`line-${ecu.id}`}
              x1={`${ecu.x}%`} y1={`${ecu.y}%`}
              x2={`${collector.x}%`} y2={`${collector.y}%`}
              stroke="#45A29E"
              strokeWidth="1"
              strokeDasharray="4,4"
              className="opacity-20"
            />
          );
        })}
      </svg>

      {/* ECU Nodes */}
      {ecus.map((ecu) => {
        const isHighlighted = highlightedEcuId === ecu.id;
        const isCollector = ecu.type === 'collector';

        return (
          <motion.button
            key={ecu.id}
            className={`absolute transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group z-10`}
            style={{ left: `${ecu.x}%`, top: `${ecu.y}%` }}
            onClick={(e) => { e.stopPropagation(); onEcuClick(ecu); }}
            whileHover={{ scale: 1.2 }}
            animate={{ 
              scale: isHighlighted ? 1.3 : 1,
              boxShadow: isHighlighted ? "0 0 20px #66FCF1" : "none"
            }}
          >
            <div className={`
              rounded-full flex items-center justify-center border-2 transition-all duration-300 shadow-lg
              ${isHighlighted ? 'bg-primary border-white text-black' : 'bg-background border-primary text-primary'}
              ${isCollector ? 'w-16 h-16 border-4 shadow-[0_0_30px_rgba(102,252,241,0.3)]' : 'w-8 h-8'}
            `}>
              {ecu.type === 'collector' ? <Server size={24} /> : 
               ecu.type === 'gateway' ? <Shield size={16} /> : 
               ecu.type === 'sensor' ? <Wifi size={14} /> : <Cpu size={14} />}
            </div>
            
            {/* Label */}
            <div className={`
              absolute top-full mt-2 px-3 py-1 bg-black/90 border border-secondary/50 rounded text-[10px] whitespace-nowrap text-primary font-mono
              transition-opacity duration-200 pointer-events-none z-20
              ${isHighlighted || isCollector ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}
            `}>
              {ecu.name}
            </div>

            {/* Simulation Animation (Packet Flow) */}
            {isSimulating && isHighlighted && collector && (
               <motion.div
                 className="absolute w-3 h-3 bg-danger rounded-full shadow-[0_0_10px_#F05454] z-50"
                 initial={{ x: 0, y: 0, opacity: 1 }}
                 animate={{ 
                    // Calculate relative distance to collector in pixels (approximate for visual effect)
                    x: [0, (collector.x - ecu.x) * 10], // Simplified relative movement
                    y: [0, (collector.y - ecu.y) * 5],
                    opacity: [1, 1, 0]
                 }}
                 transition={{ duration: 1, repeat: Infinity }}
               />
            )}
          </motion.button>
        );
      })}

      {/* Add Mode Indicator */}
      {isAddingMode && (
        <div className="absolute top-4 right-4 bg-primary text-black px-3 py-1 rounded text-xs font-bold animate-pulse">
          CLICK TO PLACE ECU
        </div>
      )}
    </div>
  );
};

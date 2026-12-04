import React from 'react';
import { Bot, Radio, Camera, Smartphone, FileText, Settings } from 'lucide-react';
import { ActiveTab } from '../types';

interface BottomNavBarProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  triggerHaptic?: () => void;
  onOpenLiveVoice?: () => void;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeTab,
  onChangeTab,
  triggerHaptic,
  onOpenLiveVoice,
}) => {
  const tabs = [
    { id: 'assistant' as ActiveTab, label: 'Lily Chat', icon: Bot },
    { id: 'live' as ActiveTab, label: 'Live Voice', icon: Radio, isSpecial: true },
    { id: 'vision' as ActiveTab, label: 'Vision AI', icon: Camera },
    { id: 'device' as ActiveTab, label: 'Device Hub', icon: Smartphone },
    { id: 'notes' as ActiveTab, label: 'Notes', icon: FileText },
    { id: 'settings' as ActiveTab, label: 'Settings', icon: Settings },
  ];

  const handleSelect = (id: ActiveTab, isSpecial?: boolean) => {
    if (triggerHaptic) triggerHaptic();
    if (isSpecial && onOpenLiveVoice) {
      onOpenLiveVoice();
      return;
    }
    onChangeTab(id);
  };

  return (
    <nav className="shrink-0 w-full z-40 bg-[var(--bg)]/95 backdrop-blur-2xl border-t border-[var(--border)] pb-safe">
      <div className="w-full px-2 py-1.5 flex items-center justify-around">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const isSpecial = tab.isSpecial;

          if (isSpecial) {
            return (
              <button
                key={tab.id}
                onClick={() => handleSelect(tab.id, true)}
                className="flex flex-col items-center justify-center text-white active:scale-90 transition cursor-pointer py-1 px-2"
              >
                <div className="w-8 h-8 rounded-lg bg-[#ff4d94] flex items-center justify-center shadow-md shadow-[#ff4d94]/30 border border-[#ff4d94]/50">
                  <Icon className="w-4 h-4 text-[#0c0c0e] animate-pulse" />
                </div>
                <span className="font-syne text-[10px] mt-0.5 tracking-tight font-extrabold text-[#ff4d94]">
                  {tab.label}
                </span>
              </button>
            );
          }

          return (
            <button
              key={tab.id}
              onClick={() => handleSelect(tab.id)}
              className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all select-none cursor-pointer ${
                isActive
                  ? 'text-[#ff4d94]'
                  : 'text-[rgba(240,240,250,0.6)] hover:text-[#f0f0f2] active:scale-95'
              }`}
            >
              <div
                className={`relative p-1 rounded-lg transition-all ${
                  isActive ? 'bg-[#ff4d94]/15 text-[#ff4d94]' : ''
                }`}
              >
                <Icon className={`w-4.5 h-4.5 ${isActive ? 'stroke-[2.2]' : 'stroke-[1.8]'}`} />
                {isActive && (
                  <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#ff4d94]"></span>
                )}
              </div>
              <span
                className={`text-[10px] mt-0.5 tracking-tight ${
                  isActive ? 'text-[#ff4d94] font-bold' : 'text-[rgba(240,240,250,0.6)] font-medium'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

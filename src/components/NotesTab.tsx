import React, { useState, useEffect, useRef } from 'react';
import {
  Calendar,
  Clock,
  CheckCircle2,
  Circle,
  Sparkles,
  Plus,
  Trash2,
  Edit3,
  Share2,
  Save,
  Check,
  Search,
  X,
  Volume2,
  Download,
  Upload,
  AlertCircle,
  Zap,
  Filter,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  RotateCcw,
  CheckSquare,
  ListTodo,
  Timer,
  Play,
  Pause,
  ArrowUpDown,
  Flame,
  CalendarPlus,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { NoteItem, PlannerTask, TaskCategory, TaskPriority } from '../types';

interface NotesTabProps {
  triggerHaptic: (pattern?: number | number[]) => void;
  shareContent: (data: { title: string; text: string }) => Promise<any>;
}

export const NotesTab: React.FC<NotesTabProps> = ({ triggerHaptic, shareContent }) => {
  // Main Tab Segment: 'planner' (Smart Daily Planner) | 'memos' (Memos & Notes)
  const [activeSegment, setActiveSegment] = useState<'planner' | 'memos'>('planner');

  // ==========================================
  // SMART DAILY PLANNER STATE
  // ==========================================
  const getTodayDateString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateString());
  const [tasks, setTasks] = useState<PlannerTask[]>(() => {
    const saved = localStorage.getItem('lily_planner_tasks');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // Fall through
      }
    }
    const today = getTodayDateString();
    return [
      {
        id: 'task-1',
        title: 'Morning Planning & Standup Sync',
        time: '09:00',
        date: today,
        category: 'work',
        priority: 'high',
        completed: true,
        source: 'ai',
        notes: 'Review project priorities with team',
      },
      {
        id: 'task-2',
        title: 'Deep Work: Core AI Engine Optimization',
        time: '11:00',
        date: today,
        category: 'work',
        priority: 'high',
        completed: false,
        source: 'ai',
        notes: 'Implement server chat resilience and offline fallbacks',
      },
      {
        id: 'task-3',
        title: 'Hydration & 30-min Outdoor Walk',
        time: '14:30',
        date: today,
        category: 'health',
        priority: 'medium',
        completed: false,
        source: 'ai',
      },
      {
        id: 'task-4',
        title: 'Review System Metrics & Android Storage Diagnostics',
        time: '16:00',
        date: today,
        category: 'personal',
        priority: 'low',
        completed: false,
        source: 'ai',
      },
    ];
  });

  // Natural Language AI Task Parser Input
  const [aiInputText, setAiInputText] = useState('');
  const [isParsingTasks, setIsParsingTasks] = useState(false);
  const [aiParseStatus, setAiParseStatus] = useState<string | null>(null);

  // Task Filter & Modal
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importIcalText, setImportIcalText] = useState('');
  const [isSpeakingBriefing, setIsSpeakingBriefing] = useState(false);

  // Inline New Task Form State
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskTime, setNewTaskTime] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState<TaskCategory>('work');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>('medium');
  const [newTaskNotes, setNewTaskNotes] = useState('');

  // Pending delete confirmation state (avoids window.alert/window.confirm)
  const [confirmDeleteTaskId, setConfirmDeleteTaskId] = useState<string | null>(null);
  const [confirmDeleteNoteId, setConfirmDeleteNoteId] = useState<string | null>(null);
  const [expandedTaskNotes, setExpandedTaskNotes] = useState<Record<string, boolean>>({});

  // Focus Pomodoro Timer State
  const [focusTaskTitle, setFocusTaskTitle] = useState<string | null>(null);
  const [focusSecondsLeft, setFocusSecondsLeft] = useState(25 * 60);
  const [focusRunning, setFocusRunning] = useState(false);
  const [focusMode, setFocusMode] = useState<'focus' | 'break'>('focus');

  // Upgrade #49: Daily Habit Rings Check-In State
  const HABITS_LIST = [
    { id: 'hydrate', label: '💧 Hydrate' },
    { id: 'move', label: '🏃 Move' },
    { id: 'focus', label: '📖 Deep Focus' },
    { id: 'sleep', label: '😴 8h Sleep' },
  ];
  const [dailyHabits, setDailyHabits] = useState<Record<string, string[]>>(() => {
    try {
      const saved = localStorage.getItem('lily_daily_habits');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const activeDayHabits = dailyHabits[selectedDate] || [];

  const handleToggleHabit = (habitId: string) => {
    triggerHaptic(12);
    setDailyHabits((prev) => {
      const current = prev[selectedDate] || [];
      const updated = current.includes(habitId)
        ? current.filter((h) => h !== habitId)
        : [...current, habitId];
      const next = { ...prev, [selectedDate]: updated };
      localStorage.setItem('lily_daily_habits', JSON.stringify(next));
      return next;
    });
  };

  useEffect(() => {
    if (!focusRunning) return;
    const id = window.setInterval(() => {
      setFocusSecondsLeft((prev) => {
        if (prev <= 1) {
          setFocusRunning(false);
          triggerHaptic([30, 50, 30]);
          const nextMode = focusMode === 'focus' ? 'break' : 'focus';
          setFocusMode(nextMode);
          return nextMode === 'focus' ? 25 * 60 : 5 * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [focusRunning, focusMode]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handlePrioritizeTasks = () => {
    triggerHaptic([15, 25]);
    const priorityRank: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 };
    setTasks((prev) => {
      const others = prev.filter((t) => t.date !== selectedDate);
      const current = [...prev.filter((t) => t.date === selectedDate)].sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        if (a.category === 'urgent' && b.category !== 'urgent') return -1;
        if (b.category === 'urgent' && a.category !== 'urgent') return 1;
        const pDiff = priorityRank[a.priority] - priorityRank[b.priority];
        if (pDiff !== 0) return pDiff;
        return (a.time || '23:59').localeCompare(b.time || '23:59');
      });
      return [...current, ...others];
    });
    setAiParseStatus('⚡ Agenda prioritized by urgency, priority, and schedule!');
    setTimeout(() => setAiParseStatus(null), 3500);
  };

  // Sync tasks to localStorage and server
  useEffect(() => {
    localStorage.setItem('lily_planner_tasks', JSON.stringify(tasks));
    // Best-effort sync to server
    fetch('/api/planner/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date: selectedDate,
        tasks: tasks.filter((t) => t.date === selectedDate),
      }),
    }).catch(() => {});
  }, [tasks, selectedDate]);

  // Load date tasks from server on date switch
  useEffect(() => {
    fetch(`/api/planner/tasks?date=${selectedDate}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.tasks && Array.isArray(data.tasks) && data.tasks.length > 0) {
          // Merge server tasks with client tasks
          setTasks((prev) => {
            const existingIds = new Set(prev.map((t) => t.id));
            const newTasks = data.tasks.filter((t: PlannerTask) => !existingIds.has(t.id));
            return [...prev, ...newTasks];
          });
        }
      })
      .catch(() => {});
  }, [selectedDate]);

  // Filter tasks for the selected date
  const dateTasks = tasks.filter((t) => t.date === selectedDate);
  const filteredTasks = dateTasks.filter((t) => {
    if (filterCategory === 'all') return true;
    if (filterCategory === 'pending') return !t.completed;
    if (filterCategory === 'completed') return t.completed;
    return t.category === filterCategory;
  });

  const completedCount = dateTasks.filter((t) => t.completed).length;
  const totalCount = dateTasks.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  // Completion streak: unique dates with >= 1 completed task
  const streakDays = React.useMemo(() => {
    const completedDates = new Set(tasks.filter((t) => t.completed).map((t) => t.date));
    return completedDates.size;
  }, [tasks]);

  // Toggle task complete
  const handleToggleTask = (id: string) => {
    triggerHaptic([15, 20]);
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  // Delete task
  const handleDeleteTask = (id: string) => {
    triggerHaptic(20);
    setTasks((prev) => prev.filter((t) => t.id !== id));
    setConfirmDeleteTaskId(null);
  };

  // AI Task Parser handler
  const handleParseAiSchedule = async (customPrompt?: string) => {
    const textToParse = (customPrompt || aiInputText).trim();
    if (!textToParse) return;

    triggerHaptic(15);
    setIsParsingTasks(true);
    setAiParseStatus(null);

    try {
      const response = await fetch('/api/planner/parse-tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textToParse,
          date: selectedDate,
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      const data = await response.json();
      if (Array.isArray(data.tasks) && data.tasks.length > 0) {
        setTasks((prev) => [...data.tasks, ...prev]);
        setAiParseStatus(`✨ Lily added ${data.tasks.length} task${data.tasks.length > 1 ? 's' : ''} to your agenda!`);
        setAiInputText('');
        triggerHaptic([20, 40]);
      } else {
        setAiParseStatus('No specific tasks detected. Try specifying times or action items.');
      }
    } catch (err: any) {
      console.warn('AI task parser error, generating local task:', err);
      // Client-side fallback
      const fallbackTask: PlannerTask = {
        id: `task-${Date.now()}`,
        title: textToParse,
        date: selectedDate,
        category: 'personal',
        priority: 'medium',
        completed: false,
        source: 'ai',
      };
      setTasks((prev) => [fallbackTask, ...prev]);
      setAiParseStatus('Added task to your daily planner.');
      setAiInputText('');
    } finally {
      setIsParsingTasks(false);
      setTimeout(() => setAiParseStatus(null), 4000);
    }
  };

  // Add custom manual task
  const handleAddManualTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    triggerHaptic(15);
    const task: PlannerTask = {
      id: `task-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title: newTaskTitle.trim(),
      time: newTaskTime || undefined,
      date: selectedDate,
      category: newTaskCategory,
      priority: newTaskPriority,
      completed: false,
      source: 'manual',
      notes: newTaskNotes.trim() || undefined,
    };

    setTasks((prev) => [task, ...prev]);
    setNewTaskTitle('');
    setNewTaskTime('');
    setNewTaskNotes('');
    setShowAddTaskModal(false);
  };

  // Calendar Integration 1: Export iCal (.ics) file
  const handleExportIcs = () => {
    triggerHaptic(15);
    if (dateTasks.length === 0) {
      setAiParseStatus('No tasks on this date to export.');
      setTimeout(() => setAiParseStatus(null), 3000);
      return;
    }

    const cleanDate = selectedDate.replace(/-/g, '');
    let icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Lily Android AI Companion//Smart Daily Planner//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
    ];

    dateTasks.forEach((t) => {
      const startHour = t.time ? t.time.replace(':', '') : '0900';
      const uid = `${t.id}@lily.android.ai`;
      icsContent.push(
        'BEGIN:VEVENT',
        `UID:${uid}`,
        `DTSTAMP:${cleanDate}T${startHour}00Z`,
        `DTSTART:${cleanDate}T${startHour}00Z`,
        `SUMMARY:${t.title.replace(/[,;]/g, ' ')}`,
        `DESCRIPTION:${(t.notes || `Priority: ${t.priority} | Category: ${t.category}`).replace(/[,;]/g, ' ')}`,
        `STATUS:${t.completed ? 'COMPLETED' : 'CONFIRMED'}`,
        'END:VEVENT'
      );
    });

    icsContent.push('END:VCALENDAR');

    const blob = new Blob([icsContent.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lily_planner_${selectedDate}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setAiParseStatus(`📅 Exported ${dateTasks.length} tasks as iCal (.ics) calendar file.`);
    setTimeout(() => setAiParseStatus(null), 4000);
  };

  // Calendar Integration 2: Build Google Calendar URL (opened safely via <a> link, no window.open)
  const buildGoogleCalendarUrl = (task: PlannerTask) => {
    const cleanDate = task.date.replace(/-/g, '');
    const startTimeStr = task.time ? task.time.replace(':', '') + '00' : '090000';
    const startHourInt = task.time ? parseInt(task.time.split(':')[0], 10) : 9;
    const endHourStr = String((startHourInt + 1) % 24).padStart(2, '0') + (task.time ? task.time.split(':')[1] : '00') + '00';

    const datesParam = `${cleanDate}T${startTimeStr}/${cleanDate}T${endHourStr}`;
    const titleParam = encodeURIComponent(task.title);
    const detailsParam = encodeURIComponent(
      `${task.notes ? task.notes + '\n\n' : ''}Category: ${task.category}\nPriority: ${task.priority}\nOrganized with Lily Android Smart Planner`
    );

    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${titleParam}&dates=${datesParam}&details=${detailsParam}`;
  };

  // Calendar Integration 3: Parse and import .ics or raw event text
  const handleImportIcal = () => {
    if (!importIcalText.trim()) return;
    triggerHaptic(15);

    const imported: PlannerTask[] = [];
    const text = importIcalText;

    // Check if it's raw RFC iCal format
    if (text.includes('BEGIN:VEVENT')) {
      const eventBlocks = text.split('BEGIN:VEVENT');
      for (const block of eventBlocks.slice(1)) {
        const summaryMatch = block.match(/SUMMARY:(.+?)(?:\r?\n|$)/);
        const dtstartMatch = block.match(/DTSTART(?:;[^:]+)?:(\d{8})(?:T(\d{4}))?/);
        const descMatch = block.match(/DESCRIPTION:(.+?)(?:\r?\n|$)/);

        if (summaryMatch) {
          const title = summaryMatch[1].trim();
          let taskDate = selectedDate;
          let taskTime: string | undefined = undefined;

          if (dtstartMatch) {
            const rawD = dtstartMatch[1];
            taskDate = `${rawD.slice(0, 4)}-${rawD.slice(4, 6)}-${rawD.slice(6, 8)}`;
            if (dtstartMatch[2]) {
              const rawT = dtstartMatch[2];
              taskTime = `${rawT.slice(0, 2)}:${rawT.slice(2, 4)}`;
            }
          }

          imported.push({
            id: `task-cal-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            title,
            time: taskTime,
            date: taskDate,
            category: 'work',
            priority: 'medium',
            completed: false,
            source: 'calendar',
            notes: descMatch ? descMatch[1].trim() : undefined,
          });
        }
      }
    } else {
      // Natural text calendar invite parsing
      handleParseAiSchedule(text);
      setShowImportModal(false);
      setImportIcalText('');
      return;
    }

    if (imported.length > 0) {
      setTasks((prev) => [...imported, ...prev]);
      setAiParseStatus(`📅 Imported ${imported.length} events from calendar.`);
      setImportIcalText('');
      setShowImportModal(false);
      triggerHaptic([20, 40]);
    } else {
      setAiParseStatus('Could not find valid calendar events. Check format.');
    }
  };

  // Spoken Daily Briefing by Lily
  const handleListenBriefing = async () => {
    if (dateTasks.length === 0) {
      setAiParseStatus('No tasks scheduled for today to summarize.');
      return;
    }
    triggerHaptic(15);
    setIsSpeakingBriefing(true);

    const pendingTasks = dateTasks.filter((t) => !t.completed);
    let briefingText = `Good morning! Here is your daily planner briefing for ${new Date(selectedDate).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}. `;
    if (pendingTasks.length === 0) {
      briefingText += 'All your tasks for this date are already completed. Fantastic work!';
    } else {
      briefingText += `You have ${pendingTasks.length} pending task${pendingTasks.length > 1 ? 's' : ''}. `;
      const highPriority = pendingTasks.filter((t) => t.priority === 'high');
      if (highPriority.length > 0) {
        briefingText += `Top priority: ${highPriority.map((t) => t.title + (t.time ? ` at ${t.time}` : '')).join(', ')}. `;
      }
      briefingText += `Let's make today productive and focused!`;
    }

    try {
      // Try server TTS first
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: briefingText, voice: 'Aoede' }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.audio) {
          const audio = new Audio(`data:audio/wav;base64,${data.audio}`);
          audio.onended = () => setIsSpeakingBriefing(false);
          audio.onerror = () => setIsSpeakingBriefing(false);
          await audio.play();
          return;
        }
      }
    } catch (e) {}

    // Web Speech fallback
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(briefingText);
      utterance.rate = 1.05;
      utterance.onend = () => setIsSpeakingBriefing(false);
      utterance.onerror = () => setIsSpeakingBriefing(false);
      window.speechSynthesis.speak(utterance);
    } else {
      setIsSpeakingBriefing(false);
    }
  };

  // Date shifting
  const handleShiftDate = (days: number) => {
    triggerHaptic(10);
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + days);
    const y = current.getFullYear();
    const m = String(current.getMonth() + 1).padStart(2, '0');
    const d = String(current.getDate()).padStart(2, '0');
    setSelectedDate(`${y}-${m}-${d}`);
  };

  // Quick Schedule Routines
  const handleApplyPresetRoutine = (type: 'focus' | 'wellness' | 'kickstart') => {
    triggerHaptic(15);
    let routinePrompt = '';
    if (type === 'focus') {
      routinePrompt = 'Deep Work Coding & Focus Block at 9am, System Architecture Review at 11:30am, Deploy verification at 3pm, Code review at 4:30pm';
    } else if (type === 'wellness') {
      routinePrompt = 'Morning hydration and stretch at 7:30am, 45-minute gym workout at 8am, Healthy lunch break at 12:30pm, Evening 20-min reading at 9pm';
    } else if (type === 'kickstart') {
      routinePrompt = 'Quick inbox triage at 8:30am, Team morning standup at 9:15am, Finish urgent presentation slides at 11am, Review daily goals at 5pm';
    }
    handleParseAiSchedule(routinePrompt);
  };

  // ==========================================
  // MEMOS & NOTES STATE
  // ==========================================
  const [notes, setNotes] = useState<NoteItem[]>(() => {
    const saved = localStorage.getItem('lily_notes');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return [
      {
        id: 'welcome-note',
        title: 'Android Quick Note Guide',
        content:
          'This note is stored directly on your phone hardware. You can ask Lily to summarize your notes, extract action items, or share them to WhatsApp & Gmail!',
        createdAt: Date.now() - 3600000,
        updatedAt: Date.now() - 3600000,
      },
    ];
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTagFilter, setSelectedTagFilter] = useState<string>('all');
  const [selectedNote, setSelectedNote] = useState<NoteItem | null>(null);
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [editNoteTitle, setEditNoteTitle] = useState('');
  const [editNoteContent, setEditNoteContent] = useState('');
  const [aiNoteSummary, setAiNoteSummary] = useState<string | null>(null);
  const [isSummarizingNote, setIsSummarizingNote] = useState(false);
  const [isSendingNoteToPlanner, setIsSendingNoteToPlanner] = useState(false);
  const [notePlannerStatus, setNotePlannerStatus] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem('lily_notes', JSON.stringify(notes));
  }, [notes]);

  const handleSaveDailySnapshot = () => {
    triggerHaptic([15, 25]);
    const habitLines = HABITS_LIST.map((h) => `- [${activeDayHabits.includes(h.id) ? 'x' : ' '}] ${h.label}`).join('\n');
    const taskLines = dateTasks.length > 0
      ? dateTasks.map((t) => `- [${t.completed ? 'x' : ' '}] ${t.title}${t.time ? ` (${t.time})` : ''}`).join('\n')
      : '- No tasks scheduled';
    const snapshotNote: NoteItem = {
      id: `note-snapshot-${Date.now()}`,
      title: `Daily Check-In (${selectedDate})`,
      content: `### Habit Rings (${activeDayHabits.length}/${HABITS_LIST.length})\n${habitLines}\n\n### Agenda Progress (${completedCount}/${totalCount} - ${progressPercent}%)\n${taskLines}`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      tags: ['lily-ai', 'daily-checkin'],
    };
    setNotes((prev) => [snapshotNote, ...prev]);
    setAiParseStatus(`📝 Saved ${selectedDate} habits & agenda snapshot to Memos & Notes!`);
    setTimeout(() => setAiParseStatus(null), 3500);
  };

  const handleExportAllNotes = () => {
    triggerHaptic(15);
    const mdSections = notes.map((n) => {
      const tagStr = n.tags && n.tags.length > 0 ? `\n*Tags: ${n.tags.map((t) => `#${t}`).join(' ')}*` : '';
      return `## ${n.title}\n*Updated: ${new Date(n.updatedAt).toLocaleString()}*${tagStr}\n\n${n.content}`;
    });
    const fullDoc = `# Lily AI — Memos & Notes Archive (${notes.length})\nExported: ${new Date().toLocaleString()}\n\n---\n\n${mdSections.join('\n\n---\n\n')}`;
    const blob = new Blob([fullDoc], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lily-notes-archive-${new Date().toISOString().split('T')[0]}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCreateNewNote = () => {
    triggerHaptic(15);
    const newNote: NoteItem = {
      id: `note-${Date.now()}`,
      title: 'New Memo',
      content: '',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setNotes((prev) => [newNote, ...prev]);
    setSelectedNote(newNote);
    setEditNoteTitle('New Memo');
    setEditNoteContent('');
    setIsEditingNote(true);
    setAiNoteSummary(null);
  };

  const handleSaveNote = () => {
    if (!selectedNote) return;
    triggerHaptic(15);
    const updated: NoteItem = {
      ...selectedNote,
      title: editNoteTitle.trim() || 'Untitled Note',
      content: editNoteContent,
      updatedAt: Date.now(),
    };
    setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
    setSelectedNote(updated);
    setIsEditingNote(false);
  };

  const handleDeleteNoteConfirmed = (id: string) => {
    triggerHaptic(20);
    setNotes((prev) => prev.filter((n) => n.id !== id));
    if (selectedNote?.id === id) {
      setSelectedNote(null);
      setIsEditingNote(false);
    }
    setConfirmDeleteNoteId(null);
  };

  const handleAskAIAboutNote = async (action: 'summary' | 'actions' | 'polish') => {
    if (!selectedNote || !selectedNote.content) return;
    triggerHaptic(15);
    setIsSummarizingNote(true);
    setAiNoteSummary(null);

    let prompt = '';
    if (action === 'summary') prompt = `Provide a concise 3-bullet summary of this note:\n\n${selectedNote.content}`;
    if (action === 'actions') prompt = `Extract clear actionable checklist items from this note:\n\n${selectedNote.content}`;
    if (action === 'polish') prompt = `Polish and improve the clarity, formatting, and grammar of this note:\n\n${selectedNote.content}`;

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          stream: false,
        }),
      });
      const data = await res.json();
      setAiNoteSummary(data.text || 'Done.');
      triggerHaptic(15);
    } catch (e: any) {
      setAiNoteSummary('Failed to process note with AI.');
    } finally {
      setIsSummarizingNote(false);
    }
  };

  const handleSendNoteToPlanner = async () => {
    if (!selectedNote || !selectedNote.content.trim() || isSendingNoteToPlanner) return;
    triggerHaptic(15);
    setIsSendingNoteToPlanner(true);
    setNotePlannerStatus(null);
    const targetDate = selectedDate || getTodayDateString();
    try {
      const res = await fetch('/api/planner/parse-tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: selectedNote.content.slice(0, 1500), date: targetDate }),
      });
      const data = await res.json();
      const extracted: PlannerTask[] =
        Array.isArray(data.tasks) && data.tasks.length > 0
          ? data.tasks
          : [
              {
                id: `task-note-${Date.now()}`,
                title: selectedNote.title || 'Follow up on note',
                date: targetDate,
                category: 'work',
                priority: 'medium',
                completed: false,
                source: 'ai',
                notes: selectedNote.content.slice(0, 120),
              },
            ];
      setTasks((prev) => [...extracted, ...prev]);
      triggerHaptic([15, 25]);
      setNotePlannerStatus(`Added ${extracted.length} task${extracted.length > 1 ? 's' : ''} to ${targetDate} Planner!`);
    } catch {
      setNotePlannerStatus('Failed to extract tasks into Planner.');
    } finally {
      setIsSendingNoteToPlanner(false);
      setTimeout(() => setNotePlannerStatus(null), 4000);
    }
  };

  const availableNoteTags = React.useMemo(() => {
    const base = new Set<string>(['lily-ai', 'vision', 'device', 'audit']);
    notes.forEach((n) => n.tags?.forEach((t) => base.add(t)));
    return ['all', ...Array.from(base)];
  }, [notes]);

  const filteredNotes = notes.filter((n) => {
    const matchesSearch =
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTag =
      selectedTagFilter === 'all' || (Array.isArray(n.tags) && n.tags.includes(selectedTagFilter));
    return matchesSearch && matchesTag;
  });

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 w-full max-w-xl mx-auto overflow-y-auto px-3.5 py-2.5 space-y-3 pb-8">
      {/* Top Segmented Navigation: Smart Daily Planner vs Memos & Notes */}
      <div className="flex items-center p-1 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-sm shrink-0">
        <button
          onClick={() => {
            triggerHaptic(10);
            setActiveSegment('planner');
          }}
          className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold transition-all ${
            activeSegment === 'planner'
              ? 'bg-gradient-to-r from-pink-500/20 to-purple-500/20 text-pink-400 border border-pink-500/30 shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Calendar className="w-3.5 h-3.5 text-pink-400" />
          <span>Smart Daily Planner</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-pink-500/20 text-pink-300">
            {dateTasks.filter((t) => !t.completed).length}
          </span>
        </button>

        <button
          onClick={() => {
            triggerHaptic(10);
            setActiveSegment('memos');
          }}
          className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-semibold transition-all ${
            activeSegment === 'memos'
              ? 'bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 text-cyan-400 border border-cyan-500/30 shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <FileText className="w-3.5 h-3.5 text-cyan-400" />
          <span>Memos & Notes</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-300">
            {notes.length}
          </span>
        </button>
      </div>

      {/* ==================================================== */}
      {/* TAB 1: SMART DAILY PLANNER                           */}
      {/* ==================================================== */}
      {activeSegment === 'planner' && (
        <div className="space-y-3 animate-in fade-in duration-200">
          {/* Date Selector Header & Controls */}
          <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => handleShiftDate(-1)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 active:scale-95 transition"
                  title="Previous Day"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    {new Date(selectedDate + 'T00:00:00').toLocaleDateString(undefined, {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })}
                    {selectedDate === getTodayDateString() && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-pink-500/20 text-pink-300 font-semibold border border-pink-500/30">
                        Today
                      </span>
                    )}
                  </span>
                  <span className="text-[10px] text-slate-400 flex items-center gap-1.5">
                    <span>
                      {completedCount} of {totalCount} completed ({progressPercent}%)
                    </span>
                    {streakDays > 0 && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold">
                        <Flame className="w-2.5 h-2.5 text-amber-400" />
                        {streakDays}d streak
                      </span>
                    )}
                  </span>
                </div>
                <button
                  onClick={() => handleShiftDate(1)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 active:scale-95 transition"
                  title="Next Day"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Action Buttons: Audio Briefing, iCal Export, iCal Import */}
              <div className="flex items-center gap-1">
                <button
                  onClick={handleListenBriefing}
                  disabled={isSpeakingBriefing || dateTasks.length === 0}
                  className={`p-2 rounded-xl text-xs font-medium flex items-center gap-1 transition ${
                    isSpeakingBriefing
                      ? 'bg-pink-500 text-white animate-pulse'
                      : 'bg-slate-800 text-pink-400 hover:bg-slate-700'
                  }`}
                  title="Listen to Lily's Daily Spoken Briefing"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline text-[11px]">Briefing</span>
                </button>

                <button
                  onClick={handleExportIcs}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 active:scale-95 transition"
                  title="Export to Calendar (.ics)"
                >
                  <Download className="w-3.5 h-3.5 text-cyan-400" />
                </button>

                <button
                  onClick={() => setShowImportModal(true)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 active:scale-95 transition"
                  title="Import iCal or Event Text"
                >
                  <Upload className="w-3.5 h-3.5 text-purple-400" />
                </button>

                <button
                  onClick={() => setShowAddTaskModal(true)}
                  className="flex items-center gap-1 px-2.5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 text-white text-xs font-semibold shadow-sm active:scale-95 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>

            {/* Visual Progress Bar */}
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-400 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* AI Task Parser Card (Natural Language Parsing & Calendar Event Population) */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-pink-950/20 border border-pink-500/20 shadow-md space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                <Sparkles className="w-3.5 h-3.5 text-pink-400" />
                <span>Lily AI Smart Task Parser</span>
              </div>
              <span className="text-[10px] text-pink-300/80 font-medium">Type or paste your schedule</span>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={aiInputText}
                  onChange={(e) => setAiInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleParseAiSchedule();
                  }}
                  placeholder="e.g., Gym at 7am, client review at 10:30, submit report by 3pm"
                  className="w-full bg-slate-950/80 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-pink-500"
                />
                {aiInputText && (
                  <button
                    onClick={() => setAiInputText('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <button
                onClick={() => handleParseAiSchedule()}
                disabled={isParsingTasks || !aiInputText.trim()}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-pink-500 hover:bg-pink-400 text-white font-semibold text-xs disabled:opacity-40 active:scale-95 transition shrink-0"
              >
                {isParsingTasks ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                    <span>Parsing...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Populate</span>
                  </>
                )}
              </button>
            </div>

            {/* Quick Suggestion Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
              <span className="text-[10px] font-semibold text-slate-400 shrink-0">Quick Routines:</span>
              <button
                onClick={() => handleApplyPresetRoutine('focus')}
                className="shrink-0 text-[10px] px-2.5 py-1 rounded-full bg-purple-950/50 border border-purple-500/30 text-purple-300 hover:bg-purple-900/50 transition"
              >
                🧠 Deep Work Day
              </button>
              <button
                onClick={() => handleApplyPresetRoutine('wellness')}
                className="shrink-0 text-[10px] px-2.5 py-1 rounded-full bg-emerald-950/50 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-900/50 transition"
              >
                🏃 Wellness & Health
              </button>
              <button
                onClick={() => handleApplyPresetRoutine('kickstart')}
                className="shrink-0 text-[10px] px-2.5 py-1 rounded-full bg-cyan-950/50 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-900/50 transition"
              >
                ⚡ Productivity Sprint
              </button>
            </div>

            {aiParseStatus && (
              <div className="p-2 rounded-xl bg-pink-950/60 border border-pink-500/40 text-[11px] text-pink-200 animate-in fade-in flex items-center justify-between">
                <span>{aiParseStatus}</span>
                <button onClick={() => setAiParseStatus(null)} className="text-pink-300">
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>

          {/* Upgrade #49: Daily Habit Rings & Quick Reflection Saver */}
          <div className="px-3.5 py-2.5 rounded-2xl bg-slate-900/90 border border-emerald-500/25 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Daily Habit Rings
                </span>
                <span className="px-1.5 py-0.2 rounded bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-bold text-emerald-300">
                  {activeDayHabits.length}/{HABITS_LIST.length}
                </span>
              </div>
              <button
                type="button"
                onClick={handleSaveDailySnapshot}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-[10px] font-bold text-emerald-200 active:scale-95 transition cursor-pointer"
                title="Save today's habits & agenda summary into Memos & Notes"
              >
                <Save className="w-3 h-3" />
                <span>Save Snapshot</span>
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {HABITS_LIST.map((habit) => {
                const done = activeDayHabits.includes(habit.id);
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => handleToggleHabit(habit.id)}
                    className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-medium flex items-center justify-between transition active:scale-95 cursor-pointer ${
                      done
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                        : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    <span className="truncate">{habit.label}</span>
                    {done && <Check className="w-3 h-3 text-emerald-400 shrink-0 ml-1" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact Focus Pomodoro Bar */}
          <div className="px-3.5 py-2.5 rounded-2xl bg-slate-900/90 border border-cyan-500/25 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                focusRunning ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 animate-pulse' : 'bg-slate-800 text-slate-400'
              }`}>
                <Timer className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-jetbrains text-sm font-bold text-white">{formatTimer(focusSecondsLeft)}</span>
                  <span className="text-[10px] font-space uppercase px-1.5 py-0.5 rounded bg-white/10 text-cyan-300">
                    {focusMode === 'focus' ? 'Focus' : 'Break'}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 truncate">
                  {focusTaskTitle ? `Focusing: ${focusTaskTitle}` : 'Tap play or pick any task below to start'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(10);
                  setFocusRunning((r) => !r);
                }}
                className="p-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#0c0c0e] transition cursor-pointer"
                title={focusRunning ? 'Pause Focus Timer' : 'Start Focus Timer'}
              >
                {focusRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(10);
                  setFocusRunning(false);
                  setFocusMode('focus');
                  setFocusSecondsLeft(25 * 60);
                  setFocusTaskTitle(null);
                }}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
                title="Reset 25:00"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Filter Pills & AI Prioritize Button */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {[
                { id: 'all', label: 'All Tasks', count: totalCount },
                { id: 'pending', label: 'Pending', count: totalCount - completedCount },
                { id: 'completed', label: 'Completed', count: completedCount },
                { id: 'work', label: 'Work', count: dateTasks.filter((t) => t.category === 'work').length },
                { id: 'health', label: 'Health', count: dateTasks.filter((t) => t.category === 'health').length },
                { id: 'urgent', label: 'Urgent', count: dateTasks.filter((t) => t.category === 'urgent').length },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => {
                    triggerHaptic(10);
                    setFilterCategory(f.id);
                  }}
                  className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-medium transition cursor-pointer ${
                    filterCategory === f.id
                      ? 'bg-white text-slate-900 font-bold shadow-sm'
                      : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  {f.label} ({f.count})
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handlePrioritizeTasks}
              disabled={dateTasks.length < 2}
              className="shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-full bg-pink-500/15 hover:bg-pink-500/25 border border-pink-500/35 text-pink-300 text-[10px] font-bold transition disabled:opacity-40 cursor-pointer"
              title="Auto-sort tasks by urgency, priority & time"
            >
              <ArrowUpDown className="w-3 h-3" />
              <span>Prioritize</span>
            </button>
          </div>

          {/* Task Checklist Items */}
          <div className="space-y-2">
            {filteredTasks.length === 0 ? (
              <div className="text-center py-10 rounded-2xl bg-slate-900/40 border border-slate-800/60 text-slate-500 text-xs space-y-2">
                <ListTodo className="w-8 h-8 mx-auto text-slate-600" />
                <p>No tasks found for this view.</p>
                <p className="text-[11px] text-slate-400">
                  Type above or tap <span className="text-pink-400 font-medium">Add</span> to schedule your day.
                </p>
              </div>
            ) : (
              filteredTasks.map((task) => {
                const isUrgent = task.category === 'urgent' || task.priority === 'high';
                return (
                  <div
                    key={task.id}
                    className={`p-3 rounded-2xl border transition-all ${
                      task.completed
                        ? 'bg-slate-950/60 border-slate-900 opacity-60'
                        : isUrgent
                        ? 'bg-slate-900/90 border-pink-500/30 hover:border-pink-500/50 shadow-sm'
                        : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {/* Checkbox */}
                      <button
                        onClick={() => handleToggleTask(task.id)}
                        className="mt-0.5 text-slate-400 hover:text-pink-400 active:scale-90 transition shrink-0"
                      >
                        {task.completed ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                        ) : (
                          <Circle className="w-5 h-5 text-slate-500 hover:text-pink-400" />
                        )}
                      </button>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`text-xs font-semibold text-white break-words ${
                              task.completed ? 'line-through text-slate-400' : ''
                            }`}
                          >
                            {task.title}
                          </span>

                          {/* Time Chip */}
                          {task.time && (
                            <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-md bg-slate-800 text-slate-300 font-medium">
                              <Clock className="w-2.5 h-2.5 text-cyan-400" />
                              {task.time}
                            </span>
                          )}

                          {/* Category Badge */}
                          <span
                            className={`text-[9px] px-1.5 py-0.2 rounded-md font-semibold uppercase tracking-wider ${
                              task.category === 'work'
                                ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                                : task.category === 'health'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                : task.category === 'urgent'
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                : 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                            }`}
                          >
                            {task.category}
                          </span>

                          {/* Priority Badge */}
                          {task.priority === 'high' && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded-md font-semibold bg-red-500/20 text-red-300 border border-red-500/30">
                              HIGH
                            </span>
                          )}

                          {/* Source indicator */}
                          {task.source === 'calendar' && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded-md bg-purple-500/20 text-purple-300 flex items-center gap-0.5">
                              <Calendar className="w-2.5 h-2.5" />
                              iCal
                            </span>
                          )}
                          {task.source === 'ai' && (
                            <span className="text-[9px] px-1 py-0.2 rounded-md text-pink-400 flex items-center">
                              <Sparkles className="w-2.5 h-2.5" />
                            </span>
                          )}
                        </div>

                        {task.notes && (
                          <div className="mt-1">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedTaskNotes((prev) => ({
                                  ...prev,
                                  [task.id]: !prev[task.id],
                                }))
                              }
                              className="flex items-center gap-1 text-[10px] text-cyan-400 hover:text-cyan-300 font-medium cursor-pointer"
                            >
                              {expandedTaskNotes[task.id] ? (
                                <ChevronUp className="w-3 h-3" />
                              ) : (
                                <ChevronDown className="w-3 h-3" />
                              )}
                              <span>{expandedTaskNotes[task.id] ? 'Hide note' : 'View note'}</span>
                            </button>
                            {expandedTaskNotes[task.id] && (
                              <p className="text-[11px] text-slate-300 mt-1 whitespace-pre-wrap bg-black/30 p-2 rounded-lg border border-white/5">
                                {task.notes}
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-1 shrink-0">
                        {!task.completed && (
                          <button
                            onClick={() => {
                              triggerHaptic(10);
                              setFocusTaskTitle(task.title);
                              setFocusMode('focus');
                              setFocusSecondsLeft(25 * 60);
                              setFocusRunning(true);
                            }}
                            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-cyan-400 transition cursor-pointer"
                            title="Start 25m Focus Timer on this task"
                          >
                            <Timer className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <a
                          href={buildGoogleCalendarUrl(task)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => triggerHaptic(15)}
                          className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-cyan-400 transition inline-flex items-center justify-center"
                          title="Add to Google Calendar"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>

                        {confirmDeleteTaskId === task.id ? (
                          <div className="flex items-center gap-1 bg-red-950/80 px-1.5 py-0.5 rounded-lg border border-red-500/40 animate-in fade-in">
                            <button
                              onClick={() => handleDeleteTask(task.id)}
                              className="text-[10px] text-red-300 font-bold hover:underline"
                            >
                              Confirm
                            </button>
                            <button
                              onClick={() => setConfirmDeleteTaskId(null)}
                              className="text-slate-400 hover:text-white"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setConfirmDeleteTaskId(task.id)}
                            className="p-1 rounded-lg hover:bg-red-950/40 text-slate-500 hover:text-red-400 transition"
                            title="Delete Task"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* TAB 2: MEMOS & NOTES                                 */}
      {/* ==================================================== */}
      {activeSegment === 'memos' && (
        <div className="space-y-3 animate-in fade-in duration-200">
          {/* Search & New Memo Button */}
          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 focus-within:border-cyan-500/50">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search memos & notes..."
                className="flex-1 bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="text-slate-400">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleExportAllNotes}
              disabled={notes.length === 0}
              className="flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-cyan-400/50 text-slate-300 hover:text-cyan-300 font-medium text-xs disabled:opacity-40 active:scale-95 transition cursor-pointer shrink-0"
              title="Export all notes as Markdown (.md)"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">.md</span>
            </button>

            <button
              onClick={handleCreateNewNote}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-medium text-xs shadow-md active:scale-95 transition shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>New</span>
            </button>
          </div>

          {/* Tag Filter Pills */}
          {!selectedNote && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {availableNoteTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    triggerHaptic(8);
                    setSelectedTagFilter(tag);
                  }}
                  className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider transition cursor-pointer ${
                    selectedTagFilter === tag
                      ? 'bg-cyan-500 text-[#0c0c0e] font-bold shadow-sm'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {tag === 'all' ? 'All Tags' : `#${tag}`}
                </button>
              ))}
            </div>
          )}

          {/* Selected Note Editor */}
          {selectedNote ? (
            <div className="p-4 rounded-2xl bg-slate-900/95 border border-slate-800 shadow-xl space-y-3 animate-in fade-in">
              {/* Header */}
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <button
                  onClick={() => {
                    triggerHaptic(10);
                    setSelectedNote(null);
                    setIsEditingNote(false);
                    setAiNoteSummary(null);
                  }}
                  className="text-xs text-cyan-400 hover:underline flex items-center gap-1 font-medium"
                >
                  ← All Memos
                </button>

                <div className="flex items-center gap-1.5">
                  {isEditingNote ? (
                    <button
                      onClick={handleSaveNote}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-medium active:scale-95 transition"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        triggerHaptic(10);
                        setIsEditingNote(true);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs hover:bg-slate-700"
                    >
                      Edit
                    </button>
                  )}

                  <button
                    onClick={() =>
                      shareContent({
                        title: selectedNote.title,
                        text: selectedNote.content,
                      })
                    }
                    className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
                    title="Share to Android Apps"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>

                  {confirmDeleteNoteId === selectedNote.id ? (
                    <div className="flex items-center gap-1 bg-red-950/80 px-2 py-0.5 rounded-lg border border-red-500/40">
                      <button
                        onClick={() => handleDeleteNoteConfirmed(selectedNote.id)}
                        className="text-[10px] text-red-300 font-bold hover:underline"
                      >
                        Delete?
                      </button>
                      <button
                        onClick={() => setConfirmDeleteNoteId(null)}
                        className="text-slate-400 hover:text-white"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmDeleteNoteId(selectedNote.id)}
                      className="p-1.5 rounded-lg hover:bg-red-950/40 text-slate-400 hover:text-red-400"
                      title="Delete Note"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Title & Body */}
              {isEditingNote ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={editNoteTitle}
                    onChange={(e) => setEditNoteTitle(e.target.value)}
                    placeholder="Memo title"
                    className="w-full bg-slate-800/80 rounded-xl px-3 py-2 text-sm font-bold text-white border border-slate-700 focus:outline-none focus:border-cyan-500"
                  />
                  <textarea
                    value={editNoteContent}
                    onChange={(e) => setEditNoteContent(e.target.value)}
                    rows={8}
                    placeholder="Write your thoughts or copy text here..."
                    className="w-full bg-slate-800/80 rounded-xl p-3 text-xs sm:text-sm text-slate-200 border border-slate-700 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <h3 className="text-base font-bold text-white">{selectedNote.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
                    {selectedNote.content || '*(Empty memo content)*'}
                  </p>
                </div>
              )}

              {/* AI Helper Pills */}
              <div className="pt-2 border-t border-slate-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <button
                  onClick={() => handleAskAIAboutNote('summary')}
                  disabled={isSummarizingNote || !selectedNote.content}
                  className="shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-950/60 border border-indigo-500/30 text-indigo-300 text-xs hover:bg-indigo-900/60 transition disabled:opacity-40"
                >
                  <Sparkles className="w-3 h-3 text-indigo-400" />
                  <span>AI Summarize</span>
                </button>

                <button
                  onClick={() => handleAskAIAboutNote('actions')}
                  disabled={isSummarizingNote || !selectedNote.content}
                  className="shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 text-xs hover:bg-cyan-900/60 transition disabled:opacity-40"
                >
                  <Check className="w-3 h-3 text-cyan-400" />
                  <span>Extract Actions</span>
                </button>

                <button
                  onClick={() => handleAskAIAboutNote('polish')}
                  disabled={isSummarizingNote || !selectedNote.content}
                  className="shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-full bg-purple-950/60 border border-purple-500/30 text-purple-300 text-xs hover:bg-purple-900/60 transition disabled:opacity-40 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3 text-purple-400" />
                  <span>Polish Memo</span>
                </button>

                <button
                  type="button"
                  onClick={handleSendNoteToPlanner}
                  disabled={isSendingNoteToPlanner || !selectedNote.content}
                  className="shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 text-xs hover:bg-emerald-900/60 transition disabled:opacity-40 cursor-pointer"
                  title="Extract tasks from this memo directly into Smart Daily Planner"
                >
                  <CalendarPlus className="w-3 h-3 text-emerald-400" />
                  <span>{isSendingNoteToPlanner ? 'Sending...' : '→ Planner'}</span>
                </button>
              </div>

              {notePlannerStatus && (
                <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-medium flex items-center justify-between">
                  <span>{notePlannerStatus}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setNotePlannerStatus(null);
                      setActiveSegment('planner');
                    }}
                    className="text-cyan-300 underline font-semibold ml-2 cursor-pointer"
                  >
                    View Planner
                  </button>
                </div>
              )}

              {/* AI Insight Card */}
              {aiNoteSummary && (
                <div className="p-3 rounded-xl bg-slate-950 border border-indigo-500/30 text-xs text-slate-200 whitespace-pre-wrap leading-relaxed animate-in fade-in">
                  <div className="font-semibold text-indigo-300 mb-1 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Lily Note Insight</span>
                  </div>
                  {aiNoteSummary}
                </div>
              )}
            </div>
          ) : (
            /* Memo List View */
            <div className="space-y-2">
              {filteredNotes.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs space-y-2">
                  <FileText className="w-8 h-8 mx-auto text-slate-600" />
                  <p>No memos found. Create your first note above!</p>
                </div>
              ) : (
                filteredNotes.map((note) => (
                  <div
                    key={note.id}
                    onClick={() => {
                      triggerHaptic(10);
                      setSelectedNote(note);
                      setEditNoteTitle(note.title);
                      setEditNoteContent(note.content);
                      setIsEditingNote(false);
                      setAiNoteSummary(null);
                    }}
                    className="p-3.5 rounded-2xl bg-slate-900/80 hover:bg-slate-800/80 border border-slate-800 cursor-pointer active:scale-99 transition shadow-sm space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-sm text-white truncate">{note.title}</h4>
                      <span className="text-[10px] text-slate-500">
                        {new Date(note.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                      {note.content || '*(No content)*'}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL 1: ADD MANUAL TASK MODAL                       */}
      {/* ==================================================== */}
      {showAddTaskModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-800 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-pink-400" />
                <span>New Agenda Task</span>
              </h3>
              <button onClick={() => setShowAddTaskModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddManualTask} className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="e.g., Team Sync or Gym workout"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-pink-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">Time (Optional)</label>
                  <input
                    type="time"
                    value={newTaskTime}
                    onChange={(e) => setNewTaskTime(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-pink-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">Category</label>
                  <select
                    value={newTaskCategory}
                    onChange={(e) => setNewTaskCategory(e.target.value as TaskCategory)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-pink-500"
                  >
                    <option value="work">Work</option>
                    <option value="personal">Personal</option>
                    <option value="health">Health</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">Priority</label>
                <div className="flex gap-2">
                  {(['low', 'medium', 'high'] as TaskPriority[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setNewTaskPriority(p)}
                      className={`flex-1 py-1.5 rounded-xl text-xs font-semibold capitalize transition ${
                        newTaskPriority === p
                          ? p === 'high'
                            ? 'bg-rose-600 text-white'
                            : p === 'medium'
                            ? 'bg-amber-600 text-white'
                            : 'bg-slate-600 text-white'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">Notes (Optional)</label>
                <input
                  type="text"
                  value={newTaskNotes}
                  onChange={(e) => setNewTaskNotes(e.target.value)}
                  placeholder="Extra details, links, or location"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-pink-500"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddTaskModal(false)}
                  className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 text-white text-xs font-semibold shadow-md active:scale-95 transition"
                >
                  Add Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL 2: IMPORT ICAL / CALENDAR EVENTS MODAL         */}
      {/* ==================================================== */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-800 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-purple-400" />
                <span>Import Calendar / Events</span>
              </h3>
              <button onClick={() => setShowImportModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300">
              Paste standard <span className="text-purple-400 font-mono">.ics</span> calendar text or a natural schedule invite:
            </p>

            <textarea
              value={importIcalText}
              onChange={(e) => setImportIcalText(e.target.value)}
              rows={6}
              placeholder={`BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:Client Strategy Meeting\nDTSTART:20261030T100000Z\nEND:VEVENT\nEND:VCALENDAR\n\nOr simply:\n"Tomorrow: 10am client call, 2pm product review"`}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white font-mono placeholder-slate-600 focus:outline-none focus:border-purple-500"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleImportIcal}
                disabled={!importIcalText.trim()}
                className="flex-1 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white text-xs font-semibold shadow-md disabled:opacity-40 active:scale-95 transition"
              >
                Import Events
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

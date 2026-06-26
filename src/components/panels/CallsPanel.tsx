import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Delete, Mic, Phone, PhoneIncoming, PhoneMissed, PhoneOutgoing, PhoneOff, Search, User, Users, Volume2 } from 'lucide-react';
import { useDeviceStore } from '../../store/deviceStore';
import { cn } from '../../lib/cn';
import { getThemeColors } from '../../lib/theme';
import { EmptyState } from '../ui/EmptyState';
import { CallSkeleton } from '../ui/Skeleton';
import { toast } from 'sonner';

interface CallLog {
  name?: string;
  number: string;
  date: string;
  timestamp?: number;
  type: 'incoming' | 'outgoing' | 'missed';
  duration: string;
}

interface Contact {
  name: string;
  number: string;
}

type CallAction = 'speaker' | 'record' | 'end' | 'accept' | 'decline' | 'call';
type ListView = 'recent' | 'contacts';

export default function CallsPanel({ isDark }: { isDark: boolean }) {
  const { connected, device } = useDeviceStore();
  const [dialNumber, setDialNumber] = useState('');
  const [callLog, setCallLog] = useState<CallLog[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [activeList, setActiveList] = useState<ListView>('recent');
  const [contactSearch, setContactSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [recentError, setRecentError] = useState('');
  const [contactsLoading, setContactsLoading] = useState(false);
  const [busyAction, setBusyAction] = useState<CallAction | null>(null);
  const [callStatus, setCallStatus] = useState('');
  const t = getThemeColors(isDark);

  useEffect(() => {
    if (!connected || !device?.id) return;
    fetchCallLog();
    fetchContacts();
  }, [connected, device?.id]);

  const fetchCallLog = async () => {
    if (!device?.id) return;
    setLoading(true);
    setRecentError('');
    try {
      const result = await (window as any).electron?.getCallLog(device.id);
      if (result?.success) {
        setCallLog(result.calls);
      } else {
        setCallLog([]);
        setRecentError(result?.error ?? 'Could not load recent calls.');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchContacts = async () => {
    if (!device?.id) return;
    setContactsLoading(true);
    try {
      const result = await (window as any).electron?.getContacts(device.id);
      if (result?.success) setContacts(result.contacts);
    } finally {
      setContactsLoading(false);
    }
  };

  const runCallAction = async (action: CallAction, request: () => Promise<any>, successMessage: string) => {
    setBusyAction(action);
    setCallStatus('');
    try {
      const result = await request();
      const msg = result?.success === false ? result.error ?? 'Command failed.' : successMessage;
      setCallStatus(msg);
      if (result?.success !== false) toast.success(msg);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDial = (digit: string) => setDialNumber(prev => prev + digit);
  const handleBackspace = () => setDialNumber(prev => prev.slice(0, -1));

  const handleCall = async (number = dialNumber) => {
    if (!device?.id || !number) return;
    setDialNumber(number);
    runCallAction('call', () => (window as any).electron?.makeCall(device.id, number), 'Calling...');
  };

  const handleAccept = async () => {
    if (!device?.id) return;
    runCallAction('accept', () => (window as any).electron?.acceptCall(device.id), 'Call accepted.');
  };

  const handleDecline = async () => {
    if (!device?.id) return;
    runCallAction('decline', () => (window as any).electron?.declineCall(device.id), 'Call ended.');
  };

  const handleSpeaker = async () => {
    if (!device?.id) return;
    runCallAction('speaker', () => (window as any).electron?.setSpeakerphone(device.id), 'Speaker toggled.');
  };

  const handleRecord = async () => {
    if (!device?.id) return;
    runCallAction('record', () => (window as any).electron?.toggleCallRecording(device.id), 'Recording toggled.');
  };

  const filteredContacts = contacts.filter(contact => {
    const query = contactSearch.trim().toLowerCase();
    if (!query) return true;
    return contact.name.toLowerCase().includes(query) || contact.number.includes(query);
  });

  const dialPad = ['1','2','3','4','5','6','7','8','9','*','0','#'];

  const CallIcon = ({ type }: { type: string }) => {
    if (type === 'incoming') return <PhoneIncoming size={14} className="text-success" />;
    if (type === 'outgoing') return <PhoneOutgoing size={14} className="text-accent" />;
    return <PhoneMissed size={14} className="text-error" />;
  };

  if (!connected) {
    return (
      <EmptyState
        icon={Phone}
        title="Connect your phone"
        description="Connect your phone to manage calls"
        isDark={isDark}
      />
    );
  }

  return (
    <div className="h-full flex gap-4">
      {/* Dialpad */}
      <motion.div
        initial={{ x: -10, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="glass-card p-5 flex flex-col gap-3 w-72 flex-shrink-0"
      >
        <h2 className="text-base font-semibold">Dial</h2>

        <div className={cn('rounded-xl px-3 py-3 border font-mono text-lg tracking-widest text-center min-h-[48px] flex items-center justify-center', t.input)}>
          {dialNumber || <span className={cn('text-sm font-sans', t.muted)}>Enter number</span>}
        </div>

        <div className="grid grid-cols-3 gap-2">
          {dialPad.map(digit => (
            <motion.button
              key={digit}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => handleDial(digit)}
              className={cn(
                'h-11 rounded-xl text-sm font-medium transition-colors duration-150',
                isDark ? 'bg-[#27272a] hover:bg-[#3f3f46] text-[#fafafa]' : 'bg-gray-100 hover:bg-gray-200 text-gray-900'
              )}
            >
              {digit}
            </motion.button>
          ))}
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleBackspace}
            className={cn(
              'flex-1 h-10 rounded-xl text-sm transition-colors duration-150 flex items-center justify-center',
              isDark ? 'bg-[#27272a] hover:bg-[#3f3f46] text-muted' : 'bg-gray-100 hover:bg-gray-200 text-gray-500'
            )}
            title="Backspace"
          >
            <Delete size={14} />
          </button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => handleCall()}
            disabled={!dialNumber || busyAction === 'call'}
            className="flex-1 h-10 rounded-xl bg-success hover:bg-green-600 text-white text-sm font-medium transition-all duration-150 disabled:opacity-40 flex items-center justify-center gap-1.5"
          >
            {busyAction === 'call' ? (
              <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Phone size={14} />
            )}
            Call
          </motion.button>
        </div>

        <div className={cn('border-t pt-3', t.border)}>
          <p className={cn('text-xs mb-2 uppercase tracking-wider font-medium', t.muted)}>Incoming Call</p>
          <div className="flex gap-2">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleAccept}
              disabled={busyAction === 'accept'}
              className="flex-1 h-10 rounded-xl bg-success/10 border border-success/20 text-success text-xs font-medium hover:bg-success/20 transition-all duration-150 flex items-center justify-center gap-1 disabled:opacity-50"
            >
              <Phone size={13} /> Accept
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleDecline}
              disabled={busyAction === 'decline'}
              className="flex-1 h-10 rounded-xl bg-error/10 border border-error/20 text-error text-xs font-medium hover:bg-error/20 transition-all duration-150 flex items-center justify-center gap-1 disabled:opacity-50"
            >
              <PhoneOff size={13} /> Decline
            </motion.button>
          </div>
        </div>

        <div className={cn('border-t pt-3', t.border)}>
          <p className={cn('text-xs mb-2 uppercase tracking-wider font-medium', t.muted)}>Call Controls</p>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={handleSpeaker}
              disabled={busyAction === 'speaker'}
              className={cn(
                'h-10 rounded-xl text-xs font-medium transition-colors duration-150 flex items-center justify-center gap-1 disabled:opacity-50',
                isDark ? 'bg-[#27272a] hover:bg-[#3f3f46]' : 'bg-gray-100 hover:bg-gray-200'
              )}
            >
              <Volume2 size={13} /> Speaker
            </button>
            <button
              onClick={handleRecord}
              disabled={busyAction === 'record'}
              className={cn(
                'h-10 rounded-xl text-xs font-medium transition-colors duration-150 flex items-center justify-center gap-1 disabled:opacity-50',
                isDark ? 'bg-[#27272a] hover:bg-[#3f3f46]' : 'bg-gray-100 hover:bg-gray-200'
              )}
            >
              <Mic size={13} /> Record
            </button>
            <button
              onClick={handleDecline}
              disabled={busyAction === 'decline'}
              className="h-10 rounded-xl bg-error/10 border border-error/20 text-error text-xs font-medium hover:bg-error/20 transition-colors duration-150 flex items-center justify-center gap-1 disabled:opacity-50"
            >
              <PhoneOff size={13} /> End
            </button>
          </div>
          <AnimatePresence>
            {callStatus && (
              <motion.p
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={cn('text-xs mt-2', t.muted)}
              >
                {callStatus}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Call log / contacts */}
      <motion.div
        initial={{ x: 10, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ delay: 0.05 }}
        className="flex-1 glass-card overflow-hidden flex flex-col"
      >
        <div className={cn('px-4 py-3 border-b flex items-center justify-between gap-3', t.divider)}>
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-surface-2/50">
            <button
              onClick={() => setActiveList('recent')}
              className={cn(
                'px-3 h-7 rounded-md text-xs font-medium transition-all duration-150 flex items-center gap-1.5',
                activeList === 'recent' ? 'bg-accent/20 text-accent shadow-sm' : cn(t.muted, t.cardHover)
              )}
            >
              <Phone size={13} /> Recent
            </button>
            <button
              onClick={() => setActiveList('contacts')}
              className={cn(
                'px-3 h-7 rounded-md text-xs font-medium transition-all duration-150 flex items-center gap-1.5',
                activeList === 'contacts' ? 'bg-accent/20 text-accent shadow-sm' : cn(t.muted, t.cardHover)
              )}
            >
              <Users size={13} /> Contacts
            </button>
          </div>
          {activeList === 'contacts' && (
            <div className={cn('h-8 px-2.5 rounded-lg border flex items-center gap-2 w-56', t.input)}>
              <Search size={13} className="text-muted" />
              <input
                value={contactSearch}
                onChange={e => setContactSearch(e.target.value)}
                className="bg-transparent outline-none text-xs flex-1 min-w-0"
                placeholder="Search contacts..."
              />
            </div>
          )}
        </div>

        <div className="flex-1 overflow-hidden">
          <AnimatePresence mode="wait">
            {activeList === 'recent' ? (
              <motion.div
                key="recent"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="h-full"
              >
                {loading ? (
                  <div className="overflow-y-auto h-full">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <CallSkeleton key={i} isDark={isDark} />
                    ))}
                  </div>
                ) : recentError ? (
                  <div className="flex-1 flex items-center justify-center px-6 text-center">
                    <p className="text-sm text-error">{recentError}</p>
                  </div>
                ) : callLog.length === 0 ? (
                  <EmptyState
                    icon={Phone}
                    title="No recent calls"
                    description="Your call history will appear here"
                    isDark={isDark}
                  />
                ) : (
                  <div className="overflow-y-auto h-full">
                    {callLog.map((call, i) => (
                      <motion.div
                        key={`${call.number}-${call.timestamp ?? call.date}-${i}`}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.02 }}
                        className={cn(
                          'flex items-center gap-3 px-4 py-3 transition-all duration-150',
                          t.cardHover,
                          i !== callLog.length - 1 && cn('border-b', t.divider)
                        )}
                      >
                        <CallIcon type={call.type} />
                        <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setDialNumber(call.number)}>
                          <p className="text-sm font-medium truncate">{call.name || call.number}</p>
                          <p className={cn('text-xs truncate', t.muted)}>{call.name ? call.number : call.date}</p>
                        </div>
                        <div className="flex items-center gap-3 flex-shrink-0">
                          <span className={cn('text-xs', t.muted)}>{call.duration}s</span>
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => handleCall(call.number)}
                            className="w-8 h-8 rounded-lg bg-success/10 text-success hover:bg-success/20 transition-colors duration-150 flex items-center justify-center"
                            title="Call"
                          >
                            <Phone size={13} />
                          </motion.button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="contacts"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="h-full"
              >
                {contactsLoading ? (
                  <div className="overflow-y-auto h-full">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <CallSkeleton key={i} isDark={isDark} />
                    ))}
                  </div>
                ) : filteredContacts.length === 0 ? (
                  <EmptyState
                    icon={Users}
                    title="No contacts found"
                    description={contactSearch ? 'Try a different search term' : 'Your contacts will appear here'}
                    isDark={isDark}
                  />
                ) : (
                  <div className="overflow-y-auto h-full">
                    {filteredContacts.map((contact, i) => (
                      <motion.div
                        key={`${contact.name}-${contact.number}-${i}`}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.02 }}
                        className={cn(
                          'flex items-center gap-3 px-4 py-3 transition-all duration-150',
                          t.cardHover,
                          i !== filteredContacts.length - 1 && cn('border-b', t.divider)
                        )}
                      >
                        <div className="w-8 h-8 rounded-lg bg-accent/20 flex items-center justify-center flex-shrink-0">
                          <User size={14} className="text-accent" />
                        </div>
                        <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setDialNumber(contact.number)}>
                          <p className="text-sm font-medium truncate">{contact.name}</p>
                          <p className={cn('text-xs truncate font-mono', t.muted)}>{contact.number}</p>
                        </div>
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => handleCall(contact.number)}
                          className="w-8 h-8 rounded-lg bg-success/10 text-success hover:bg-success/20 transition-colors duration-150 flex items-center justify-center flex-shrink-0"
                          title="Call"
                        >
                          <Phone size={13} />
                        </motion.button>
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}

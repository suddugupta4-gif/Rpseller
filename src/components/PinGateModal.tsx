import { useState, type FormEvent } from 'react';
import { Lock } from 'lucide-react';

interface PinGateModalProps {
  expectedPin: string;
  onUnlock: () => void;
}

export function PinGateModal({ expectedPin, onUnlock }: PinGateModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (pin.trim() === expectedPin.trim()) {
      setError('');
      onUnlock();
      return;
    }
    setError('Incorrect team PIN. Try again.');
    setPin('');
  };

  return (
    <div className="min-h-screen bg-[#090B0E] flex items-center justify-center px-4">
      <div className="w-full max-w-sm bg-[#11161C] border border-[#1F2933] rounded-xl p-6 sm:p-8">
        <div className="w-10 h-10 rounded-lg bg-emerald-500/12 flex items-center justify-center text-emerald-400 mb-5">
          <Lock className="w-5 h-5" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-semibold text-[#E6EDF3] tracking-tight">
          Enter team PIN
        </h1>
        <p className="text-sm text-[#8B99A8] mt-1.5 leading-relaxed">
          Greenline Ledger is locked with a shared team passcode to prevent outside edits.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="team-pin-input"
              className="block text-xs font-medium text-[#8B99A8] mb-1.5"
            >
              Team passcode
            </label>
            <input
              id="team-pin-input"
              type="password"
              inputMode="numeric"
              autoFocus
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                if (error) setError('');
              }}
              placeholder="Enter PIN"
              className="w-full px-3.5 py-2.5 bg-[#090B0E] border border-[#1F2933] rounded-lg text-sm font-mono text-[#E6EDF3] placeholder:text-[#5C6B7A] focus:outline-none focus:border-emerald-500"
            />
            {error ? (
              <p role="alert" className="text-xs text-rose-400 mt-1.5">
                {error}
              </p>
            ) : null}
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors cursor-pointer"
          >
            Unlock dashboard
          </button>
        </form>
      </div>
    </div>
  );
}

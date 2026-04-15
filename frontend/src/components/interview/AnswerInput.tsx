import { useRef, useEffect, useState } from 'react';

interface AnswerInputProps {
  value: string;
  onChange: (v: string) => void;
  isFollowUp?: boolean;
  disabled?: boolean;
  draftKey?: string;
}

export default function AnswerInput({
  value, onChange, isFollowUp, disabled, draftKey,
}: AnswerInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-focus when question changes
  useEffect(() => {
    textareaRef.current?.focus();
  }, [draftKey]);

  // Auto-expand
  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChange(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${e.target.scrollHeight}px`;
  };

  const placeholder = isFollowUp
    ? 'Answer the follow-up question here...'
    : 'Type your answer here. Use the STAR method: Situation, Task, Action, Result...';

  return (
    <div className="relative bg-white rounded-2xl border border-border shadow-sm">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleChange}
        disabled={disabled}
        placeholder={placeholder}
        rows={6}
        className="w-full px-6 py-5 text-brand-dark placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-red rounded-2xl resize-none disabled:opacity-60 disabled:cursor-not-allowed"
        style={{ minHeight: '160px' }}
      />
      <div className="absolute bottom-3 right-4 text-xs text-gray-400">
        {value.length} chars
      </div>
    </div>
  );
}

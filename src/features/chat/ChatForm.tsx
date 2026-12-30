import { useMutation } from '@tanstack/react-query';
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { FormError } from '../../shared/forms/FormError.tsx';
import { MESSAGE_MAX_LENGTH, sendMessage } from './chat-api.ts';

export function ChatForm({ code }: { code: string }) {
  const { t } = useTranslation();
  const id = useId();
  const [text, setText] = useState('');
  /** The message that got no answer: sent again unchanged, it must stay the same message. */
  const unanswered = useRef<{ clientId: string; text: string } | null>(null);

  const send = useMutation({
    mutationFn: (message: { clientId: string; text: string }) => sendMessage({ code, ...message }),
    onSuccess: (_, sent) => {
      unanswered.current = null;
      // The player may be writing the next one already.
      setText((current) => (current.trim() === sent.text ? '' : current));
    },
  });

  const submit = () => {
    const trimmed = text.trim();
    if (!trimmed || send.isPending) return;
    if (unanswered.current?.text !== trimmed) {
      unanswered.current = { clientId: crypto.randomUUID(), text: trimmed };
    }
    send.mutate(unanswered.current);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    // While a word is being composed (an input method), Enter only accepts it.
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    submit();
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="relative z-2 flex flex-col gap-2.5"
    >
      <div className="flex items-end gap-3 rounded-[1.6rem] bg-chalk p-2 pl-5 text-wall has-[textarea:focus-visible]:outline-3 has-[textarea:focus-visible]:outline-offset-3 has-[textarea:focus-visible]:outline-chalk">
        <label htmlFor={id} className="sr-only">
          {t('chat.message')}
        </label>
        <textarea
          id={id}
          rows={1}
          value={text}
          maxLength={MESSAGE_MAX_LENGTH}
          placeholder={t('chat.message')}
          onChange={({ target }) => setText(target.value)}
          onKeyDown={onKeyDown}
          className="field-sizing-content max-h-40 min-w-0 flex-1 resize-none self-center py-1.5 outline-none placeholder:text-wall/75"
        />
        <span aria-hidden className="self-center text-[0.9rem] whitespace-nowrap">
          {text.length} / {MESSAGE_MAX_LENGTH}
        </span>
        <button
          type="submit"
          aria-label={t('chat.send')}
          aria-disabled={send.isPending}
          className="grid size-12 flex-none place-items-center rounded-full bg-ink text-chalk"
        >
          <svg
            aria-hidden
            viewBox="0 0 20 20"
            className="size-5.5 fill-none stroke-current stroke-[2.5]"
          >
            <path d="M10 16V4M5 9l5-5 5 5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      <FormError error={send.error} />
    </form>
  );
}

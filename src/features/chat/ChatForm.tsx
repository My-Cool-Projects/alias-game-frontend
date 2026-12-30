import { useMutation } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { ApiError } from '../../shared/api/api-error.ts';
import { useConnection } from '../../shared/socket/connection.ts';
import { FormError } from '../../shared/forms/FormError.tsx';
import {
  ANSWER_MAX_LENGTH,
  ANSWER_MAX_WORDS,
  answerProblem,
  MESSAGE_MAX_LENGTH,
  sendMessage,
} from './chat-api.ts';
import { useChat } from './chat-store.ts';

/**
 * What the player may write: a message before and between rounds, a hint or an answer in a round of
 * their team, nothing in one of the other team. The server decides by itself.
 */
export type ChatRole = 'message' | 'hint' | 'answer' | 'reader';

interface Message {
  clientId: string;
  text: string;
}

export function ChatForm({ code, role = 'message' }: { code: string; role?: ChatRole }) {
  const { t } = useTranslation();
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState('');
  /** The message that got no answer: sent again unchanged, it must stay the same message. */
  const unanswered = useRef<Message | null>(null);

  const finish = (sent: Message) => {
    unanswered.current = null;
    // The player may be writing the next one already.
    setText((current) => (current.trim() === sent.text ? '' : current));
  };
  const send = useMutation({
    mutationFn: async (message: Message) => {
      const problem = role === 'answer' && answerProblem(message.text);
      if (problem) throw new ApiError(400, problem);
      await sendMessage({ code, ...message });
    },
    onSuccess: (_, sent) => finish(sent),
  });
  const { reset } = send;
  // The notice of the page tells why nothing can be sent.
  const isLost = useConnection(({ status }) => status === 'lost');

  // A message on the wall has been taken, even when the answer got lost with the connection.
  useEffect(
    () =>
      useChat.subscribe(({ messages }) => {
        const waiting = unanswered.current;
        if (!waiting || !messages.some(({ clientId }) => clientId === waiting.clientId)) return;
        finish(waiting);
        reset();
      }),
    [reset],
  );

  // What was refused may be fine in the other role.
  useEffect(reset, [role, reset]);

  // The round has started and every second counts. Not while the player is at another control.
  useEffect(() => {
    if (role !== 'hint' && role !== 'answer') return;
    if (document.activeElement === document.body) field.current?.focus({ preventScroll: true });
  }, [role]);

  const submit = () => {
    const trimmed = text.trim();
    if (!trimmed || send.isPending || isLost) return;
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

  // In place of the form, so that what is written waits for the end of the round.
  if (role === 'reader') {
    return (
      <p className="relative z-2 rounded-[1.6rem] bg-panel px-5 py-4.5 text-center font-bold">
        {t('errors.NOT_YOUR_TURN')}
      </p>
    );
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className={`relative z-2 flex flex-col gap-2.5 ${isLost ? 'opacity-60' : ''}`}
    >
      <div className="flex items-end gap-3 rounded-[1.6rem] bg-chalk p-2 pl-5 text-wall has-[textarea:focus-visible]:outline-3 has-[textarea:focus-visible]:outline-offset-3 has-[textarea:focus-visible]:outline-chalk">
        <label htmlFor={id} className="sr-only">
          {t(`chat.${role}`)}
        </label>
        <textarea
          ref={field}
          id={id}
          rows={1}
          value={text}
          maxLength={role === 'answer' ? ANSWER_MAX_LENGTH : MESSAGE_MAX_LENGTH}
          placeholder={t(`chat.${role}`)}
          onChange={({ target }) => setText(target.value)}
          onKeyDown={onKeyDown}
          className="field-sizing-content max-h-40 min-w-0 flex-1 resize-none self-center py-1.5 outline-none placeholder:text-wall/75"
        />
        <span aria-hidden className="self-center text-[0.9rem] whitespace-nowrap">
          {role === 'answer'
            ? t('chat.answerLimit', { words: ANSWER_MAX_WORDS })
            : `${text.length} / ${MESSAGE_MAX_LENGTH}`}
        </span>
        <button
          type="submit"
          aria-label={t('chat.send')}
          aria-disabled={send.isPending || isLost}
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

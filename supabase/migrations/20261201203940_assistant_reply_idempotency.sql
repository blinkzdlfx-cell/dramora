-- Ensure a user message cannot receive duplicate assistant replies when
-- the client retries after a network interruption.
create unique index if not exists messages_assistant_reply_once_idx
  on public.messages (conversation_id, (metadata->>'in_reply_to_message_id'))
  where role = 'assistant'
    and metadata ? 'in_reply_to_message_id';

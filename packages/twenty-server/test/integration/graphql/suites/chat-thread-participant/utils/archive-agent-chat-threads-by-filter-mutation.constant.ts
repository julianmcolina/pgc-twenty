import { parse } from 'graphql';

export const ARCHIVE_AGENT_CHAT_THREADS_BY_FILTER = parse(`
  mutation ArchiveAgentChatThreadsByFilter($filter: JSON!, $after: String, $isInChannel: Boolean!) {
    updateAgentChatThreadInboxStateByFilter(
      filter: $filter
      after: $after
      action: ARCHIVE
      isInChannel: $isInChannel
    ) {
      nextCursor
    }
  }
`);

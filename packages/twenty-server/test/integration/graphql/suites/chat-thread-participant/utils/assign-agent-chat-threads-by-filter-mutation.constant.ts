import { parse } from 'graphql';

export const ASSIGN_AGENT_CHAT_THREADS_BY_FILTER = parse(`
  mutation AssignAgentChatThreadsByFilter($filter: JSON!, $assigneeWorkspaceMemberId: UUID) {
    assignAgentChatThreadsByFilter(
      filter: $filter
      assigneeWorkspaceMemberId: $assigneeWorkspaceMemberId
    ) {
      nextCursor
      skippedCount
    }
  }
`);

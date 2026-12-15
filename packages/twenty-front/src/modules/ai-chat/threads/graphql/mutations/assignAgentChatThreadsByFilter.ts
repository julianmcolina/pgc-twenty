import { gql } from '@apollo/client';

export const ASSIGN_AGENT_CHAT_THREADS_BY_FILTER = gql`
  mutation AssignAgentChatThreadsByFilter(
    $after: String
    $assigneeWorkspaceMemberId: UUID
    $filter: JSON!
  ) {
    batch: assignAgentChatThreadsByFilter(
      after: $after
      assigneeWorkspaceMemberId: $assigneeWorkspaceMemberId
      filter: $filter
    ) {
      nextCursor
      skippedCount
    }
  }
`;

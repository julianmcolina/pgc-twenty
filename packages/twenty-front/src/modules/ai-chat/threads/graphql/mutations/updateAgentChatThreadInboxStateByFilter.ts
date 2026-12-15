import { gql } from '@apollo/client';

export const UPDATE_AGENT_CHAT_THREAD_INBOX_STATE_BY_FILTER = gql`
  mutation UpdateAgentChatThreadInboxStateByFilter(
    $action: AgentChatInboxAction!
    $after: String
    $filter: JSON!
    $isInChannel: Boolean!
    $snoozedUntil: DateTime
  ) {
    batch: updateAgentChatThreadInboxStateByFilter(
      action: $action
      after: $after
      filter: $filter
      isInChannel: $isInChannel
      snoozedUntil: $snoozedUntil
    ) {
      nextCursor
      skippedCount
    }
  }
`;

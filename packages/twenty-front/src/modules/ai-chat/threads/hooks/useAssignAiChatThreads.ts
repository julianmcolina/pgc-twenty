import { useApolloClient } from '@apollo/client/react';
import { t } from '@lingui/core/macro';
import { useCallback } from 'react';
import { type RecordGqlOperationFilter } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { useApplyOptimisticAiChatThreadUpdate } from '@/ai-chat/threads/hooks/useApplyOptimisticAiChatThreadUpdate';
import { runInboxThreadActionByFilterOrThrow } from '@/ai-chat/threads/utils/runInboxThreadActionByFilterOrThrow';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import {
  AssignAgentChatThreadDocument,
  AssignAgentChatThreadsByFilterDocument,
} from '~/generated-metadata/graphql';

export const useAssignAiChatThreads = () => {
  const apolloClient = useApolloClient();
  const { enqueueToast } = useToast();
  const { applyOptimisticAiChatThreadUpdate } =
    useApplyOptimisticAiChatThreadUpdate();

  const assignAiChatThreads = useCallback(
    async ({
      threadIds,
      filter,
      assigneeWorkspaceMemberId,
    }: {
      threadIds: string[];
      filter?: RecordGqlOperationFilter;
      assigneeWorkspaceMemberId: string | null;
    }) => {
      if (isDefined(filter)) {
        try {
          const skippedCount = await runInboxThreadActionByFilterOrThrow(
            (after) =>
              apolloClient.mutate({
                mutation: AssignAgentChatThreadsByFilterDocument,
                variables: { filter, after, assigneeWorkspaceMemberId },
              }),
          );

          if (skippedCount > 0) {
            enqueueToast({
              status: 'error',
              children: t`Some threads could not be reassigned because of their permissions.`,
            });
          }
        } catch (error) {
          enqueueToast(getToastOptionsFromError({ error }));
        }

        return;
      }

      await Promise.all(
        threadIds.map(async (threadId) => {
          const { rollback } = applyOptimisticAiChatThreadUpdate({
            id: threadId,
            assigneeId: assigneeWorkspaceMemberId,
          });

          try {
            await apolloClient.mutate({
              mutation: AssignAgentChatThreadDocument,
              variables: { threadId, assigneeWorkspaceMemberId },
            });
          } catch (error) {
            rollback();
            enqueueToast(getToastOptionsFromError({ error }));
          }
        }),
      );
    },
    [apolloClient, applyOptimisticAiChatThreadUpdate, enqueueToast],
  );

  return { assignAiChatThreads };
};

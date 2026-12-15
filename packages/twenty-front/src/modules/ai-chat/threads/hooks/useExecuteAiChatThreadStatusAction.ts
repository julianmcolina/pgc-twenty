import { useState } from 'react';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { useRunInboxThreadAction } from '@/ai-chat/threads/hooks/useRunInboxThreadAction';
import { useUpdateAiChatThreadChannelCopy } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadChannelCopy';
import { useUpdateAiChatThreadInboxState } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadInboxState';
import { type InboxThreadSelection } from '@/ai-chat/threads/types/InboxThreadSelection';
import { useOpenAssignAiChatInSidePanel } from '@/side-panel/hooks/useOpenAssignAiChatInSidePanel';
import { useOpenSnoozeAiChatInSidePanel } from '@/side-panel/hooks/useOpenSnoozeAiChatInSidePanel';
import { AgentChatInboxAction } from '~/generated-metadata/graphql';

export const useExecuteAiChatThreadStatusAction = (
  selection: InboxThreadSelection,
) => {
  const [isPending, setIsPending] = useState(false);
  const { runInboxThreadAction } = useRunInboxThreadAction();
  const { updateAiChatThreadInboxState } = useUpdateAiChatThreadInboxState();
  const { updateAiChatThreadChannelCopy } = useUpdateAiChatThreadChannelCopy();
  const { openSnoozeAiChatInSidePanel } = useOpenSnoozeAiChatInSidePanel();
  const { openAssignAiChatInSidePanel } = useOpenAssignAiChatInSidePanel();

  const executeAiChatThreadStatusAction = async ({
    action,
    isInChannel,
  }: {
    action: AgentChatInboxAction | 'assign';
    isInChannel: boolean;
  }) => {
    if (
      isPending ||
      ('threadIds' in selection && !isNonEmptyArray(selection.threadIds))
    ) {
      return;
    }

    if (action === AgentChatInboxAction.SNOOZE) {
      openSnoozeAiChatInSidePanel({ selection, isInChannel });
      return;
    }

    if (action === 'assign') {
      openAssignAiChatInSidePanel({ selection });
      return;
    }

    setIsPending(true);

    try {
      await runInboxThreadAction({
        selection,
        execute: (target) => {
          if (
            isInChannel &&
            (action === AgentChatInboxAction.ARCHIVE ||
              action === AgentChatInboxAction.MOVE_TO_INBOX)
          ) {
            return updateAiChatThreadChannelCopy({
              ...target,
              change: { action },
            });
          }

          return updateAiChatThreadInboxState({ ...target, action });
        },
      });
    } finally {
      setIsPending(false);
    }
  };

  return { executeAiChatThreadStatusAction, isPending };
};

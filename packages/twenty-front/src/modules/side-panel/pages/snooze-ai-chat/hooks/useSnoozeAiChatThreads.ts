import { useStore } from 'jotai';

import { useRunInboxThreadAction } from '@/ai-chat/threads/hooks/useRunInboxThreadAction';
import { useUpdateAiChatThreadInboxState } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadInboxState';
import { useSnoozeInboxThreadsInChannel } from '@/inbox/hooks/useSnoozeInboxThreadsInChannel';
import { inboxThreadSelectionComponentState } from '@/side-panel/states/inboxThreadSelectionComponentState';
import { isSnoozeInboxForChannelComponentState } from '@/side-panel/states/isSnoozeInboxForChannelComponentState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { AgentChatInboxAction } from '~/generated-metadata/graphql';

export const useSnoozeAiChatThreads = () => {
  const store = useStore();
  const inboxThreadSelectionState = useAtomComponentStateCallbackState(
    inboxThreadSelectionComponentState,
  );
  const isSnoozeInboxForChannelState = useAtomComponentStateCallbackState(
    isSnoozeInboxForChannelComponentState,
  );
  const { runInboxThreadAction } = useRunInboxThreadAction();
  const { updateAiChatThreadInboxState } = useUpdateAiChatThreadInboxState();
  const { snoozeInboxThreadsInChannel } = useSnoozeInboxThreadsInChannel();

  const snoozeAiChatThreads = ({ snoozedUntil }: { snoozedUntil: Date }) => {
    const isSnoozeInboxForChannel = store.get(isSnoozeInboxForChannelState);

    return runInboxThreadAction({
      selection: store.get(inboxThreadSelectionState),
      execute: (target) => {
        if (isSnoozeInboxForChannel) {
          return snoozeInboxThreadsInChannel({ ...target, snoozedUntil });
        }

        return updateAiChatThreadInboxState({
          ...target,
          action: AgentChatInboxAction.SNOOZE,
          snoozedUntil,
        });
      },
    });
  };

  return { snoozeAiChatThreads };
};

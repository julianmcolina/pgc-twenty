import { useStore } from 'jotai';
import { type RecordGqlOperationFilter } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { aiChatThreadObjectMetadataItemSelector } from '@/ai-chat/threads/states/selectors/aiChatThreadObjectMetadataItemSelector';
import { type InboxThreadSelection } from '@/ai-chat/threads/types/InboxThreadSelection';
import { DEFAULT_MUTATION_BATCH_SIZE } from '@/object-record/constants/DefaultMutationBatchSize';
import { useRefetchAggregateQueries } from '@/object-record/hooks/useRefetchAggregateQueries';
import { useRefetchFindManyRecords } from '@/object-record/hooks/useRefetchFindManyRecords';
import { PLACEHOLDER_RECORD_INDEX_ID } from '@/object-record/record-index/constants/PlaceholderRecordIndexId';
import { useResetRecordSelection } from '@/object-record/record-selection/hooks/useResetRecordSelection';
import { selectedRecordIdsComponentSelector } from '@/object-record/record-selection/states/selectors/selectedRecordIdsComponentSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { arrayToChunks } from '~/utils/array/arrayToChunks';
import { logError } from '~/utils/logError';

type InboxThreadAction = (target: {
  threadIds: string[];
  filter?: RecordGqlOperationFilter;
}) => Promise<void>;

export const useRunInboxThreadAction = () => {
  const store = useStore();
  const aiChatThreadObjectMetadataItem = useAtomStateValue(
    aiChatThreadObjectMetadataItemSelector,
  );
  const { resetRecordSelectionForInstance } = useResetRecordSelection(
    PLACEHOLDER_RECORD_INDEX_ID,
  );
  const { refetchFindManyRecords } = useRefetchFindManyRecords({
    objectMetadataNamePlural: aiChatThreadObjectMetadataItem?.namePlural ?? '',
  });
  const { refetchAggregateQueries } = useRefetchAggregateQueries();

  const runInboxThreadAction = async ({
    selection,
    execute,
  }: {
    selection: InboxThreadSelection;
    execute: InboxThreadAction;
  }) => {
    if ('threadIds' in selection) {
      for (const threadIds of arrayToChunks(
        selection.threadIds,
        DEFAULT_MUTATION_BATCH_SIZE,
      )) {
        await execute({ threadIds });
      }
      return;
    }

    const currentSelectedIds = store.get(
      selectedRecordIdsComponentSelector.selectorFamily({
        instanceId: selection.recordIndexId,
      }),
    );

    if (currentSelectedIds === selection.loadedThreadIds) {
      resetRecordSelectionForInstance(selection.recordIndexId);
    }

    await execute({
      filter: selection.filter,
      threadIds: selection.loadedThreadIds,
    });

    if (isDefined(aiChatThreadObjectMetadataItem)) {
      await Promise.all([
        refetchFindManyRecords(),
        refetchAggregateQueries({
          objectMetadataNamePlural: aiChatThreadObjectMetadataItem.namePlural,
        }),
      ]).catch(logError);
    }
  };

  return { runInboxThreadAction };
};

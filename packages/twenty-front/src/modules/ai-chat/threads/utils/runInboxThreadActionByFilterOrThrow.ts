import { t } from '@lingui/core/macro';
import { CustomError, isDefined } from 'twenty-shared/utils';

type InboxThreadBatch = {
  nextCursor: string | null;
  skippedCount: number;
};

export const runInboxThreadActionByFilterOrThrow = async (
  executeBatch: (after: string | undefined) => Promise<{
    data?: { batch: InboxThreadBatch } | null;
  }>,
) => {
  let after: string | undefined;
  let skippedCount = 0;

  do {
    const { data } = await executeBatch(after);

    if (!isDefined(data?.batch) || data.batch.nextCursor === after) {
      throw new CustomError(
        t`Could not finish updating the selected threads.`,
        'INVALID_INBOX_THREAD_BATCH',
      );
    }

    skippedCount += data.batch.skippedCount;
    after = data.batch.nextCursor ?? undefined;
  } while (isDefined(after));

  return skippedCount;
};

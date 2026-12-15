import { isDefined } from 'twenty-sdk/utils';

import { type JsonRecord } from 'src/logic-functions/utils/is-json-record.util';
import { readString } from 'src/logic-functions/utils/read-allo-string.util';

export const readDate = ({
  data,
  key,
  callId,
}: {
  data: JsonRecord;
  key: string;
  callId: string;
}): string | null => {
  const value = readString({ data, key });

  if (!isDefined(value) || !Number.isNaN(Date.parse(value))) {
    return value;
  }

  console.warn(
    `Allo call ${callId} sent ${key} "${value}", which is not a date`,
  );

  return null;
};

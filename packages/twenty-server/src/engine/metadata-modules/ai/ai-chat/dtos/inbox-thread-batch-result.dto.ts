import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType('AgentChatThreadBatchResult')
export class InboxThreadBatchResultDTO {
  @Field(() => String, { nullable: true })
  nextCursor: string | null;

  @Field(() => Int)
  skippedCount: number;
}

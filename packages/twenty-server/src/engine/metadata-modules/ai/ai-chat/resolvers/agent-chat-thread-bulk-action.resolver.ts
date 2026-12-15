import { UseFilters, UseGuards, UseInterceptors } from '@nestjs/common';
import { Args, Mutation } from '@nestjs/graphql';

import GraphQLJSON from 'graphql-type-json';
import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { type ObjectRecordFilter } from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { AuthContext } from 'src/engine/decorators/auth/auth-context.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { AgentChatThreadBatchResultDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/agent-chat-thread-batch-result.dto';
import { AgentChatInboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/agent-chat-inbox-action.enum';
import { AgentChatThreadFilterService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-filter.service';
import { AgentChatThreadTriageService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-triage.service';
import { AgentChatThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread.service';
import { assertValidAgentChatSnoozeTimeOrThrow } from 'src/engine/metadata-modules/ai/ai-chat/utils/assert-valid-agent-chat-snooze-time-or-throw.util';
import { AiGraphqlApiExceptionInterceptor } from 'src/engine/metadata-modules/ai/interceptors/ai-graphql-api-exception.interceptor';

@UseGuards(
  AccessPolicyGuard({
    authPrincipals: {
      userSession: {
        standard: true,
        impersonated: true,
        playground: true,
        workspaceAgnostic: false,
      },
      apiKey: false,
      oauthClient: { withUser: true, withoutUser: false },
      application: { withUser: true, withoutUser: false },
    },
    requiredFeatureFlags: [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED],
    requiredPermissionFlags: [PermissionFlagType.AI],
  }),
)
@UseInterceptors(AiGraphqlApiExceptionInterceptor)
@UseFilters(AuthGraphqlApiExceptionFilter)
@MetadataResolver()
export class AgentChatThreadBulkActionResolver {
  constructor(
    private readonly threadFilterService: AgentChatThreadFilterService,
    private readonly triageService: AgentChatThreadTriageService,
    private readonly threadService: AgentChatThreadService,
  ) {}

  @Mutation(() => AgentChatThreadBatchResultDTO)
  async updateAgentChatThreadInboxStateByFilter(
    @Args('filter', { type: () => GraphQLJSON })
    filter: Partial<ObjectRecordFilter>,
    @Args('after', { type: () => String, nullable: true })
    after: string | null,
    @Args('action', { type: () => AgentChatInboxAction })
    action: AgentChatInboxAction,
    @Args('isInChannel', { type: () => Boolean }) isInChannel: boolean,
    @Args('snoozedUntil', { type: () => Date, nullable: true })
    snoozedUntil: Date | null,
    @AuthContext() authContext: UserWorkspaceAuthContext,
  ): Promise<AgentChatThreadBatchResultDTO> {
    assertValidAgentChatSnoozeTimeOrThrow({ action, snoozedUntil });

    const { threadIds, nextCursor } = await this.threadFilterService.findBatch({
      authContext,
      filter,
      after,
    });
    const result = { nextCursor, skippedCount: 0 };

    if (!isNonEmptyArray(threadIds)) {
      return result;
    }

    if (isInChannel) {
      await this.triageService.applyToChannelCopies({
        authContext,
        threadIds,
        action,
        snoozedUntil,
      });

      return result;
    }

    const participants = await this.triageService.updateInboxState({
      workspaceId: authContext.workspace.id,
      workspaceMemberId: authContext.workspaceMemberId,
      threadIds,
      action,
      snoozedUntil: snoozedUntil ?? null,
    });

    return { nextCursor, skippedCount: threadIds.length - participants.length };
  }

  @Mutation(() => AgentChatThreadBatchResultDTO)
  async assignAgentChatThreadsByFilter(
    @Args('filter', { type: () => GraphQLJSON })
    filter: Partial<ObjectRecordFilter>,
    @Args('after', { type: () => String, nullable: true })
    after: string | null,
    @Args('assigneeWorkspaceMemberId', {
      type: () => UUIDScalarType,
      nullable: true,
    })
    assigneeWorkspaceMemberId: string | null,
    @AuthContext() authContext: UserWorkspaceAuthContext,
  ): Promise<AgentChatThreadBatchResultDTO> {
    const { threadIds, nextCursor } = await this.threadFilterService.findBatch({
      authContext,
      filter,
      after,
    });
    const skippedCount = await this.threadService.assignBatch({
      workspaceId: authContext.workspace.id,
      workspaceMemberId: authContext.workspaceMemberId,
      threadIds,
      assigneeWorkspaceMemberId: assigneeWorkspaceMemberId ?? null,
    });

    return { nextCursor, skippedCount };
  }
}

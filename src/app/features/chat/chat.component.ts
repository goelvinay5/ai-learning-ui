
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChatStreamingService } from '../../core/services/chat-streaming.service';
import { HumanApprovalChatResponse } from '../../core/models/human-approval-chat-response';
import { ApprovalRequestResponse } from '../../core/models/approval-request-response';

@Component({
    selector: 'app-chat',
    standalone: true,
    imports: [FormsModule],
    templateUrl: './chat.component.html',
    styleUrl: './chat.component.scss'
})
export class ChatComponent {

    protected readonly chatService = inject(ChatStreamingService);

    readonly message = signal('');

    readonly approvalResponse = signal<HumanApprovalChatResponse | null>(null);
    readonly isRequestingApproval = signal(false);
    readonly approvalError = signal<string | null>(null);
    readonly isUpdatingApproval = signal(false);
    readonly approvalActionError = signal<string | null>(null);
    readonly isExecutingApproval = signal(false);
    readonly executionError = signal<string | null>(null);
    readonly executionResponse = signal<ApprovalRequestResponse | null>(null);

    async sendMessage(): Promise<void> {

        const message = this.message().trim();

        if (!message) {
            return;
        }

        await this.chatService.sendMessage(message);
    }

    async requestHumanApproval(): Promise<void> {

        const message = this.message().trim();

        if (!message || this.isRequestingApproval()) {
            return;
        }

        this.approvalResponse.set(null);
        this.approvalError.set(null);
        this.isRequestingApproval.set(true);

        try {
            const response = await this.chatService.sendHumanApprovalMessage(message);

            this.approvalResponse.set(response);
        }
        catch (error) {
            this.approvalError.set(
                error instanceof Error ? error.message : 'Unable to process approval request.'
            );
        }
        finally {
            this.isRequestingApproval.set(false);
        }
    }

    async approveRequest(): Promise<void> {
        const approval = this.approvalResponse();

        if (!approval?.approvalId || this.isUpdatingApproval()) {
            return;
        }

        this.isUpdatingApproval.set(true);
        this.approvalActionError.set(null);

        try {
            await this.chatService.approveRequest(approval.approvalId);

            this.approvalResponse.update(current =>
                current
                    ? { ...current, status: 'Approved' }
                    : null
            );
        }
        catch (error) {
            this.approvalActionError.set(
                error instanceof Error ? error.message : 'Unable to approve request.'
            );
        }
        finally {
            this.isUpdatingApproval.set(false);
        }
    }

    async rejectRequest(): Promise<void> {
        const approval = this.approvalResponse();

        if (!approval?.approvalId || this.isUpdatingApproval()) {
            return;
        }

        this.isUpdatingApproval.set(true);
        this.approvalActionError.set(null);

        try {
            await this.chatService.rejectRequest(approval.approvalId);

            this.approvalResponse.update(current =>
                current
                    ? { ...current, status: 'Rejected' }
                    : null
            );
        }
        catch (error) {
            this.approvalActionError.set(
                error instanceof Error ? error.message : 'Unable to reject request.'
            );
        }
        finally {
            this.isUpdatingApproval.set(false);
        }
    }

    async executeRequest(): Promise<void> {
        const approval = this.approvalResponse();

        if (
            !approval?.approvalId ||
            approval.status !== 'Approved' ||
            this.isExecutingApproval()
        ) {
            return;
        }

        this.isExecutingApproval.set(true);
        this.executionError.set(null);
        this.executionResponse.set(null);

        try {
            const result = await this.chatService.executeRequest(
                approval.approvalId
            );

            this.executionResponse.set(result);

            this.approvalResponse.update(current =>
                current
                    ? { ...current, status: result.status }
                    : null
            );
        }
        catch (error) {
            this.executionError.set(
                error instanceof Error
                    ? error.message
                    : 'Unable to execute the approved request.'
            );
        }
        finally {
            this.isExecutingApproval.set(false);
        }
    }


}

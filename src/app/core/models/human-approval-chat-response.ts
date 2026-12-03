export interface HumanApprovalChatResponse {
    message: string;
    approvalId: string | null;
    requiresApproval: boolean;
    status: string | null;
}
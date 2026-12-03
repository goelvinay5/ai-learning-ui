
export interface ApprovalRequestResponse {
    id: string;
    toolName: string;
    description: string;
    status: string;
    requestedBy: string;
    decidedBy: string | null;
    createdAtUtc: string;
    decidedAtUtc: string | null;
    executedAtUtc: string | null;
    resultJson: string | null;
    failureReason: string | null;
}

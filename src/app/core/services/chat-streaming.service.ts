
import { Injectable, signal } from '@angular/core';

@Injectable({
    providedIn: 'root'
})
export class ChatStreamingService {

    private readonly apiUrl = 'https://localhost:7165/api/chat/stream';

    readonly response = signal('');
    readonly isStreaming = signal(false);
    readonly error = signal<string | null>(null);

    private abortController?: AbortController;

    async sendMessage(message: string): Promise<void> {

        if (!message.trim() || this.isStreaming()) {
            return;
        }

        this.response.set('');
        this.error.set(null);
        this.isStreaming.set(true);

        this.abortController = new AbortController();

        try {

            const result = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'text/event-stream'
                },
                body: JSON.stringify({ message }),
                signal: this.abortController.signal
            });

            if (!result.ok || !result.body) {
                throw new Error(`HTTP error: ${result.status}`);
            }

            const reader = result.body.getReader();
            const decoder = new TextDecoder();

            let buffer = '';

            while (true) {

                const { value, done } = await reader.read();

                if (done) {
                    buffer += decoder.decode();
                    break;
                }

                buffer += decoder.decode(value, { stream: true });

                const events = buffer.split(/\r\n\r\n|\n\n|\r\r/);

                // Keep the incomplete event for the next network chunk.
                buffer = events.pop() ?? '';

                for (const eventBlock of events) {

                    const event = eventBlock.match(/^event:\s*(.+)$/m)?.[1];
                    const data = [...eventBlock.matchAll(/^data:\s?(.*)$/gm)]
                        .map(match => match[1])
                        .join('\n');

                    if (event === 'done' || data.trim() === '[DONE]') {
                        return;
                    }

                    if (event === 'error') {
                        throw new Error(data);
                    }

                    if (data) {
                        this.response.update(current => current + data);
                    }
                }
            }

            // Process any remaining data when the stream closes.
            if (buffer.trim()) {
                const data = [...buffer.matchAll(/^data:\s?(.*)$/gm)]
                    .map(match => match[1])
                    .join('\n');

                if (data) {
                    this.response.update(current => current + data);
                }
            }

        } catch (error) {

            if (!this.abortController?.signal.aborted) {
                this.error.set(
                    error instanceof Error ? error.message : 'Something went wrong.'
                );
            }

        } finally {

            this.isStreaming.set(false);
            this.abortController = undefined;
        }
    }

    stopStreaming(): void {
        this.abortController?.abort();
    }
}


import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ChatStreamingService } from '../../core/services/chat-streaming.service';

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

    async sendMessage(): Promise<void> {

        const message = this.message().trim();

        if (!message) {
            return;
        }

        await this.chatService.sendMessage(message);
    }
}

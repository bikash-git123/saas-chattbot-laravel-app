(function () {
    // Capture the script path immediately.
    // referencing document.currentScript works in standard scripts.
    // In modules, this will be null, but we are targeting standard script usage primarily.
    const currentScript = document.currentScript;
    let basePath = '';

    if (currentScript) {
        const src = currentScript.src;
        basePath = src.substring(0, src.lastIndexOf('/'));
    } else {
        // Fallback: assume the widget is in the same directory as the page or a standard public path
        // This is a worst-case fallback.
        basePath = '.';
    }

    class ChatbotWidget extends HTMLElement {
        constructor() {
            super();
            this.attachShadow({ mode: 'open' });
            this.isOpen = false;
            this.isTyping = false;
        }

        connectedCallback() {
            this.render();
            this.setupEventListeners();
        }

        render() {
            const cssPath = `${basePath}/widget.css`;

            this.shadowRoot.innerHTML = `
                <link rel="stylesheet" href="${cssPath}">
                
                <!-- Chat Window -->
                <div class="chat-window" id="chatWindow">
                    <div class="header">
                        <div class="header-icon">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c-5.5 0-10 3.5-10 8a8.9 8.9 0 0 0 5 6.9 13.7 13.7 0 0 1-2.9 3.5 1 1 0 0 0 .7 1.6c4.5 0 8.3-2.3 10.3-6a9 9 0 0 0 6.9-6c0-4.5-4.5-8-10-8z"></path></svg>
                        </div>
                        <div class="header-info">
                            <h2>Assistant</h2>
                            <p>We typically reply in a few minutes</p>
                        </div>
                    </div>
                    
                    <div class="messages" id="messagesContainer">
                        <div class="message bot">
                            Hello! 👋 How can I help you today?
                        </div>
                    </div>
                    
                    <div class="footer">
                        <div class="input-wrapper">
                            <input type="text" id="chatInput" placeholder="Type your message..." autocomplete="off">
                        </div>
                        <button class="send-btn" id="sendBtn">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
                        </button>
                    </div>
                </div>

                <!-- Launcher -->
                <button class="launcher" id="launcher">
                    <svg class="icon-open" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                    <svg class="icon-close" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
            `;
        }

        setupEventListeners() {
            const launcher = this.shadowRoot.getElementById('launcher');
            const chatWindow = this.shadowRoot.getElementById('chatWindow');
            const input = this.shadowRoot.getElementById('chatInput');
            const sendBtn = this.shadowRoot.getElementById('sendBtn');
            const messagesContainer = this.shadowRoot.getElementById('messagesContainer');

            launcher.addEventListener('click', () => {
                this.isOpen = !this.isOpen;
                if (this.isOpen) {
                    chatWindow.classList.add('open');
                    launcher.classList.add('open');
                    input.focus();
                } else {
                    chatWindow.classList.remove('open');
                    launcher.classList.remove('open');
                }
            });



            sendBtn.addEventListener('click', () => this.sendMessage());
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.sendMessage();
            });
        }

        addMessage(text, sender) {
            const container = this.shadowRoot.getElementById('messagesContainer');
            const messageDiv = document.createElement('div');
            messageDiv.classList.add('message', sender);
            messageDiv.textContent = text;
            container.appendChild(messageDiv);
            this.scrollToBottom();
        }

        showTypingIndicator() {
            if (this.isTyping) return;
            this.isTyping = true;
            const container = this.shadowRoot.getElementById('messagesContainer');
            const typingDiv = document.createElement('div');
            typingDiv.className = 'typing-indicator';
            typingDiv.id = 'typingIndicator';
            typingDiv.innerHTML = `
                <div class="dot"></div>
                <div class="dot"></div>
                <div class="dot"></div>
            `;
            container.appendChild(typingDiv);
            this.scrollToBottom();
        }

        removeTypingIndicator() {
            const indicator = this.shadowRoot.getElementById('typingIndicator');
            if (indicator) {
                indicator.remove();
            }
            this.isTyping = false;
        }

        scrollToBottom() {
            const container = this.shadowRoot.getElementById('messagesContainer');
            container.scrollTop = container.scrollHeight;
        }

        async sendMessage() {
            const input = this.shadowRoot.getElementById('chatInput');
            const text = input.value.trim();
            if (!text) return;

            // Add user message
            this.addMessage(text, 'user');
            input.value = '';

            // Show typing indicator
            this.showTypingIndicator();

            try {
                const response = await this.fetchBotResponse(text);
                this.removeTypingIndicator();
                this.addMessage(response, 'bot');
            } catch (error) {
                console.error('Chatbot Error:', error);
                this.removeTypingIndicator();
                this.addMessage("Sorry, I'm having trouble connecting right now.", 'bot');
            }
        }

        async fetchBotResponse(message) {
            // Priority:
            // 1. Configuration object (window.ChatbotConfig.apiUrl)
            // 2. Data attribute on the widget if implemented
            // 3. Default relative path for internal use

            let apiUrl = '/api/chat/send';
            let apiKey = '';

            if (window.ChatbotConfig) {
                if (window.ChatbotConfig.apiUrl) apiUrl = window.ChatbotConfig.apiUrl;
                if (window.ChatbotConfig.apiKey) apiKey = window.ChatbotConfig.apiKey;
            } else if (this.getAttribute('api-url')) {
                apiUrl = this.getAttribute('api-url');
            }

            // Allow apiKey attribute override on element
            if (this.getAttribute('api-key')) {
                apiKey = this.getAttribute('api-key');
            }

            try {
                const response = await fetch(apiUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        // CSRF token is only needed for same-origin requests usually, 
                        // but if we are same-origin, we try to include it.
                        'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                        'X-API-KEY': apiKey
                    },
                    body: JSON.stringify({ message: message })
                });

                if (response.status === 401 || response.status === 403) {
                    return "Authentication failed. Please check your API usage.";
                }

                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }

                const data = await response.json();
                return data.reply || data.message || "I didn't get a proper response.";
            } catch (error) {
                console.error("API Error:", error);
                throw error;
            }
        }


    }

    if (!customElements.get('chatbot-widget')) {
        customElements.define('chatbot-widget', ChatbotWidget);
    }

    // Auto-inject to body if not present
    if (!document.querySelector('chatbot-widget')) {
        const widget = document.createElement('chatbot-widget');
        document.body.appendChild(widget);
    }

})();

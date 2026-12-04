(() => {
    const widget = document.createElement('div');
    widget.className = 'pmb-chat-widget';
    widget.innerHTML = `
        <section class="pmb-chat-panel" id="pmbChatPanel" aria-label="Asisten Virtual PMB" aria-hidden="true" hidden>
            <div class="pmb-chat-header">
                <div class="pmb-chat-identity">
                    <span class="pmb-chat-avatar" aria-hidden="true">AI</span>
                    <div class="pmb-chat-heading">
                        <span class="pmb-chat-title">Asisten PMB</span>
                        <span class="pmb-chat-status">Siap membantu</span>
                    </div>
                </div>
                <button class="pmb-chat-close" id="pmbChatClose" type="button" aria-label="Tutup chat">&times;</button>
            </div>
            <div class="pmb-chat-messages" id="pmbChatMessages" role="log" aria-live="polite">
                <div class="pmb-chat-message pmb-chat-message--assistant">Assalamu'alaikum! Saya Asisten Virtual PMB Universitas Muhammadiyah Banten. Saya siap membantu pertanyaan tentang pendaftaran, program studi, jadwal, biaya, beasiswa, dan RPL.</div>
            </div>
            <form class="pmb-chat-form" id="pmbChatForm">
                <input class="pmb-chat-input" id="pmbChatInput" type="text" maxlength="2000" placeholder="Tanyakan seputar PMB..." aria-label="Tulis pertanyaanmu" autocomplete="off" required>
                <button class="pmb-chat-send" id="pmbChatSend" type="submit" aria-label="Kirim pesan">
                    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="M5 12h13M12 5l7 7-7 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                </button>
            </form>
        </section>
        <button class="pmb-chat-toggle" id="pmbChatToggle" type="button" aria-expanded="false" aria-controls="pmbChatPanel">
            <span aria-hidden="true">✦</span> Tanya Asisten PMB
        </button>
    `;
    document.body.appendChild(widget);

    const panel = widget.querySelector('#pmbChatPanel');
    const toggleButton = widget.querySelector('#pmbChatToggle');
    const closeButton = widget.querySelector('#pmbChatClose');
    const messages = widget.querySelector('#pmbChatMessages');
    const form = widget.querySelector('#pmbChatForm');
    const input = widget.querySelector('#pmbChatInput');
    const sendButton = widget.querySelector('#pmbChatSend');
    let history = [];

    function setOpen(isOpen) {
        panel.hidden = !isOpen;
        panel.setAttribute('aria-hidden', String(!isOpen));
        toggleButton.setAttribute('aria-expanded', String(isOpen));
        if (isOpen) input.focus();
    }

    function appendMessage(text, role) {
        const message = document.createElement('div');
        message.className = `pmb-chat-message pmb-chat-message--${role}`;
        message.textContent = text;
        messages.appendChild(message);
        messages.scrollTop = messages.scrollHeight;
    }

    function showLoading() {
        const loading = document.createElement('div');
        loading.className = 'pmb-chat-loading';
        loading.id = 'pmbChatLoading';
        loading.setAttribute('role', 'status');
        loading.setAttribute('aria-label', 'Asisten sedang mengetik');
        loading.innerHTML = 'Mengetik <span></span><span></span><span></span>';
        messages.appendChild(loading);
        messages.scrollTop = messages.scrollHeight;
        return loading;
    }

    toggleButton.addEventListener('click', () => setOpen(panel.hidden));
    closeButton.addEventListener('click', () => {
        setOpen(false);
        toggleButton.focus();
    });

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !panel.hidden) {
            setOpen(false);
            toggleButton.focus();
        }
    });

    const footerChatButton = document.getElementById('footerChatButton');
    if (footerChatButton) {
        footerChatButton.addEventListener('click', () => setOpen(true));
    }

    form.addEventListener('submit', async event => {
        event.preventDefault();
        const message = input.value.trim();
        if (!message || sendButton.disabled) return;

        appendMessage(message, 'user');
        input.value = '';
        sendButton.disabled = true;
        const loading = showLoading();

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message, history })
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Asisten tidak dapat menjawab saat ini.');
            }
            if (typeof data.reply !== 'string' || !data.reply.trim()) {
                throw new Error('Asisten mengirim jawaban yang tidak valid. Silakan coba lagi.');
            }

            appendMessage(data.reply, 'assistant');
            history = [
                ...history,
                { role: 'user', text: message },
                { role: 'model', text: data.reply }
            ].slice(-12);
        } catch (error) {
            appendMessage(error.message || 'Maaf, server sedang tidak terhubung.', 'assistant');
        } finally {
            loading.remove();
            sendButton.disabled = false;
            input.focus();
        }
    });
})();

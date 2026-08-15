import { useEffect, useMemo, useRef, useState } from 'react';

type ChatMessage = {
    id: number;
    sender: number;
    sender_name?: string;
    sender_email?: string;
    message: string;
    role: 'user' | 'admin';
    created_at: string;
};

const Chat = () => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [sending, setSending] = useState(false);
    const chatEndRef = useRef<HTMLDivElement | null>(null);

    const user = useMemo(() => {
        const raw = localStorage.getItem('user');
        if (!raw) return null;
        try {
            return JSON.parse(raw);
        } catch {
            return null;
        }
    }, []);

    const loadMessages = async () => {
        if (!user) return;
        try {
            const response = await fetch(`http://localhost:8000/api/dashboard/chat/${user.id}/messages/`);
            if (!response.ok) return;
            const data = await response.json();
            setMessages(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error('Failed to load chat messages:', error);
        }
    };

    const sendMessage = async (messageText: string, role: 'user' | 'admin' = 'user') => {
        if (!user || !messageText.trim()) return;

        setSending(true);

        try {
            const response = await fetch('http://localhost:8000/api/dashboard/chat/send/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sender_id: user.id,
                    user_id: user.id,
                    message: messageText.trim(),
                    role,
                }),
            });

            if (!response.ok) {
                const result = await response.json().catch(() => ({}));
                throw new Error(result.detail || 'Could not send message.');
            }

            setInput('');
            await loadMessages();
        } catch (error) {
            console.error(error);
        } finally {
            setSending(false);
        }
    };

    useEffect(() => {
        if (!user) return;
        loadMessages();

        const interval = setInterval(() => {
            loadMessages();
        }, 4000);

        return () => clearInterval(interval);
    }, [user]);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    useEffect(() => {
        if (!user) return;

        const greeted = sessionStorage.getItem(`chat-greeting-${user.id}`);
        if (!greeted) {
            const greeting = 'Hi, how can I help?';
            sessionStorage.setItem(`chat-greeting-${user.id}`, 'sent');
            sendMessage(greeting, 'admin');
        }
    }, [user]);

    if (!user) {
        return (
            <div className="page-content d-flex align-items-center justify-content-center text-light">
                Please log in to access support chat.
            </div>
        );
    }

    return (
        <div className="page-content d-flex flex-column" style={{ height: 'calc(100vh - 144px)', overflow: 'hidden' }}>
            <div className="d-flex justify-content-between align-items-center mb-3 pb-3 border-bottom border-secondary">
                <div>
                    <h5 className="page-title mb-1 fw-bold">Support Chat</h5>
                    <small className="text-secondary">{user?.email}</small>
                </div>
            </div>

            <div className="flex-grow-1 overflow-auto d-flex flex-column gap-2 mb-3 pb-2" style={{ scrollBehavior: 'smooth', padding: '10px 0' }}>
                {messages.map((message) => {
                    const isUser = message.role === 'user' || message.sender === user.id;

                    return (
                        <div key={message.id} className={`d-flex w-100 ${isUser ? 'justify-content-end' : 'justify-content-start'}`} style={{ paddingRight: isUser ? '15px' : '0', paddingLeft: isUser ? '0' : '15px' }}>
                            <div
                                style={{
                                    maxWidth: '70%',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: isUser ? 'flex-end' : 'flex-start',
                                }}
                            >
                                {!isUser && (
                                    <small className="d-block mb-1 text-secondary" style={{ fontSize: '12px', paddingLeft: '8px' }}>
                                        {message.sender_name || 'Support'}
                                    </small>
                                )}
                                <div
                                    style={{
                                        backgroundColor: isUser ? '#00ff73' : '#333',
                                        color: isUser ? '#000' : '#fff',
                                        padding: '10px 14px',
                                        borderRadius: '18px',
                                        position: 'relative',
                                        wordWrap: 'break-word',
                                        wordBreak: 'break-word',
                                        boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                                        fontSize: '14px',
                                        lineHeight: '1.4',
                                    }}
                                >
                                    {message.message}
                                    {/* Call out pointer */}
                                    <div
                                        style={{
                                            position: 'absolute',
                                            width: '0',
                                            height: '0',
                                            borderStyle: 'solid',
                                            bottom: '-8px',
                                            ...(isUser
                                                ? {
                                                    right: '12px',
                                                    borderWidth: '8px 8px 0 0',
                                                    borderColor: '#00ff73 transparent transparent transparent',
                                                  }
                                                : {
                                                    left: '12px',
                                                    borderWidth: '8px 0 0 8px',
                                                    borderColor: '#333 transparent transparent transparent',
                                                  }
                                            ),
                                        }}
                                    />
                                </div>
                                {isUser && (
                                    <small className="d-block mt-1 text-secondary" style={{ fontSize: '12px', paddingRight: '8px' }}>
                                        You
                                    </small>
                                )}
                            </div>
                        </div>
                    );
                })}
                <div ref={chatEndRef} />
                <div ref={chatEndRef} />
            </div>

            <div className="mt-auto pt-3 border-top border-secondary d-flex gap-2">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && !sending) {
                            sendMessage(input);
                        }
                    }}
                    className="form-control auth-input bg-dark text-light flex-grow-1"
                    placeholder="Type a message..."
                    style={{ borderRadius: '20px', border: '1px solid #333' }}
                />
                <button
                    className="btn btn-primary-green rounded-circle d-flex justify-content-center align-items-center"
                    style={{ width: '40px', height: '40px' }}
                    disabled={sending || !input.trim()}
                    onClick={() => sendMessage(input)}
                >
                    <span>➤</span>
                </button>
            </div>
        </div>
    );
};

export default Chat;

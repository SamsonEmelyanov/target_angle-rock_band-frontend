import React, { useState, useRef, useEffect } from 'react';
import {API_BASE_URL} from "../components/constants";

export function AiChatWidget({ onExecuteUiCommand, authToken }) {
    const [isOpen, setIsOpen] = useState(false);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [messages, setMessages] = useState([
        {
            id: 'welcome',
            sender: 'bot',
            text: 'Привет! Я AI-помощник. Могу ответить на вопросы по данным или открыть нужный раздел.',
        },
    ]);

    const messagesEndRef = useRef(null);

    // Автоскролл вниз при появлении нового сообщения
    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, isOpen]);

    const sendMessage = async (e) => {
        e.preventDefault();
        const trimmed = input.trim();
        if (!trimmed || isLoading) return;

        const userMsg = {
            id: Date.now().toString(),
            sender: 'user',
            text: trimmed,
        };

        setMessages((prev) => [...prev, userMsg]);
        setInput('');
        setIsLoading(true);

        try {
            const headers = {
                'Content-Type': 'application/json',
            };
            if (authToken) {
                headers['Authorization'] = `Bearer ${authToken}`;
            }

            const response = await fetch(API_BASE_URL + '/ask-ai', {
                method: 'POST',
                headers,
                body: JSON.stringify({ prompt: trimmed }),
            });

            // Проверяем статус до response.json()
            if (!response.ok) {
                const err = new Error(`Ошибка сервера: ${response.status}`);
                err.status = response.status; // сохраняем HTTP-код в объект ошибки
                throw err;
            }

            const data = await response.json();

            let commandLabel;
            if (data.uiCommand && data.uiCommand.action !== 'NONE') {
                commandLabel = `Действие: ${data.uiCommand.action} (${data.uiCommand.target || ''})`;
                if (onExecuteUiCommand) {
                    onExecuteUiCommand(data.uiCommand);
                }
            }

            setMessages((prev) => [
                ...prev,
                {
                    id: (Date.now() + 1).toString(),
                    sender: 'bot',
                    text: data.replyText || 'Готово.',
                    commandExecuted: commandLabel,
                },
            ]);
        } catch (error) {
            // Определяем текст сообщения в зависимости от типа ошибки
            let errorText = 'Не удалось получить ответ от сервера. Проверьте соединение.';

            if (error.status === 401 || error.status === 403) {
                errorText = 'Ошибка авторизации. Пожалуйста, войдите в систему или обновите сессию.';
            } else if (error.status) {
                errorText = `Ошибка сервера (${error.status}). Попробуйте повторить запрос позже.`;
            }

            setMessages((prev) => [
                ...prev,
                {
                    id: (Date.now() + 1).toString(),
                    sender: 'bot',
                    text: errorText,
                },
            ]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div style={styles.wrapper}>
            {isOpen ? (
                <div style={styles.chatWindow}>
                    {/* Шапка чата */}
                    <div style={styles.header}>
                        <span style={{ fontWeight: 600 }}>AI Ассистент</span>
                        <button onClick={() => setIsOpen(false)} style={styles.closeBtn}>
                            ✕
                        </button>
                    </div>

                    {/* Список сообщений */}
                    <div style={styles.messagesArea}>
                        {messages.map((msg) => (
                            <div
                                key={msg.id}
                                style={{
                                    ...styles.messageBubble,
                                    alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                                    backgroundColor: msg.sender === 'user' ? '#2563eb' : '#f1f5f9',
                                    color: msg.sender === 'user' ? '#ffffff' : '#0f172a',
                                }}
                            >
                                <div>{msg.text}</div>
                                {msg.commandExecuted && (
                                    <div style={styles.commandBadge}>⚡ {msg.commandExecuted}</div>
                                )}
                            </div>
                        ))}
                        {isLoading && (
                            <div style={{ ...styles.messageBubble, backgroundColor: '#f1f5f9', color: '#64748b' }}>
                                Думаю...
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Поле ввода */}
                    <form onSubmit={sendMessage} style={styles.inputForm}>
                        <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="Напишите запрос..."
                            style={styles.input}
                            disabled={isLoading}
                        />
                        <button type="submit" disabled={isLoading || !input.trim()} style={styles.sendBtn}>
                            ➤
                        </button>
                    </form>
                </div>
            ) : (
                <button onClick={() => setIsOpen(true)} style={styles.floatingBtn}>
                    💬 Чат с ИИ
                </button>
            )}
        </div>
    );
}

const styles = {
    wrapper: {
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        zIndex: 9999,
        fontFamily: 'system-ui, -apple-system, sans-serif',
    },
    floatingBtn: {
        backgroundColor: '#2563eb',
        color: '#fff',
        border: 'none',
        borderRadius: '999px',
        padding: '14px 22px',
        fontSize: '15px',
        fontWeight: 600,
        cursor: 'pointer',
        boxShadow: '0 4px 14px rgba(37, 99, 235, 0.4)',
    },
    chatWindow: {
        width: '360px',
        height: '500px',
        backgroundColor: '#fff',
        borderRadius: '16px',
        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.15)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        border: '1px solid #e2e8f0',
    },
    header: {
        backgroundColor: '#2563eb',
        color: '#fff',
        padding: '14px 16px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    closeBtn: {
        background: 'transparent',
        border: 'none',
        color: '#fff',
        fontSize: '18px',
        cursor: 'pointer',
    },
    messagesArea: {
        flex: 1,
        padding: '16px',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
    },
    messageBubble: {
        maxWidth: '82%',
        padding: '10px 14px',
        borderRadius: '12px',
        fontSize: '14px',
        lineHeight: '1.4',
        wordBreak: 'break-word',
    },
    commandBadge: {
        marginTop: '6px',
        fontSize: '11px',
        backgroundColor: 'rgba(37, 99, 235, 0.12)',
        color: '#1d4ed8',
        padding: '3px 8px',
        borderRadius: '6px',
        fontWeight: 600,
    },
    inputForm: {
        display: 'flex',
        borderTop: '1px solid #e2e8f0',
        padding: '10px',
        gap: '8px',
    },
    input: {
        flex: 1,
        border: '1px solid #cbd5e1',
        borderRadius: '8px',
        padding: '8px 12px',
        fontSize: '14px',
        outline: 'none',
    },
    sendBtn: {
        backgroundColor: '#2563eb',
        color: '#fff',
        border: 'none',
        borderRadius: '8px',
        padding: '0 14px',
        cursor: 'pointer',
        fontSize: '16px',
    },
};

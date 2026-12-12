"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import styles from "./page.module.css";

interface Chat {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

interface ChatDetails extends Chat {
  messages: Message[];
  documents: Array<{ id: string; filename: string }>;
}

const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
};

export default function ChatPage() {
  const router = useRouter();
  const [chats, setChats] = useState<Chat[]>([]);
  const [currentChat, setCurrentChat] = useState<ChatDetails | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editingChatId, setEditingChatId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [deletingChatId, setDeletingChatId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const loadChats = useCallback(async () => {
    try {
      const response = await fetch("/api/chats", {
        headers: getAuthHeaders(),
      });

      if (response.status === 401) {
        router.push("/");
        return;
      }

      const data = await response.json();
      setChats(data);
    } catch (error) {
      console.error("Error loading chats:", error);
    }
  }, [router]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/");
      return;
    }

    loadChats();
  }, [router, loadChats]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentChat?.messages]);

  const loadChat = async (chatId: string) => {
    try {
      const response = await fetch(`/api/chats/${chatId}`, {
        headers: getAuthHeaders(),
      });

      if (response.status === 401) {
        router.push("/");
        return;
      }

      const data = await response.json();
      setCurrentChat(data);
    } catch (error) {
      console.error("Error loading chat:", error);
    }
  };

  const createChat = async () => {
    try {
      const response = await fetch("/api/chats", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({}),
      });

      if (response.status === 401) {
        router.push("/");
        return;
      }

      const newChat = await response.json();
      setChats([newChat, ...chats]);
      await loadChat(newChat.id);
    } catch (error) {
      console.error("Error creating chat:", error);
    }
  };

  const sendMessage = async () => {
    if (!message.trim() || !currentChat || loading) return;

    const userMessage = message;
    setMessage("");
    setLoading(true);

    const tempUserMessage: Message = {
      id: "temp-" + Date.now(),
      role: "user",
      content: userMessage,
      createdAt: new Date().toISOString(),
    };

    setCurrentChat({
      ...currentChat,
      messages: [...currentChat.messages, tempUserMessage],
    });

    try {
      const response = await fetch(`/api/chats/${currentChat.id}/messages`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ content: userMessage }),
      });

      if (response.status === 401) {
        router.push("/");
        return;
      }

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }

      await loadChat(currentChat.id);
    } catch (error) {
      console.error("Error sending message:", error);
      alert("Помилка відправки повідомлення");
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentChat) return;

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const token = localStorage.getItem("token");
      const response = await fetch(`/api/chats/${currentChat.id}/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (response.status === 401) {
        router.push("/");
        return;
      }

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Помилка завантаження");
      }

      await loadChat(currentChat.id);
      alert("Файл успішно завантажено та оброблено!");
    } catch (error: any) {
      console.error("Error uploading file:", error);
      alert(error.message || "Помилка завантаження файлу");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleEditChat = (chat: Chat, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingChatId(chat.id);
    setEditingTitle(chat.title);
  };

  const handleSaveEdit = async (chatId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();

    if (!editingTitle.trim()) {
      alert("Назва не може бути порожньою");
      return;
    }

    try {
      const response = await fetch(`/api/chats/${chatId}`, {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: JSON.stringify({ title: editingTitle.trim() }),
      });

      if (response.status === 401) {
        router.push("/");
        return;
      }

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Помилка оновлення");
      }

      const updatedChat = await response.json();

      // Update the chat list
      setChats(chats.map((chat) => (chat.id === chatId ? updatedChat : chat)));

      // Update the open chat if it is the one being renamed
      if (currentChat?.id === chatId) {
        setCurrentChat({ ...currentChat, title: updatedChat.title });
      }

      setEditingChatId(null);
      setEditingTitle("");
    } catch (error: any) {
      console.error("Error updating chat:", error);
      alert(error.message || "Помилка оновлення назви чату");
    }
  };

  const handleCancelEdit = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingChatId(null);
    setEditingTitle("");
  };

  const handleDeleteClick = (chat: Chat, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletingChatId(chat.id);
  };

  const handleConfirmDelete = async () => {
    if (!deletingChatId) return;

    try {
      const response = await fetch(`/api/chats/${deletingChatId}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      if (response.status === 401) {
        router.push("/");
        return;
      }

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Помилка видалення");
      }

      // Remove the chat from the list
      setChats(chats.filter((chat) => chat.id !== deletingChatId));

      // Clear the view if the open chat was deleted
      if (currentChat?.id === deletingChatId) {
        setCurrentChat(null);
      }

      setDeletingChatId(null);
    } catch (error: any) {
      console.error("Error deleting chat:", error);
      alert(error.message || "Помилка видалення чату");
    }
  };

  const handleCancelDelete = () => {
    setDeletingChatId(null);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/");
  };

  return (
    <div className={styles.container}>
      <aside className={styles.sidebar}>
        <div className={styles.sidebarHeader}>
          <h2>Мої чати</h2>
          <button onClick={createChat} className={styles.newChatButton}>
            + Новий чат
          </button>
        </div>

        <div className={styles.chatList}>
          {chats.map((chat) => (
            <div
              key={chat.id}
              className={`${styles.chatItemWrapper} ${
                currentChat?.id === chat.id ? styles.active : ""
              }`}
            >
              {editingChatId === chat.id ? (
                <div className={styles.chatItemEdit}>
                  <input
                    type="text"
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleSaveEdit(chat.id);
                      } else if (e.key === "Escape") {
                        handleCancelEdit();
                      }
                    }}
                    className={styles.editInput}
                    autoFocus
                    onClick={(e) => e.stopPropagation()}
                  />
                  <div className={styles.editButtons}>
                    <button
                      onClick={(e) => handleSaveEdit(chat.id, e)}
                      className={styles.saveButton}
                      title="Зберегти"
                    >
                      ✓
                    </button>
                    <button
                      onClick={(e) => handleCancelEdit(e)}
                      className={styles.cancelButton}
                      title="Скасувати"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <button
                    onClick={() => loadChat(chat.id)}
                    className={styles.chatItem}
                  >
                    <div className={styles.chatTitle}>{chat.title}</div>
                    <div className={styles.chatDate}>
                      {new Date(chat.updatedAt).toLocaleDateString("uk-UA")}
                    </div>
                  </button>
                  <div className={styles.chatActions}>
                    <button
                      onClick={(e) => handleEditChat(chat, e)}
                      className={styles.editButton}
                      title="Редагувати назву"
                    >
                      ✏️
                    </button>
                    <button
                      onClick={(e) => handleDeleteClick(chat, e)}
                      className={styles.deleteButton}
                      title="Видалити чат"
                    >
                      🗑️
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>

        <div className={styles.sidebarFooter}>
          <button onClick={handleLogout} className={styles.logoutButton}>
            Вийти
          </button>
        </div>
      </aside>

      <main className={styles.main}>
        {currentChat ? (
          <>
            <div className={styles.chatHeader}>
              {editingChatId === currentChat.id ? (
                <div className={styles.headerEdit}>
                  <input
                    type="text"
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleSaveEdit(currentChat.id);
                      } else if (e.key === "Escape") {
                        handleCancelEdit();
                      }
                    }}
                    className={styles.headerEditInput}
                    autoFocus
                  />
                  <button
                    onClick={() => handleSaveEdit(currentChat.id)}
                    className={styles.headerSaveButton}
                  >
                    Зберегти
                  </button>
                  <button
                    onClick={handleCancelEdit}
                    className={styles.headerCancelButton}
                  >
                    Скасувати
                  </button>
                </div>
              ) : (
                <div className={styles.headerTitleWrapper}>
                  <h1>{currentChat.title}</h1>
                  <button
                    onClick={() => {
                      setEditingChatId(currentChat.id);
                      setEditingTitle(currentChat.title);
                    }}
                    className={styles.headerEditButton}
                    title="Редагувати назву"
                  >
                    ✏️
                  </button>
                </div>
              )}
              {currentChat.documents.length > 0 && (
                <div className={styles.documents}>
                  <span>Документи: </span>
                  {currentChat.documents.map((doc) => (
                    <span key={doc.id} className={styles.documentTag}>
                      {doc.filename}
                    </span>
                  ))}
                </div>
              )}
              <label className={styles.uploadButton}>
                <input
                  type="file"
                  accept=".pdf"
                  onChange={handleFileUpload}
                  disabled={uploading}
                  style={{ display: "none" }}
                />
                {uploading ? "Завантаження..." : "📄 Завантажити PDF"}
              </label>
            </div>

            <div className={styles.messages}>
              {currentChat.messages.length === 0 ? (
                <div className={styles.emptyState}>
                  <p>Почніть розмову або завантажте PDF документ</p>
                </div>
              ) : (
                currentChat.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`${styles.message} ${
                      msg.role === "user"
                        ? styles.userMessage
                        : styles.assistantMessage
                    }`}
                  >
                    <div className={styles.messageContent}>{msg.content}</div>
                  </div>
                ))
              )}
              {loading && (
                <div className={`${styles.message} ${styles.assistantMessage}`}>
                  <div className={styles.messageContent}>
                    <div className={styles.typing}>Думаю...</div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className={styles.inputArea}>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Введіть повідомлення..."
                rows={1}
                className={styles.input}
                disabled={loading}
              />
              <button
                onClick={sendMessage}
                disabled={!message.trim() || loading}
                className={styles.sendButton}
              >
                Відправити
              </button>
            </div>
          </>
        ) : (
          <div className={styles.emptyChat}>
            <h2>Виберіть чат або створіть новий</h2>
          </div>
        )}
      </main>

      {deletingChatId && (
        <div className={styles.modalOverlay} onClick={handleCancelDelete}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h3>Видалити чат?</h3>
            <p>
              Цю дію неможливо скасувати. Всі повідомлення та документи будуть
              видалені.
            </p>
            <div className={styles.modalButtons}>
              <button
                onClick={handleConfirmDelete}
                className={styles.modalDeleteButton}
              >
                Видалити
              </button>
              <button
                onClick={handleCancelDelete}
                className={styles.modalCancelButton}
              >
                Скасувати
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

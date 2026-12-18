export const SMART_CHAT_WORKSPACE_EVENT = 'bdu:open-smart-chat-workspace';

export function openSmartChatWorkspace() {
  window.dispatchEvent(new Event(SMART_CHAT_WORKSPACE_EVENT));
}
